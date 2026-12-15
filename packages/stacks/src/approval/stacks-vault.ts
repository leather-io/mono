import { bytesToHex } from '@stacks/common';
import {
  AddressVersion,
  AuthType,
  type MultiSigHashMode,
  type MultiSigSpendingCondition,
  type StacksTransactionWire,
  StacksWireType,
  addressFromPublicKeys,
  compressPublicKey,
  createStacksPublicKey,
  isNonSequentialMultiSig,
  nextVerification,
} from '@stacks/transactions';

import { assertUnreachable } from '@leather.io/utils';

import type {
  StacksExpectedSender,
  StacksSignerMembership,
  StacksVaultFinding,
  StacksVaultPolicy,
  StacksVaultSignatures,
  StacksVaultSigner,
} from './stacks-transaction-reading.types';

const publicKeyHex = /^(0[23][0-9a-f]{64}|04[0-9a-f]{128})$/;
const hexPrefix = /^0x/i;
const noSlot = -1;

interface VaultAnalysis {
  membership: StacksSignerMembership;
  signatures: StacksVaultSignatures | null;
  findings: StacksVaultFinding[];
  hasRepeatedKey: boolean;
}

interface VaultSignerReading {
  analysis: VaultAnalysis;
  signers: StacksVaultSigner[] | null;
}

type RecoveredField =
  | { kind: 'key'; key: string }
  | { kind: 'signature'; key: string }
  | { kind: 'signature'; key: null };

type VaultKeys =
  | { status: 'known'; keys: string[] }
  | { status: 'unknown' }
  | { status: 'mismatch' }
  | { status: 'invalid' };

export function parsePublicKeyHex(publicKey: string) {
  const hex = publicKey.replace(hexPrefix, '').toLowerCase();
  if (!publicKeyHex.test(hex)) return null;
  try {
    compressPublicKey(hex);
    return hex;
  } catch {
    return null;
  }
}

function getCommittedSignerHash(hashMode: MultiSigHashMode, threshold: number, keys: string[]) {
  try {
    return addressFromPublicKeys(
      AddressVersion.MainnetMultiSig,
      hashMode,
      threshold,
      keys.map(createStacksPublicKey)
    ).hash160;
  } catch {
    return null;
  }
}

function recoverFields(
  transaction: StacksTransactionWire,
  condition: MultiSigSpendingCondition
): RecoveredField[] {
  const isNonSequential = isNonSequentialMultiSig(condition.hashMode);
  const recovered: RecoveredField[] = [];
  condition.fields.reduce<string | null>((sigHash, field) => {
    if (field.contents.type === StacksWireType.PublicKey) {
      recovered.push({ kind: 'key', key: bytesToHex(field.contents.data) });
      return sigHash;
    }
    if (sigHash === null) {
      recovered.push({ kind: 'signature', key: null });
      return sigHash;
    }
    try {
      const { pubKey, nextSigHash } = nextVerification(
        sigHash,
        AuthType.Standard,
        condition.fee,
        condition.nonce,
        field.pubKeyEncoding,
        field.contents.data
      );
      recovered.push({ kind: 'signature', key: bytesToHex(pubKey.data) });
      return isNonSequential ? sigHash : nextSigHash;
    } catch {
      recovered.push({ kind: 'signature', key: null });
      return isNonSequential ? sigHash : null;
    }
  }, transaction.verifyBegin());
  return recovered;
}

function getSavedVaultKeys(
  condition: MultiSigSpendingCondition,
  savedPolicy: StacksVaultPolicy
): VaultKeys {
  const savedKeys = savedPolicy.publicKeys.map(parsePublicKeyHex);
  const validSavedKeys = savedKeys.filter(key => key !== null);
  if (validSavedKeys.length !== savedKeys.length) return { status: 'invalid' };
  if (savedPolicy.threshold !== condition.signaturesRequired) return { status: 'mismatch' };
  const savedHash = getCommittedSignerHash(
    condition.hashMode,
    savedPolicy.threshold,
    validSavedKeys
  );
  if (savedHash !== condition.signer) return { status: 'mismatch' };
  return { status: 'known', keys: validSavedKeys };
}

function getFieldVaultKeys(
  condition: MultiSigSpendingCondition,
  fields: RecoveredField[]
): VaultKeys {
  const fieldKeys = fields.map(field => field.key);
  const knownKeys = fieldKeys.filter(key => key !== null);
  if (knownKeys.length === 0 || knownKeys.length !== fieldKeys.length) return { status: 'unknown' };
  const fieldHash = getCommittedSignerHash(
    condition.hashMode,
    condition.signaturesRequired,
    knownKeys
  );
  if (fieldHash === condition.signer) return { status: 'known', keys: knownKeys };
  return { status: 'unknown' };
}

function hasRepeatedKey(vaultKeys: VaultKeys) {
  if (vaultKeys.status !== 'known') return false;
  try {
    const distinctKeys = new Set(vaultKeys.keys.map(key => compressPublicKey(key)));
    return distinctKeys.size !== vaultKeys.keys.length;
  } catch {
    return false;
  }
}

function matchSlots(fields: RecoveredField[], keys: string[], isNonSequential: boolean) {
  const used = keys.map(() => false);
  const cursor = { next: 0 };
  return fields.map(field => {
    const slot = keys.findIndex(
      (key, index) => !used[index] && key === field.key && (isNonSequential || index >= cursor.next)
    );
    if (slot === noSlot) return slot;
    used[slot] = true;
    cursor.next = slot + 1;
    return slot;
  });
}

interface CountSignaturesArgs {
  condition: MultiSigSpendingCondition;
  fields: RecoveredField[];
  keys: string[];
  signerKey: string;
}

function countSignatures({ condition, fields, keys, signerKey }: CountSignaturesArgs) {
  const isNonSequential = isNonSequentialMultiSig(condition.hashMode);
  const slots = matchSlots(fields, keys, isNonSequential);
  const hasForeignKey =
    fields.length > keys.length ||
    fields.some((field, index) => field.kind === 'key' && slots[index] === noSlot);
  const hasForeignSignature = fields.some(
    field => field.kind === 'signature' && field.key !== null && !keys.includes(field.key)
  );
  const signedSlots = new Set(
    slots.filter((slot, index) => slot !== noSlot && fields[index]?.kind === 'signature')
  );
  const lastSignedSlot = [...signedSlots].reduce((last, slot) => Math.max(last, slot), noSlot);
  const signerSlots = keys.flatMap((key, index) => (key === signerKey ? [index] : []));
  const signatures: StacksVaultSignatures = {
    status: 'known',
    required: condition.signaturesRequired,
    present: signedSlots.size,
    signerHasSigned: signerSlots.length > 0 && signerSlots.every(slot => signedSlots.has(slot)),
  };
  const isSignerOutOfOrder =
    !isNonSequential &&
    signerSlots.length > 0 &&
    !signerSlots.some(slot => !signedSlots.has(slot) && slot > lastSignedSlot);
  const signers = keys.map(
    (publicKey, slot): StacksVaultSigner => ({
      publicKey,
      isAccount: publicKey === signerKey,
      hasSigned: signedSlots.has(slot),
    })
  );
  return { hasForeignKey, hasForeignSignature, signatures, isSignerOutOfOrder, signers };
}

const membershipFindings: Partial<Record<StacksSignerMembership, StacksVaultFinding>> = {
  'invalid-key': 'invalid-vault-key',
  'vault-keys-mismatch': 'vault-keys-mismatch',
  'not-in-vault': 'signer-not-in-vault',
};

function resolveMembership(
  vaultKeys: VaultKeys,
  signerKey: string,
  hasSavedPolicy: boolean
): StacksSignerMembership {
  switch (vaultKeys.status) {
    case 'invalid':
      return 'invalid-key';
    case 'mismatch':
      return 'vault-keys-mismatch';
    case 'unknown':
      return 'unverified';
    case 'known':
      if (!vaultKeys.keys.includes(signerKey)) return 'not-in-vault';
      return hasSavedPolicy ? 'verified' : 'unverified';
    default:
      return assertUnreachable(vaultKeys);
  }
}

function unlisted(analysis: VaultAnalysis): VaultSignerReading {
  return { analysis, signers: null };
}

interface AnalyseVaultSignerArgs {
  transaction: StacksTransactionWire;
  expectedSender: StacksExpectedSender;
  sender: string;
}

export function readVaultSigner({
  transaction,
  expectedSender,
  sender,
}: AnalyseVaultSignerArgs): VaultSignerReading {
  if (expectedSender.kind !== 'vault')
    return unlisted({
      membership: 'not-applicable',
      signatures: null,
      findings: [],
      hasRepeatedKey: false,
    });
  const condition = transaction.auth.spendingCondition;
  if (!('fields' in condition))
    return unlisted({
      membership: 'unverified',
      signatures: null,
      findings: [],
      hasRepeatedKey: false,
    });
  const unknownSignatures: StacksVaultSignatures = {
    status: 'unknown',
    required: condition.signaturesRequired,
  };
  const signerKey = parsePublicKeyHex(expectedSender.signerPublicKey);
  if (!signerKey)
    return unlisted({
      membership: 'invalid-key',
      signatures: unknownSignatures,
      findings: ['invalid-vault-key'],
      hasRepeatedKey: false,
    });

  const fields = recoverFields(transaction, condition);
  const vaultKeys = expectedSender.savedPolicy
    ? getSavedVaultKeys(condition, expectedSender.savedPolicy)
    : getFieldVaultKeys(condition, fields);
  const repeated = hasRepeatedKey(vaultKeys);
  const counted =
    vaultKeys.status === 'known'
      ? countSignatures({ condition, fields, keys: vaultKeys.keys, signerKey })
      : null;

  const membershipFromKeys = counted?.hasForeignKey
    ? 'vault-keys-mismatch'
    : resolveMembership(vaultKeys, signerKey, expectedSender.savedPolicy !== undefined);
  const membership =
    membershipFromKeys === 'verified' && sender !== expectedSender.address
      ? 'unverified'
      : membershipFromKeys;

  const findings: StacksVaultFinding[] = [];
  const membershipFinding = membershipFindings[membership];
  if (membershipFinding) findings.push(membershipFinding);
  if (!counted) {
    const hasSignerSignature = fields.some(
      field => field.kind === 'signature' && field.key === signerKey
    );
    if (hasSignerSignature) findings.push('signer-already-signed');
    return unlisted({
      membership,
      signatures: unknownSignatures,
      findings,
      hasRepeatedKey: repeated,
    });
  }
  if (counted.hasForeignKey)
    return unlisted({
      membership,
      signatures: unknownSignatures,
      findings,
      hasRepeatedKey: repeated,
    });

  const { signatures, isSignerOutOfOrder, hasForeignSignature } = counted;
  if (hasForeignSignature) findings.push('signature-outside-vault');
  const hasEnoughSignatures = signatures.present >= signatures.required;
  if (signatures.signerHasSigned) findings.push('signer-already-signed');
  if (hasEnoughSignatures) findings.push('enough-signatures');
  if (isSignerOutOfOrder && !signatures.signerHasSigned && !hasEnoughSignatures)
    findings.push('signer-out-of-order');
  return {
    analysis: { membership, signatures, findings, hasRepeatedKey: repeated },
    signers: counted.signers,
  };
}

export function analyseVaultSigner(args: AnalyseVaultSignerArgs): VaultAnalysis {
  return readVaultSigner(args).analysis;
}
