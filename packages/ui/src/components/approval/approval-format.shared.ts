import { getDomain } from 'tldts';

import { parseWebOrigin } from '@leather.io/utils';

export const leatherOrigin = 'https://leather.io';
const leatherOrigins = [leatherOrigin, 'https://app.leather.io'];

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

function splitHost(url: URL) {
  const port = url.port ? `:${url.port}` : '';
  const unsplit = { subdomainLabels: [], registrable: url.host };
  const domain = getDomain(url.hostname, { allowPrivateDomains: true, validateHostname: false });
  if (!domain) return unsplit;
  const domainSuffix = `.${domain}`;
  if (!url.hostname.endsWith(domainSuffix)) return unsplit;
  return {
    subdomainLabels: url.hostname.slice(0, -domainSuffix.length).split('.'),
    registrable: `${domain}${port}`,
  };
}

export function parseRequesterOrigin(origin: string): RequesterOrigin {
  const parsed = parseWebOrigin(origin);
  if (!parsed.ok) return { isKnown: false };
  const { url, isSecure } = parsed;
  return {
    isKnown: true,
    origin: url.origin,
    isSecure,
    isLeather: leatherOrigins.includes(url.origin),
    scheme: isSecure ? '' : `${url.protocol}//`,
    ...splitHost(url),
  };
}

const visibleCharacter =
  /[^\p{White_Space}\p{Default_Ignorable_Code_Point}\p{Cc}\p{Co}\p{Cn}\u2800\uFFFC]/u;

export function hasVisibleCharacter(text: string) {
  return visibleCharacter.test(text);
}

const lineBreak = '\n';
const hiddenCharacter =
  /[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Cn}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\u2800\uFFFC]|(?! )\p{Zs}/u;

function showCharacter(character: string) {
  if (character === lineBreak || !hiddenCharacter.test(character)) return character;
  return `\\u{${(character.codePointAt(0) ?? 0).toString(16)}}`;
}

export function showHiddenCharacters(text: string) {
  return Array.from(text, showCharacter).join('');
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
