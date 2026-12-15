const hexPrefix = '0x';
const hexDigits = /^[0-9a-fA-F]*$/;

export type HexInputResult =
  | { ok: true; hex: string }
  | { ok: false; reason: 'not-hex' | 'too-large' };

export function readHexInput(input: unknown, maxBytes: number): HexInputResult {
  if (typeof input !== 'string') return { ok: false, reason: 'not-hex' };
  const hex = input.startsWith(hexPrefix) ? input.slice(hexPrefix.length) : input;
  if (hex.length > maxBytes * 2) return { ok: false, reason: 'too-large' };
  if (hex.length === 0 || hex.length % 2 !== 0 || !hexDigits.test(hex))
    return { ok: false, reason: 'not-hex' };
  return { ok: true, hex: hex.toLowerCase() };
}
