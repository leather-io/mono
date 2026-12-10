import { hexToBytes } from '@stacks/common';

import type { PsbtApprovalDestination } from '@leather.io/bitcoin';
import { assertUnreachable } from '@leather.io/utils';

import type {
  BitcoinApprovalData,
  BitcoinApprovalHex,
  BitcoinApprovalScript,
} from './bitcoin-psbt-approval.types';

const maxDisplayBytes = 256;
const firstPrintableByte = 0x20;
const lastPrintableByte = 0x7e;
const escapedCharacters = new Set(['"', '\\']);
const hexCharactersPerByte = 2;

function toPrintableCharacter(byte: number) {
  const character = String.fromCharCode(byte);
  if (escapedCharacters.has(character)) return `\\${character}`;
  if (byte >= firstPrintableByte && byte <= lastPrintableByte) return character;
  return `\\x${byte.toString(16).padStart(hexCharactersPerByte, '0')}`;
}

export function toBitcoinApprovalHex(hex: string): BitcoinApprovalHex {
  const maxHexLength = maxDisplayBytes * hexCharactersPerByte;
  if (hex.length <= maxHexLength) return { hex, truncated: false };
  return { hex: hex.slice(0, maxHexLength), truncated: true };
}

function toBitcoinApprovalData(hex: string): BitcoinApprovalData {
  const shown = toBitcoinApprovalHex(hex);
  const text = Array.from(hexToBytes(shown.hex), toPrintableCharacter).join('');
  return { hex: shown.hex, text, truncated: shown.truncated };
}

export function toBitcoinApprovalScript(
  destination: PsbtApprovalDestination,
  scriptHex: string
): BitcoinApprovalScript {
  switch (destination.kind) {
    case 'address':
      return { kind: 'address', type: destination.type, address: destination.address };
    case 'op-return':
      return { kind: 'op-return', data: toBitcoinApprovalData(destination.dataHex) };
    case 'runestone':
      return { kind: 'runestone', data: toBitcoinApprovalHex(destination.dataHex) };
    case 'unknown':
      return { kind: 'unknown', script: toBitcoinApprovalHex(scriptHex) };
    default:
      return assertUnreachable(destination);
  }
}

export function isTruncatedScript(script: BitcoinApprovalScript) {
  if (script.kind === 'op-return') return script.data.truncated;
  if (script.kind === 'runestone') return script.data.truncated;
  if (script.kind === 'unknown') return script.script.truncated;
  return false;
}
