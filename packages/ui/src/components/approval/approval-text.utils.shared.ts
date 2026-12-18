import { isPrintableAscii } from './approval-format.shared';

export function readHighlightedCharacters(address: string, start: number, length: number) {
  if (!isPrintableAscii(address)) return undefined;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(length)) return undefined;
  if (start < 0 || length < 1 || start + length > address.length) return undefined;
  return address.slice(start, start + length);
}
