import { SIGN_IN_MESSAGE_FIRST_LINE } from '@leather.io/constants';

import type { ApprovalRequester } from './approval.types';

const lineBreak = '\n';
const backslash = '\\';
const hiddenCharacter =
  /[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}⠀]|(?! )\p{Zs}/u;
const hiddenCharacters = new RegExp(hiddenCharacter.source, 'gu');
const highSurrogate = /[\ud800-\udbff]/;
const maxSignInHeaderLength = 4096;

export interface ApprovalText {
  text: string;
  escaped: boolean;
  truncated: boolean;
}

function isHidden(character: string) {
  return character !== lineBreak && hiddenCharacter.test(character);
}

function escapeCharacter(character: string) {
  if (character === backslash) return `${backslash}${backslash}`;
  if (!isHidden(character)) return character;
  return `${backslash}u{${(character.codePointAt(0) ?? 0).toString(16)}}`;
}

function cutAtLength(value: string, maxLength: number) {
  if (value.length <= maxLength) return value;
  const endsInsidePair = highSurrogate.test(value.charAt(maxLength - 1));
  return value.slice(0, endsInsidePair ? maxLength - 1 : maxLength);
}

export function toCleanText(value: string, maxLength: number) {
  const visible = value.replace(hiddenCharacters, '');
  return {
    text: cutAtLength(visible.trim(), maxLength).trimEnd(),
    cleaned: visible.length !== value.length,
  };
}

export function toApprovalText(value: string, maxLength: number): ApprovalText {
  const shown = cutAtLength(value, maxLength);
  const truncated = shown.length !== value.length;
  const characters = Array.from(shown);
  if (!characters.some(isHidden)) return { text: shown, escaped: false, truncated };
  return { text: characters.map(escapeCharacter).join(''), escaped: true, truncated };
}

export function isSignInMessageForAnotherOrigin(message: string, requester: ApprovalRequester) {
  const lines = message.slice(0, maxSignInHeaderLength).split(/\r?\n/);
  if (lines[0] !== SIGN_IN_MESSAGE_FIRST_LINE) return false;
  if (requester.source === 'internal') return true;
  const { origin, frameOrigin } = requester;
  const isFromAnotherFrame = frameOrigin !== undefined && frameOrigin !== origin;
  return isFromAnotherFrame || lines[1] !== `Domain: ${origin}`;
}
