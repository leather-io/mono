const magicBytes = 5;
const firstWideSizeMarker = 0xfd;
const byteRange = 256;
const wideSizeBytes: Partial<Record<number, number>> = { 0xfd: 2, 0xfe: 4, 0xff: 8 };
const publicKeyEntryTypes = new Set([0x01, 0x02, 0x06, 0x07, 0x14]);

export function tryOrNull<T>(compute: () => T): T | null {
  try {
    return compute();
  } catch {
    return null;
  }
}

interface SizeRead {
  value: number;
  next: number;
}

function readCompactSize(bytes: Uint8Array, offset: number): SizeRead | null {
  const first = bytes[offset];
  if (first === undefined) return null;
  if (first < firstWideSizeMarker) return { value: first, next: offset + 1 };
  const width = wideSizeBytes[first];
  if (width === undefined || offset + 1 + width > bytes.length) return null;
  const value = bytes
    .subarray(offset + 1, offset + 1 + width)
    .reduceRight((total, byte) => total * byteRange + byte, 0);
  return { value, next: offset + 1 + width };
}

type EntryKind = 'map-end' | 'public-key' | 'other';

interface EntryRead {
  kind: EntryKind;
  next: number;
}

function readEntry(bytes: Uint8Array, offset: number): EntryRead | null {
  const keyLength = readCompactSize(bytes, offset);
  if (!keyLength) return null;
  if (keyLength.value === 0) return { kind: 'map-end', next: keyLength.next };
  const keyEnd = keyLength.next + keyLength.value;
  const type = readCompactSize(bytes, keyLength.next);
  if (!type || type.next > keyEnd) return null;
  const valueLength = readCompactSize(bytes, keyEnd);
  if (!valueLength) return null;
  const next = valueLength.next + valueLength.value;
  if (next > bytes.length) return null;
  const hasKeyData = keyEnd > type.next;
  const isPublicKeyEntry = hasKeyData && publicKeyEntryTypes.has(type.value);
  return { kind: isPublicKeyEntry ? 'public-key' : 'other', next };
}

interface PsbtMapScan {
  maps: number;
  publicKeyEntries: number;
}

export function scanPsbtMaps(psbt: Uint8Array): PsbtMapScan | null {
  const scan = { maps: 0, publicKeyEntries: 0, offset: magicBytes, isInsideMap: false };
  while (scan.offset < psbt.length) {
    const entry = readEntry(psbt, scan.offset);
    if (!entry) return null;
    scan.offset = entry.next;
    scan.isInsideMap = entry.kind !== 'map-end';
    if (entry.kind === 'map-end') scan.maps += 1;
    if (entry.kind === 'public-key') scan.publicKeyEntries += 1;
  }
  if (scan.isInsideMap) return null;
  return { maps: scan.maps, publicKeyEntries: scan.publicKeyEntries };
}
