import {
  maxStacksMessageBytes,
  readStacksMessageSigner,
  readStacksPlainMessage,
  readStacksStructuredMessage,
} from '@leather.io/stacks';

import {
  type ApprovalDerivation,
  type ApprovalShownContext,
  createApproval,
} from '../approval-model';
import { readOptionalString, readRequestField, toRequestObject } from '../approval-request';
import { isSignInMessageForAnotherOrigin, toApprovalText } from '../approval-text';
import type {
  StacksApprovalMessage,
  StacksMessageApproval,
  StacksMessageApprovalContext,
  StacksMessageApprovalFailure,
  StacksMessageApprovalResult,
  StacksMessageBlockReason,
  StacksMessageSignable,
  StacksMessageWarningReason,
} from './stacks-message-approval.types';

interface StacksMessageExtras {
  chainId: number;
  publicKey: string;
}

interface StacksMessageModel {
  context: StacksMessageApprovalContext;
  extras: StacksMessageExtras;
  signable: StacksMessageSignable;
  approval: StacksMessageApproval;
  failure: StacksMessageApprovalFailure;
  blockReason: StacksMessageBlockReason;
  warningReason: StacksMessageWarningReason;
}

type Shown = ApprovalShownContext<StacksMessageModel>;

type StacksMessageRequest =
  | { kind: 'plain'; message: string; network: string | null }
  | { kind: 'structured'; message: string; domain: string; network: string | null };

type StacksMessageMethod = 'stx_signMessage' | 'stx_signStructuredMessage';

function parseMessageKind(method: StacksMessageMethod, messageType: unknown) {
  if (method === 'stx_signStructuredMessage') return 'structured';
  if (messageType === undefined || messageType === 'utf8') return 'plain';
  return messageType === 'structured' ? 'structured' : null;
}

function parseRequest(method: StacksMessageMethod, input: unknown): StacksMessageRequest | null {
  const fields = toRequestObject(input);
  if (!fields) return null;
  const message = readRequestField(fields, 'message');
  const domain = readRequestField(fields, 'domain');
  const network = readOptionalString(readRequestField(fields, 'network'));
  const kind = parseMessageKind(method, readRequestField(fields, 'messageType'));
  if (typeof message !== 'string' || message === '' || network === undefined || kind === null)
    return null;
  if (kind === 'plain') return { kind, message, network };
  return typeof domain === 'string' ? { kind, message, domain, network } : null;
}

function getContextBlockReasons(
  request: StacksMessageRequest,
  shown: Shown,
  signerAddress: string
) {
  const reasons: StacksMessageBlockReason[] = [];
  if (request.network !== null && request.network !== shown.network.id)
    reasons.push('network-mismatch');
  if (signerAddress !== shown.signingAccount.address) reasons.push('account-mismatch');
  return reasons;
}

function copyMessageExtras({
  chainId,
  publicKey,
}: StacksMessageApprovalContext): StacksMessageExtras {
  return { chainId, publicKey };
}

interface MessageFindings {
  blockReasons: StacksMessageBlockReason[];
  warningReasons: StacksMessageWarningReason[];
  message: StacksApprovalMessage;
  signable: StacksMessageSignable | null;
}

type MessageDerivation =
  | { ok: true; findings: MessageFindings }
  | { ok: false; reason: StacksMessageApprovalFailure };

function derivePlainMessage(message: string, shown: Shown, publicKey: string): MessageDerivation {
  const reading = readStacksPlainMessage(message);
  const text = toApprovalText(message, maxStacksMessageBytes);
  const blockReasons: StacksMessageBlockReason[] = [];
  if (isSignInMessageForAnotherOrigin(message, shown.requester))
    blockReasons.push('sign-in-domain-mismatch');
  if (reading.status === 'too-large') blockReasons.push('message-too-large');
  const messageHash = reading.status === 'read' ? reading.messageHash : null;
  return {
    ok: true,
    findings: {
      blockReasons,
      warningReasons: text.escaped ? ['hidden-message-characters'] : [],
      message: { kind: 'plain', text },
      signable: messageHash === null ? null : { kind: 'plain', message, messageHash, publicKey },
    },
  };
}

function deriveStructuredMessage(
  message: string,
  domain: string,
  shown: Shown,
  publicKey: string
): MessageDerivation {
  const read = readStacksStructuredMessage(message, domain);
  if (!read.ok) return read;
  const { reading } = read;
  const { domainFields, messageHash } = reading;
  const blockReasons: StacksMessageBlockReason[] = [];
  if (!domainFields) blockReasons.push('invalid-message-domain');
  const walletChainId = Number.isSafeInteger(shown.chainId) ? BigInt(shown.chainId) : null;
  if (domainFields && domainFields.chainId !== walletChainId)
    blockReasons.push('chain-id-mismatch');
  return {
    ok: true,
    findings: {
      blockReasons,
      warningReasons: [],
      message: {
        kind: 'structured',
        value: reading.message,
        domain: {
          value: reading.domain,
          name: domainFields?.name ?? null,
          version: domainFields?.version ?? null,
          chainId: domainFields?.chainId ?? null,
        },
      },
      signable:
        messageHash === null
          ? null
          : {
              kind: 'structured',
              message: reading.messageHex,
              domain: reading.domainHex,
              messageHash,
              publicKey,
            },
    },
  };
}

function deriveMessageApproval(
  method: StacksMessageMethod,
  rawRequest: unknown,
  shown: Shown
): ApprovalDerivation<StacksMessageModel> {
  const request = parseRequest(method, rawRequest);
  if (!request) return { ok: false, reason: 'invalid-request' };
  const signer = readStacksMessageSigner(shown.publicKey, shown.network.mode);
  if (!signer) return { ok: false, reason: 'invalid-account-key' };
  const derived =
    request.kind === 'plain'
      ? derivePlainMessage(request.message, shown, signer.publicKey)
      : deriveStructuredMessage(request.message, request.domain, shown, signer.publicKey);
  if (!derived.ok) return derived;
  const { blockReasons, warningReasons, message, signable } = derived.findings;
  return {
    ok: true,
    findings: {
      blockReasons: [...getContextBlockReasons(request, shown, signer.address), ...blockReasons],
      warningReasons,
      signable,
      toApproval(base) {
        const messageHash = signable?.messageHash ?? null;
        return { ...base, publicKey: signer.publicKey, message, messageHash };
      },
    },
  };
}

export function createStacksMessageApproval(
  rawRequest: unknown,
  context: StacksMessageApprovalContext
): StacksMessageApprovalResult {
  return createApproval<StacksMessageModel>(context, copyMessageExtras, shown =>
    deriveMessageApproval('stx_signMessage', rawRequest, shown)
  );
}

export function createStacksStructuredMessageApproval(
  rawRequest: unknown,
  context: StacksMessageApprovalContext
): StacksMessageApprovalResult {
  return createApproval<StacksMessageModel>(context, copyMessageExtras, shown =>
    deriveMessageApproval('stx_signStructuredMessage', rawRequest, shown)
  );
}
