const webProtocols = new Set(['http:', 'https:']);
const httpsProtocol = 'https:';
const rootPath = '/';
const trailingDot = /\.$/;
const defaultPorts: Record<string, string> = { 'http:': '80', 'https:': '443' };

export type ApprovalOriginDisplay =
  | { ok: true; origin: string; webOrigin: string }
  | { ok: false; reason: 'unparseable-origin' | 'unsupported-scheme' | 'not-an-origin' };

function parseOrigin(origin: string) {
  try {
    return new URL(origin);
  } catch {
    return null;
  }
}

function isPureOrigin(url: URL, origin: string) {
  if (trailingDot.test(url.hostname)) return false;
  const input = origin.toLowerCase();
  const withDefaultPort = `${url.protocol}//${url.hostname}:${defaultPorts[url.protocol] ?? ''}`;
  return [url.origin, withDefaultPort].some(
    candidate => input === candidate || input === `${candidate}${rootPath}`
  );
}

export function displayOrigin(origin: string): ApprovalOriginDisplay {
  const url = parseOrigin(origin);
  if (!url) return { ok: false, reason: 'unparseable-origin' };
  if (!webProtocols.has(url.protocol)) return { ok: false, reason: 'unsupported-scheme' };
  if (!url.hostname) return { ok: false, reason: 'unparseable-origin' };
  if (!isPureOrigin(url, origin)) return { ok: false, reason: 'not-an-origin' };
  const webOrigin = url.origin;
  if (url.protocol === httpsProtocol) return { ok: true, origin: url.host, webOrigin };
  return { ok: true, origin: `${url.protocol}//${url.host}`, webOrigin };
}

function isDigit(character: string | undefined) {
  return character !== undefined && character >= '0' && character <= '9';
}

function countTrailingZeros(digits: string) {
  let count = 0;
  while (count < digits.length && digits[digits.length - 1 - count] === '0') count += 1;
  return count;
}

export function splitTrailingZeros(amount: string) {
  const unsplit = { significant: amount, trailing: '' };
  const dotIndex = amount.lastIndexOf('.');
  if (dotIndex < 1 || !isDigit(amount[dotIndex - 1])) return unsplit;
  const fraction = amount.slice(dotIndex + 1);
  if (![...fraction].every(isDigit)) return unsplit;
  const zeroCount = countTrailingZeros(fraction);
  if (zeroCount === 0) return unsplit;
  const significant = amount.slice(0, amount.length - zeroCount);
  const trailing = amount.slice(amount.length - zeroCount);
  if (significant.endsWith('.'))
    return { significant: significant.slice(0, -1), trailing: `.${trailing}` };
  return { significant, trailing };
}
