import {
  type Bip322ApprovalReading,
  bitcoinNetworkModeToCoreNetworkMode,
  maxBip322MessageBytes,
  readBip322MessageForApproval,
} from '@leather.io/bitcoin';
import { SIGN_IN_MESSAGE_FIRST_LINE } from '@leather.io/constants';

import { type ApprovalShownContext, createApproval } from './approval-model';
import {
  readOptionalIndex,
  readOptionalString,
  readRequestField,
  toRequestObject,
} from './approval-request';
import { isSignInMessageForAnotherOrigin, toApprovalText } from './approval-text';
import { copyBitcoinAccountKeys, parseBitcoinAccountKeys } from './bitcoin-account-keys';
import type {
  BitcoinMessageApproval,
  BitcoinMessageApprovalContext,
  BitcoinMessageApprovalFailure,
  BitcoinMessageApprovalResult,
  BitcoinMessageBlockReason,
  BitcoinMessagePaymentType,
  BitcoinMessageSignable,
  BitcoinMessageWarningReason,
} from './bitcoin-message-approval.types';
import type { BitcoinAccountKeys, BitcoinSigningKey } from './bitcoin-psbt-approval.types';

interface BitcoinMessageExtras {
  bitcoinNetwork: BitcoinMessageApprovalContext['bitcoinNetwork'];
  accountKeys: BitcoinAccountKeys;
}

interface BitcoinMessageModel {
  context: BitcoinMessageApprovalContext;
  extras: BitcoinMessageExtras;
  signable: BitcoinMessageSignable;
  approval: BitcoinMessageApproval;
  failure: BitcoinMessageApprovalFailure;
  blockReason: BitcoinMessageBlockReason;
  warningReason: BitcoinMessageWarningReason;
}

type Shown = ApprovalShownContext<BitcoinMessageModel>;

interface BitcoinMessageRequest {
  message: string;
  paymentType: BitcoinMessagePaymentType;
  network: string | null;
  account: number | null;
}

const defaultPaymentType: BitcoinMessagePaymentType = 'p2wpkh';
const supportedMessageType = 'bip322';

const signingKeys: Record<BitcoinMessagePaymentType, BitcoinSigningKey> = {
  p2wpkh: 'native-segwit',
  p2tr: 'taproot',
};

function parsePaymentType(value: unknown): BitcoinMessagePaymentType | null {
  if (value === undefined) return defaultPaymentType;
  return value === 'p2wpkh' || value === 'p2tr' ? value : null;
}

function parseRequest(input: unknown): BitcoinMessageRequest | null {
  const fields = toRequestObject(input);
  if (!fields) return null;
  const message = readRequestField(fields, 'message');
  const type = readRequestField(fields, 'type');
  const paymentType = parsePaymentType(readRequestField(fields, 'paymentType'));
  const network = readOptionalString(readRequestField(fields, 'network'));
  const account = readOptionalIndex(readRequestField(fields, 'account'));
  const isSupportedType = type === undefined || type === supportedMessageType;
  if (typeof message !== 'string' || !isSupportedType) return null;
  if (paymentType === null || network === undefined || account === undefined) return null;
  return { message, paymentType, network, account };
}

function getBlockReasons(
  request: BitcoinMessageRequest,
  shown: Shown,
  reading: Bip322ApprovalReading
) {
  const reasons: BitcoinMessageBlockReason[] = [];
  const origin = shown.requester.source === 'external' ? shown.requester.origin : null;
  if (isSignInMessageForAnotherOrigin(request.message, SIGN_IN_MESSAGE_FIRST_LINE, origin))
    reasons.push('sign-in-domain-mismatch');
  const accountNetworkMode = bitcoinNetworkModeToCoreNetworkMode(shown.bitcoinNetwork);
  const isRequestedNetworkDifferent =
    request.network !== null && request.network !== shown.network.id;
  if (accountNetworkMode !== shown.network.mode || isRequestedNetworkDifferent)
    reasons.push('network-mismatch');
  const { nativeSegwit, taproot } = reading.accountAddresses;
  const { address, index } = shown.signingAccount;
  const isRequestedAccountDifferent = request.account !== null && request.account !== index;
  if (isRequestedAccountDifferent || (address !== nativeSegwit && address !== taproot))
    reasons.push('account-mismatch');
  if (!reading.signer) reasons.push('missing-payment-key');
  if (reading.isTooLarge) reasons.push('message-too-large');
  return reasons;
}

function toSignable(
  request: BitcoinMessageRequest,
  { signer, signing }: Bip322ApprovalReading
): BitcoinMessageSignable | null {
  if (!signer || !signing) return null;
  return {
    message: request.message,
    messageHash: signing.messageHash,
    address: signer.address,
    key: signingKeys[request.paymentType],
    publicKey: signer.publicKey,
    psbtHex: signing.psbtHex,
    sighashType: signing.sighashType,
    signatureHash: signing.signatureHash,
  };
}

function copyMessageExtras({
  bitcoinNetwork,
  accountKeys,
}: BitcoinMessageApprovalContext): BitcoinMessageExtras {
  return { bitcoinNetwork, accountKeys: copyBitcoinAccountKeys(accountKeys) };
}

const accountKeyNames: Record<BitcoinMessagePaymentType, keyof BitcoinAccountKeys> = {
  p2wpkh: 'nativeSegwit',
  p2tr: 'taproot',
};

export function createBitcoinMessageApproval(
  rawRequest: unknown,
  context: BitcoinMessageApprovalContext
): BitcoinMessageApprovalResult {
  return createApproval<BitcoinMessageModel>(context, copyMessageExtras, shown => {
    const request = parseRequest(rawRequest);
    if (!request) return { ok: false, reason: 'invalid-request' };
    const accountKeys = parseBitcoinAccountKeys(shown.accountKeys);
    if (!accountKeys) return { ok: false, reason: 'invalid-account-key' };
    const reading = readBip322MessageForApproval({
      message: request.message,
      paymentType: request.paymentType,
      network: shown.bitcoinNetwork,
      accountKeys,
    });
    const hasUnusableKey =
      !reading.signer && shown.accountKeys[accountKeyNames[request.paymentType]] !== undefined;
    if (hasUnusableKey) return { ok: false, reason: 'invalid-account-key' };
    const message = toApprovalText(request.message, maxBip322MessageBytes);
    return {
      ok: true,
      findings: {
        blockReasons: getBlockReasons(request, shown, reading),
        warningReasons: message.escaped ? ['hidden-message-characters'] : [],
        signable: toSignable(request, reading),
        toApproval(base) {
          return {
            ...base,
            bitcoinNetwork: shown.bitcoinNetwork,
            accountAddresses: reading.accountAddresses,
            paymentType: request.paymentType,
            address: reading.signer?.address ?? null,
            message,
            messageHash: reading.signing?.messageHash ?? null,
          };
        },
      },
    };
  });
}
