import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, utf8ToBytes } from '@stacks/common';
import { hashMessage } from '@stacks/encryption';
import {
  ClarityType,
  type ClarityValue,
  deserializeCV,
  encodeStructuredDataBytes,
  publicKeyToAddress,
  serializeCV,
} from '@stacks/transactions';
import { entries } from 'remeda';

import type { NetworkModes } from '@leather.io/models';
import { readHexInput } from '@leather.io/utils';

import {
  escapeToPrintableAscii,
  findClarityValueProblem,
  toStacksApprovalClarityValue,
} from './stacks-clarity-display';
import type { StacksApprovalClarityValue } from './stacks-transaction-reading.types';
import { parsePublicKeyHex } from './stacks-vault';

export const maxStacksMessageBytes = 16 * 1024;

export interface StacksMessageSigner {
  publicKey: string;
  address: string;
}

export function readStacksMessageSigner(
  publicKey: string,
  mode: NetworkModes
): StacksMessageSigner | null {
  const key = parsePublicKeyHex(publicKey);
  if (!key) return null;
  return { publicKey: key, address: publicKeyToAddress(key, mode) };
}

export type StacksPlainMessageReading =
  | { status: 'read'; byteLength: number; messageHash: string }
  | { status: 'too-large' };

export function readStacksPlainMessage(message: string): StacksPlainMessageReading {
  if (message.length > maxStacksMessageBytes) return { status: 'too-large' };
  const byteLength = utf8ToBytes(message).length;
  if (byteLength > maxStacksMessageBytes) return { status: 'too-large' };
  return { status: 'read', byteLength, messageHash: bytesToHex(hashMessage(message)) };
}

export interface StacksMessageDomainFields {
  name: string;
  version: string;
  chainId: bigint;
}

export interface StacksStructuredMessageReading {
  message: StacksApprovalClarityValue;
  messageHex: string;
  domain: StacksApprovalClarityValue;
  domainHex: string;
  domainFields: StacksMessageDomainFields | null;
  messageHash: string | null;
}

export type StacksStructuredMessageFailure =
  | 'undecodable-message'
  | 'undecodable-domain'
  | 'message-too-large'
  | 'invalid-name'
  | 'invalid-clarity-value';

export type StacksStructuredMessageResult =
  | { ok: true; reading: StacksStructuredMessageReading }
  | { ok: false; reason: StacksStructuredMessageFailure };

type DecodedValue =
  | { ok: true; value: ClarityValue; hex: string }
  | {
      ok: false;
      reason: 'undecodable' | 'message-too-large' | 'invalid-name' | 'invalid-clarity-value';
    };

function decodeClarityValue(input: unknown): DecodedValue {
  const read = readHexInput(input, maxStacksMessageBytes);
  if (!read.ok)
    return { ok: false, reason: read.reason === 'too-large' ? 'message-too-large' : 'undecodable' };
  try {
    const value = deserializeCV(read.hex);
    if (serializeCV(value) !== read.hex) return { ok: false, reason: 'undecodable' };
    const problem = findClarityValueProblem(value);
    return problem ? { ok: false, reason: problem } : { ok: true, value, hex: read.hex };
  } catch {
    return { ok: false, reason: 'undecodable' };
  }
}

function readDomainFields(domain: ClarityValue): StacksMessageDomainFields | null {
  if (domain.type !== ClarityType.Tuple) return null;
  const fields = new Map(entries(domain.value));
  const name = fields.get('name');
  const version = fields.get('version');
  const chainId = fields.get('chain-id');
  if (name?.type !== ClarityType.StringASCII || version?.type !== ClarityType.StringASCII)
    return null;
  if (chainId?.type !== ClarityType.UInt) return null;
  return {
    name: escapeToPrintableAscii(name.value),
    version: escapeToPrintableAscii(version.value),
    chainId: BigInt(chainId.value),
  };
}

export function readStacksStructuredMessage(
  message: unknown,
  domain: unknown
): StacksStructuredMessageResult {
  const decodedMessage = decodeClarityValue(message);
  if (!decodedMessage.ok)
    return {
      ok: false,
      reason:
        decodedMessage.reason === 'undecodable' ? 'undecodable-message' : decodedMessage.reason,
    };
  const decodedDomain = decodeClarityValue(domain);
  if (!decodedDomain.ok)
    return {
      ok: false,
      reason: decodedDomain.reason === 'undecodable' ? 'undecodable-domain' : decodedDomain.reason,
    };
  const domainFields = readDomainFields(decodedDomain.value);
  return {
    ok: true,
    reading: {
      message: toStacksApprovalClarityValue(decodedMessage.value),
      messageHex: decodedMessage.hex,
      domain: toStacksApprovalClarityValue(decodedDomain.value),
      domainHex: decodedDomain.hex,
      domainFields,
      messageHash: domainFields
        ? bytesToHex(
            sha256(
              encodeStructuredDataBytes({
                message: decodedMessage.value,
                domain: decodedDomain.value,
              })
            )
          )
        : null,
    },
  };
}
