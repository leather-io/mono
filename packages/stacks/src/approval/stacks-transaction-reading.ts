import { TransactionVersion } from '@stacks/network';
import {
  AddressVersion,
  AnchorMode,
  AuthType,
  BytesReader,
  ClarityType,
  PayloadType,
  PostConditionMode,
  type StacksTransactionWire,
  addressFromVersionHash,
  addressHashModeToVersion,
  addressToString,
  createAddress,
  deserializeTransaction,
} from '@stacks/transactions';

import type { NetworkModes } from '@leather.io/models';

import {
  findClarityValueProblem,
  getClarityPrincipals,
  isClarityContractName,
  isClarityName,
  toStacksApprovalClarityValue,
} from './stacks-clarity-display';
import { toStacksApprovalMemo } from './stacks-memo';
import {
  toAddressString,
  toStacksApprovalPostCondition,
  toStacksPostConditionLevel,
} from './stacks-post-conditions';
import { getStacksApprovalPayout, getStacksApprovalPoxAddresses } from './stacks-pox-payout';
import type {
  StacksApprovalAnchorMode,
  StacksApprovalFee,
  StacksApprovalPayload,
  StacksApprovalPostCondition,
  StacksApprovalTransactionNetwork,
  StacksApprovalTransfer,
  StacksSignerMembership,
  StacksTransactionApprovalFailure,
  StacksTransactionCaution,
  StacksTransactionReadingContext,
  StacksTransactionReadingResult,
  StacksTransactionRefusal,
} from './stacks-transaction-approval.types';
import { analyseVaultSigner } from './stacks-vault';

const maxTransactionBytes = 2 * 1024 * 1024;
const hexPrefix = '0x';
const hexDigits = /^[0-9a-fA-F]*$/;
const memoByteLength = 34;
const codeBody = /^[\t\n\x20-\x7e]*$/;
const poxContractName = 'pox-5';

const bootAddresses: Record<NetworkModes, string> = {
  mainnet: 'SP000000000000000000002Q6VF78',
  testnet: 'ST000000000000000000002AMW42H',
};

const networkAddressVersions: Record<NetworkModes, number[]> = {
  mainnet: [AddressVersion.MainnetSingleSig, AddressVersion.MainnetMultiSig],
  testnet: [AddressVersion.TestnetSingleSig, AddressVersion.TestnetMultiSig],
};

const transactionVersionModes: Record<TransactionVersion, NetworkModes> = {
  [TransactionVersion.Mainnet]: 'mainnet',
  [TransactionVersion.Testnet]: 'testnet',
};

const anchorModes: Record<AnchorMode, StacksApprovalAnchorMode> = {
  [AnchorMode.OnChainOnly]: 'on-chain-only',
  [AnchorMode.OffChainOnly]: 'off-chain-only',
  [AnchorMode.Any]: 'any',
};

type Checked<T> = { ok: true; value: T } | { ok: false; reason: StacksTransactionApprovalFailure };

function fail<T>(reason: StacksTransactionApprovalFailure): Checked<T> {
  return { ok: false, reason };
}

function pass<T>(value: T): Checked<T> {
  return { ok: true, value };
}

function toCleanHex(input: unknown): Checked<string> {
  if (typeof input !== 'string') return fail('undecodable-transaction');
  const hex = input.startsWith(hexPrefix) ? input.slice(hexPrefix.length) : input;
  if (hex.length > maxTransactionBytes * 2) return fail('transaction-too-large');
  if (hex.length === 0 || hex.length % 2 !== 0 || !hexDigits.test(hex))
    return fail('undecodable-transaction');
  return pass(hex.toLowerCase());
}

interface DecodedTransaction {
  transaction: StacksTransactionWire;
  bytes: Uint8Array;
  hex: string;
}

function decodeTransaction(input: unknown): Checked<DecodedTransaction> {
  const cleanHex = toCleanHex(input);
  if (!cleanHex.ok) return cleanHex;
  const hex = cleanHex.value;
  try {
    const reader = new BytesReader(hex);
    const transaction = deserializeTransaction(reader);
    if (reader.consumed !== reader.source.length) return fail('undecodable-transaction');
    if (transaction.serialize() !== hex) return fail('non-canonical-transaction');
    return pass({ transaction, bytes: reader.source, hex });
  } catch {
    return fail('undecodable-transaction');
  }
}

function getSenderAddress(transaction: StacksTransactionWire, mode: NetworkModes) {
  const { hashMode, signer } = transaction.auth.spendingCondition;
  return addressToString(addressFromVersionHash(addressHashModeToVersion(hashMode, mode), signer));
}

function toApprovalPayload(
  transaction: StacksTransactionWire,
  mode: NetworkModes
): Checked<StacksApprovalPayload> {
  const { payload } = transaction;
  switch (payload.payloadType) {
    case PayloadType.TokenTransfer:
      return pass({ kind: 'token-transfer' });
    case PayloadType.ContractCall: {
      const contractAddress = toAddressString(payload.contractAddress);
      if (!contractAddress) return fail('invalid-address');
      if (!isClarityContractName(payload.contractName.content)) return fail('invalid-name');
      if (!isClarityName(payload.functionName.content)) return fail('invalid-name');
      const argumentProblem = payload.functionArgs.reduce<
        ReturnType<typeof findClarityValueProblem>
      >((problem, value) => problem ?? findClarityValueProblem(value), null);
      if (argumentProblem) return fail(argumentProblem);
      return pass({
        kind: 'contract-call',
        contractAddress,
        contractName: payload.contractName.content,
        functionName: payload.functionName.content,
        functionArgs: payload.functionArgs.map(toStacksApprovalClarityValue),
        payout: getStacksApprovalPayout({
          payload,
          contractAddress,
          poxContractAddress: bootAddresses[mode],
          poxContractName,
          mode,
        }),
        poxAddresses: getStacksApprovalPoxAddresses(payload.functionArgs, mode),
      });
    }
    case PayloadType.SmartContract:
    case PayloadType.VersionedSmartContract:
      if (!isClarityContractName(payload.contractName.content)) return fail('invalid-name');
      if (!codeBody.test(payload.codeBody.content)) return fail('invalid-code-body');
      return pass({
        kind: 'contract-deploy',
        contractName: payload.contractName.content,
        codeBody: payload.codeBody.content,
        clarityVersion:
          payload.payloadType === PayloadType.VersionedSmartContract
            ? payload.clarityVersion
            : null,
      });
    default:
      return fail('unsupported-payload');
  }
}

function getPostConditions(
  transaction: StacksTransactionWire,
  sender: string
): Checked<StacksApprovalPostCondition[]> {
  const postConditions: StacksApprovalPostCondition[] = [];
  const problem = transaction.postConditions.values.reduce<StacksTransactionApprovalFailure | null>(
    (found, wire) => {
      if (found) return found;
      const converted = toStacksApprovalPostCondition(wire, sender);
      if (!converted.ok) return converted.reason;
      postConditions.push(converted.value);
      return null;
    },
    null
  );
  return problem ? fail(problem) : pass(postConditions);
}

interface TransferDetails {
  transfers: StacksApprovalTransfer[];
  recipientVersion: number | null;
}

function getTransfers(
  transaction: StacksTransactionWire,
  bytes: Uint8Array,
  sender: string
): Checked<TransferDetails> {
  const { payload } = transaction;
  if (payload.payloadType !== PayloadType.TokenTransfer)
    return pass({ transfers: [], recipientVersion: null });
  if (transaction.postConditions.values.length > 0)
    return fail('token-transfer-with-post-conditions');
  const { recipient } = payload;
  if (
    recipient.type !== ClarityType.PrincipalStandard &&
    recipient.type !== ClarityType.PrincipalContract
  )
    return fail('invalid-recipient');
  const recipientProblem = findClarityValueProblem(recipient);
  if (recipientProblem) return fail(recipientProblem);
  const [address = ''] = recipient.value.split('.');
  return pass({
    recipientVersion: createAddress(address).version,
    transfers: [
      {
        sender,
        recipient: recipient.value,
        amount: payload.amount,
        memo: toStacksApprovalMemo(bytes.slice(-memoByteLength)),
      },
    ],
  });
}

function getFee(transaction: StacksTransactionWire): StacksApprovalFee {
  const { auth } = transaction;
  if (auth.authType === AuthType.Sponsored)
    return {
      payer: 'sponsor',
      senderFee: auth.spendingCondition.fee,
      sponsorFee: auth.sponsorSpendingCondition.fee,
    };
  return { payer: 'sender', senderFee: auth.spendingCondition.fee, sponsorFee: null };
}

function isStakingProtected(postConditions: StacksApprovalPostCondition[]) {
  const senderConditions = postConditions.filter(postCondition => postCondition.party === 'sender');
  const hasBoundedStaking = senderConditions.some(
    postCondition => postCondition.kind === 'staking' && postCondition.bound !== 'unbounded'
  );
  const hasNoPoxAction = senderConditions.some(
    postCondition => postCondition.kind === 'pox' && postCondition.condition === 'will-not-perform'
  );
  return hasBoundedStaking && hasNoPoxAction;
}

function hasUnspecifiedPoxAction(
  payload: StacksApprovalPayload,
  postConditions: StacksApprovalPostCondition[],
  mode: NetworkModes
) {
  const allowsPoxAction = postConditions.some(
    postCondition =>
      postCondition.kind === 'pox' &&
      postCondition.party === 'sender' &&
      postCondition.condition === 'will-perform'
  );
  const isDirectPoxCall =
    payload.kind === 'contract-call' &&
    payload.contractAddress === bootAddresses[mode] &&
    payload.contractName === poxContractName;
  return allowsPoxAction && !isDirectPoxCall;
}

function hasOtherNetworkPrincipalArgument(transaction: StacksTransactionWire, mode: NetworkModes) {
  const { payload } = transaction;
  if (payload.payloadType !== PayloadType.ContractCall) return false;
  return payload.functionArgs.flatMap(getClarityPrincipals).some(principal => {
    const [address = ''] = principal.split('.');
    return !networkAddressVersions[mode].includes(createAddress(address).version);
  });
}

interface GetContextRefusalsArgs {
  context: StacksTransactionReadingContext;
  transactionNetwork: StacksApprovalTransactionNetwork;
  sender: string;
  isMultiSigSender: boolean;
}

function getContextRefusals({
  context,
  transactionNetwork,
  sender,
  isMultiSigSender,
}: GetContextRefusalsArgs) {
  const refusals: StacksTransactionRefusal[] = [];
  const { expectedSender } = context;
  const expectedAddress =
    expectedSender.kind === 'vault' ? expectedSender.address : context.signingAccount.address;
  if (isMultiSigSender !== (expectedSender.kind === 'vault')) refusals.push('sender-kind-mismatch');
  if (sender !== expectedAddress) refusals.push('sender-mismatch');
  if (transactionNetwork.mode !== context.network.mode) refusals.push('network-mismatch');
  if (transactionNetwork.chainId !== context.chainId) refusals.push('chain-id-mismatch');
  return refusals;
}

interface GetTransferRefusalsArgs {
  transfers: TransferDetails;
  transactionNetwork: StacksApprovalTransactionNetwork;
  sender: string;
}

function getTransferRefusals({ transfers, transactionNetwork, sender }: GetTransferRefusalsArgs) {
  const refusals: StacksTransactionRefusal[] = [];
  const { recipientVersion } = transfers;
  if (
    recipientVersion !== null &&
    !networkAddressVersions[transactionNetwork.mode].includes(recipientVersion)
  )
    refusals.push('recipient-network-mismatch');
  if (transfers.transfers.some(transfer => transfer.recipient === sender))
    refusals.push('self-transfer');
  return refusals;
}

interface GetCautionsArgs {
  transaction: StacksTransactionWire;
  transactionNetwork: StacksApprovalTransactionNetwork;
  payload: StacksApprovalPayload;
  postConditions: StacksApprovalPostCondition[];
  signerMembership: StacksSignerMembership;
  hasRepeatedVaultKey: boolean;
}

function getCautions({
  transaction,
  transactionNetwork,
  payload,
  postConditions,
  signerMembership,
  hasRepeatedVaultKey,
}: GetCautionsArgs) {
  const cautions: StacksTransactionCaution[] = [];
  const isUnrestricted = transaction.postConditionMode === PostConditionMode.Allow;
  if (payload.kind !== 'token-transfer') {
    if (isUnrestricted) cautions.push('unrestricted-post-condition-mode');
    if (isUnrestricted && !isStakingProtected(postConditions)) cautions.push('unprotected-staking');
  }
  const hasUnboundedSenderOutflow = postConditions.some(
    postCondition => postCondition.party === 'sender' && postCondition.bound === 'unbounded'
  );
  if (hasUnboundedSenderOutflow) cautions.push('unbounded-sender-outflow');
  if (hasUnspecifiedPoxAction(payload, postConditions, transactionNetwork.mode))
    cautions.push('unspecified-pox-action');
  if (hasOtherNetworkPrincipalArgument(transaction, transactionNetwork.mode))
    cautions.push('argument-network-mismatch');
  if (payload.kind === 'contract-call' && payload.payout?.kind === 'unreadable')
    cautions.push('unreadable-payout-settings');
  if (
    payload.kind === 'contract-call' &&
    payload.poxAddresses.some(entry => entry.kind === 'unreadable')
  )
    cautions.push('unreadable-pox-address');
  if (hasRepeatedVaultKey) cautions.push('vault-repeated-key');
  if (signerMembership === 'unverified') cautions.push('vault-signer-unverified');
  return cautions;
}

function deriveReading(
  serializedTransaction: unknown,
  context: StacksTransactionReadingContext
): StacksTransactionReadingResult {
  const decoded = decodeTransaction(serializedTransaction);
  if (!decoded.ok) return decoded;
  const { transaction, bytes, hex } = decoded.value;

  const transactionNetwork: StacksApprovalTransactionNetwork = {
    mode: transactionVersionModes[transaction.transactionVersion],
    chainId: transaction.chainId,
  };

  const payload = toApprovalPayload(transaction, transactionNetwork.mode);
  if (!payload.ok) return payload;
  const sender = getSenderAddress(transaction, transactionNetwork.mode);

  const postConditions = getPostConditions(transaction, sender);
  if (!postConditions.ok) return postConditions;

  const transfers = getTransfers(transaction, bytes, sender);
  if (!transfers.ok) return transfers;

  const vault = analyseVaultSigner({
    transaction,
    expectedSender: context.expectedSender,
    sender,
  });
  const isMultiSigSender = 'fields' in transaction.auth.spendingCondition;
  const refusals: StacksTransactionRefusal[] = [
    ...getContextRefusals({ context, transactionNetwork, sender, isMultiSigSender }),
    ...vault.findings,
    ...getTransferRefusals({ transfers: transfers.value, transactionNetwork, sender }),
  ];
  const signable = { serializedTransaction: hex, txid: transaction.txid() };

  return {
    ok: true,
    reading: {
      transactionNetwork,
      sender,
      isMultiSigSender,
      signerMembership: vault.membership,
      vaultSignatures: vault.signatures,
      payload: payload.value,
      transfers: transfers.value.transfers,
      postConditionMode: toStacksPostConditionLevel(transaction.postConditionMode),
      postConditions: postConditions.value,
      fee: getFee(transaction),
      nonce: transaction.auth.spendingCondition.nonce,
      anchorMode: anchorModes[transaction.anchorMode],
      refusals,
      cautions: getCautions({
        transaction,
        transactionNetwork,
        payload: payload.value,
        postConditions: postConditions.value,
        signerMembership: vault.membership,
        hasRepeatedVaultKey: vault.hasRepeatedKey,
      }),
      signable: refusals.length > 0 ? null : signable,
    },
  };
}

export function readStacksTransaction(
  serializedTransaction: unknown,
  context: StacksTransactionReadingContext
): StacksTransactionReadingResult {
  try {
    return deriveReading(serializedTransaction, context);
  } catch {
    return { ok: false, reason: 'internal-error' };
  }
}
