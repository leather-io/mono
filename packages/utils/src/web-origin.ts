const secureProtocol = 'https:';
const defaultPorts = new Map([
  ['http:', '80'],
  [secureProtocol, '443'],
]);
const maxHostnameLength = 253;
const maxHostnameLabelLength = 63;
const upperCaseAscii = /[A-Z]/g;
const plainHostnamePattern = /^[a-z0-9_-]+(\.[a-z0-9_-]+)*$/;
const ipv6HostnamePattern = /^\[[0-9a-f:.]+\]$/;

export type WebOrigin =
  | { ok: true; url: URL; isSecure: boolean }
  | { ok: false; reason: 'unparseable-origin' | 'unsupported-scheme' | 'not-an-origin' };

function parseUrl(origin: string) {
  try {
    return new URL(origin);
  } catch {
    return undefined;
  }
}

function isOriginOnly(url: URL, origin: string, defaultPort: string) {
  const input = origin.replace(upperCaseAscii, letter => letter.toLowerCase());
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

export function parseWebOrigin(origin: string): WebOrigin {
  const url = parseUrl(origin);
  if (!url) return { ok: false, reason: 'unparseable-origin' };
  const defaultPort = defaultPorts.get(url.protocol);
  if (defaultPort === undefined) return { ok: false, reason: 'unsupported-scheme' };
  const isOrigin =
    isOriginOnly(url, origin, defaultPort) &&
    isPlainHostname(url.hostname) &&
    isWithinDnsLimits(url.hostname);
  if (!isOrigin) return { ok: false, reason: 'not-an-origin' };
  return { ok: true, url, isSecure: url.protocol === secureProtocol };
}
