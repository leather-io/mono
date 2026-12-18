import { bytesToHex } from '@noble/hashes/utils';

import { toXOnlyAccountKey } from './psbt-approval-account-scripts';
import type {
  PsbtApprovalAccountKeys,
  PsbtApprovalAccountMatch,
  PsbtApprovalBinding,
  PsbtApprovalInputReading,
  PsbtApprovalPlannedInput,
  PsbtApprovalSigningInput,
  PsbtApprovalSigningKey,
  PsbtApprovalSpend,
} from './psbt-approval-reading.types';
import { commitsToAllOutputs, getEffectiveSighash, isAnyoneCanPay } from './psbt-approval-sighash';
import { type WalletUtxos, toOutpointKey } from './psbt-approval-wallet-utxos';

type SigningKeys = Record<PsbtApprovalSigningKey, string | null>;

function toKeyHex(key: Uint8Array | null) {
  return key ? bytesToHex(key) : null;
}

export function toSigningKeys({ nativeSegwit, taproot }: PsbtApprovalAccountKeys): SigningKeys {
  return {
    'native-segwit': toKeyHex(nativeSegwit),
    taproot: toKeyHex(taproot && toXOnlyAccountKey(taproot)),
  };
}

type SingleKeySpend = Exclude<PsbtApprovalSpend, { kind: 'policy' }>;

export function toSpend(match: PsbtApprovalAccountMatch): SingleKeySpend | null {
  if (match.kind === 'native-segwit') return { kind: 'native-segwit' };
  if (match.kind !== 'taproot') return null;
  return {
    kind: 'taproot',
    keyPath: match.keyPath,
    leaves: match.leaves,
    signingKey: match.signingKey,
  };
}

function getSigningKey(spend: SingleKeySpend): PsbtApprovalSigningKey {
  return spend.kind === 'taproot' ? spend.signingKey : 'native-segwit';
}

export type UnsignableInput = 'out-of-range' | 'not-owned' | 'finalized' | 'data-missing';

export interface SigningPlan {
  planned: PsbtApprovalPlannedInput[];
  unsignable: UnsignableInput[];
}

function planInput(
  reading: PsbtApprovalInputReading,
  index: number,
  signingKeys: SigningKeys
): PsbtApprovalPlannedInput | null {
  const spend = toSpend(reading.accountMatch);
  const publicKey = spend && signingKeys[getSigningKey(spend)];
  if (!spend || !publicKey || reading.status === 'finalized') return null;
  return {
    index,
    reading,
    spend,
    publicKey,
    sighash: getEffectiveSighash(reading.sighashType, spend.kind === 'taproot'),
    hasInternalKey: reading.accountMatch.kind === 'taproot' && reading.accountMatch.hasInternalKey,
  };
}

export function isWalletCoinWithoutData(
  reading: PsbtApprovalInputReading,
  walletUtxos: WalletUtxos
) {
  return reading.prevout === null && walletUtxos.has(toOutpointKey(reading.txid, reading.vout));
}

function getUnsignableReason(
  reading: PsbtApprovalInputReading | undefined,
  walletUtxos: WalletUtxos
): UnsignableInput | null {
  if (!reading) return 'out-of-range';
  if (reading.accountMatch.kind === 'inconsistent') return null;
  const isCoinWithoutData = isWalletCoinWithoutData(reading, walletUtxos);
  if (reading.accountMatch.kind === 'none' && !isCoinWithoutData) return 'not-owned';
  if (reading.status === 'finalized') return 'finalized';
  return isCoinWithoutData ? 'data-missing' : null;
}

export function getSigningPlan(
  inputs: PsbtApprovalInputReading[],
  signAtIndex: number[] | null,
  walletUtxos: WalletUtxos,
  signingKeys: SigningKeys
): SigningPlan {
  const indexes = signAtIndex ?? inputs.map((_, index) => index);
  const planned = indexes.flatMap(index => {
    const reading = inputs[index];
    return reading ? (planInput(reading, index, signingKeys) ?? []) : [];
  });
  const reasons = indexes.flatMap(index => getUnsignableReason(inputs[index], walletUtxos) ?? []);
  return {
    planned: [...planned].sort((left, right) => left.index - right.index),
    unsignable:
      signAtIndex === null ? reasons.filter(reason => reason === 'data-missing') : reasons,
  };
}

function bindsEveryInput(input: PsbtApprovalPlannedInput) {
  return input.spend.kind === 'taproot' && !isAnyoneCanPay(input.sighash);
}

export function getBinding(planned: PsbtApprovalPlannedInput[]): PsbtApprovalBinding {
  const hasPlan = planned.length > 0;
  return {
    planned,
    allBindEveryInput: hasPlan && planned.every(bindsEveryInput),
    bindsInputSet: hasPlan && planned.every(input => !isAnyoneCanPay(input.sighash)),
    bindsAllOutputs: hasPlan && planned.every(input => commitsToAllOutputs(input.sighash)),
    bindsSequences:
      hasPlan &&
      planned.every(
        input =>
          !isAnyoneCanPay(input.sighash) &&
          (input.spend.kind === 'taproot' || commitsToAllOutputs(input.sighash))
      ),
  };
}

export function toSigningInput(input: PsbtApprovalPlannedInput): PsbtApprovalSigningInput[] {
  if (input.spend.kind === 'policy') return [];
  if (input.spend.kind === 'native-segwit')
    return [
      {
        index: input.index,
        key: 'native-segwit',
        publicKey: input.publicKey,
        supplyInternalKey: false,
        sighashType: input.sighash,
        taprootKeyPath: false,
        leafHashes: [],
      },
    ];
  return [
    {
      index: input.index,
      key: input.spend.signingKey,
      publicKey: input.publicKey,
      supplyInternalKey: input.spend.keyPath !== 'none' && !input.hasInternalKey,
      sighashType: input.sighash,
      taprootKeyPath: input.spend.keyPath !== 'none',
      leafHashes: input.spend.leaves.map(leaf => leaf.leafHash),
    },
  ];
}
