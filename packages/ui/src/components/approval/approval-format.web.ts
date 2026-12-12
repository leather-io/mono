const multiPartSuffixes = new Set([
  'co.uk',
  'org.uk',
  'ac.uk',
  'gov.uk',
  'com.au',
  'net.au',
  'org.au',
  'co.nz',
  'co.jp',
  'co.kr',
  'co.in',
  'co.za',
  'com.br',
  'com.cn',
  'com.hk',
  'com.mx',
  'com.sg',
  'github.io',
  'pages.dev',
  'vercel.app',
  'netlify.app',
  'workers.dev',
]);

const ipv4Pattern = /^\d{1,3}(\.\d{1,3}){3}$/;

const secureProtocol = 'https:';
const webProtocols = ['http:', secureProtocol];
export const leatherOrigin = 'https://leather.io';
const leatherOrigins = [leatherOrigin, 'https://app.leather.io'];
const maxHostnameLength = 253;
const maxHostnameLabelLength = 63;
const upperCaseAscii = /[A-Z]/g;
const plainHostnamePattern = /^[a-z0-9_-]+(\.[a-z0-9_-]+)*$/;
const ipv6HostnamePattern = /^\[[0-9a-f:.]+\]$/;

interface RequesterSite {
  isKnown: true;
  origin: string;
  isSecure: boolean;
  isLeather: boolean;
  scheme: string;
  subdomainLabels: string[];
  registrable: string;
}

interface UnknownRequester {
  isKnown: false;
}

export type RequesterOrigin = RequesterSite | UnknownRequester;

function parseUrl(origin: string) {
  try {
    return new URL(origin);
  } catch {
    return undefined;
  }
}

function registrableLabelCount(labels: string[]) {
  const lastTwo = labels.slice(-2).join('.');
  return multiPartSuffixes.has(lastTwo) ? 3 : 2;
}

function splitHost(url: URL) {
  const port = url.port ? `:${url.port}` : '';
  const labels = url.hostname.split('.');
  const keep = registrableLabelCount(labels);
  if (ipv4Pattern.test(url.hostname) || url.hostname.startsWith('[') || labels.length <= keep) {
    return { subdomainLabels: [], registrable: url.host };
  }
  return {
    subdomainLabels: labels.slice(0, -keep),
    registrable: `${labels.slice(-keep).join('.')}${port}`,
  };
}

function isOriginOnly(url: URL, origin: string) {
  const input = origin.replace(upperCaseAscii, letter => letter.toLowerCase());
  const defaultPort = url.protocol === secureProtocol ? '443' : '80';
  const withDefaultPort = `${url.protocol}//${url.hostname}:${defaultPort}`;
  return [url.origin, withDefaultPort].some(
    candidate => input === candidate || input === `${candidate}/`
  );
}

function isPlainHostname(hostname: string) {
  return plainHostnamePattern.test(hostname) || ipv6HostnamePattern.test(hostname);
}

function isWithinDnsLimits(hostname: string) {
  if (hostname.length > maxHostnameLength) return false;
  return hostname.split('.').every(label => label.length <= maxHostnameLabelLength);
}

export function parseRequesterOrigin(origin: string): RequesterOrigin {
  const url = parseUrl(origin);
  if (!url || !webProtocols.includes(url.protocol)) return { isKnown: false };
  if (!isOriginOnly(url, origin) || !isPlainHostname(url.hostname)) return { isKnown: false };
  if (!isWithinDnsLimits(url.hostname)) return { isKnown: false };
  const isSecure = url.protocol === secureProtocol;
  return {
    isKnown: true,
    origin: url.origin,
    isSecure,
    isLeather: leatherOrigins.includes(url.origin),
    scheme: isSecure ? '' : `${url.protocol}//`,
    ...splitHost(url),
  };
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

const visibleCharacter =
  /[^\p{White_Space}\p{Default_Ignorable_Code_Point}\p{Cc}\p{Co}\p{Cn}\u2800\uFFFC]/u;

export function hasVisibleCharacter(text: string) {
  return visibleCharacter.test(text);
}

const printableAscii = /^[\x21-\x7E]+$/;

export const noAddressLabel = 'No address';

export function isPrintableAscii(text: string) {
  return printableAscii.test(text);
}

export function splitContractId(contractId: string) {
  const dotIndex = contractId.indexOf('.');
  if (dotIndex === -1) return { address: contractId, name: undefined };
  return { address: contractId.slice(0, dotIndex), name: contractId.slice(dotIndex + 1) };
}
