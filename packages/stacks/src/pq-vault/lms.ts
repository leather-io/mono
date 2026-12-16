import { sha256 } from '@noble/hashes/sha256';
import { concatBytes } from '@noble/hashes/utils';

import { bytesEqual } from './pq-vault-bytes';

const hashLength = 24;
const winternitzWidth = 4;
const winternitzMaxDigit = 2 ** winternitzWidth - 1;
const otsChainCount = 51;
const checksumLeftShift = 4;
const identifierLength = 16;
const lmOtsTypeSha256N24W4 = 7;
const lmsTypeSha256M24H5 = 0x0a;
// Signing and key creation support height 5 only (32 leaves), the vault default.
// Verification accepts every SHA-256/192 W4 height the vault contract accepts (5 to 25).
const vaultTreeHeight = 5;
const maxLeafIndex = 0xffffffff;
const publicKeyLength = 8 + identifierLength + hashLength;
const otsSignatureLength = 4 + hashLength + otsChainCount * hashLength;

const domainPublicKey = 0x8080;
const domainMessage = 0x8181;
const domainLeaf = 0x8282;
const domainInterior = 0x8383;
const randomizerIndex = 0xfffd;
const privateKeyMarker = 0xff;

const lmsHeightsByType = new Map([
  [0x0a, 5],
  [0x0b, 10],
  [0x0c, 15],
  [0x0d, 20],
  [0x0e, 25],
]);

interface LmsKeyMaterial {
  seed: Uint8Array;
  identifier: Uint8Array;
}

interface SignLmOtsMessageArgs extends LmsKeyMaterial {
  leaf: number;
  message: Uint8Array;
}

interface SignLmsMessageArgs extends SignLmOtsMessageArgs {
  /** The key registered in the vault. Signing throws unless the key material builds this key. */
  publicKey: Uint8Array;
}

export interface LmsSignatureVerification {
  leaf: number;
  leafCount: number;
}

interface VerifyLmsSignatureArgs {
  publicKey: Uint8Array;
  message: Uint8Array;
  signature: Uint8Array;
}

function u32str(value: number) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value);
  return bytes;
}

function u16str(value: number) {
  const bytes = new Uint8Array(2);
  new DataView(bytes.buffer).setUint16(0, value);
  return bytes;
}

function u8str(value: number) {
  return Uint8Array.of(value);
}

function readU32(bytes: Uint8Array, offset: number) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset);
}

function hash(...parts: Uint8Array[]) {
  return sha256(concatBytes(...parts)).slice(0, hashLength);
}

function coefficient(bytes: Uint8Array, index: number) {
  const digitsPerByte = 8 / winternitzWidth;
  const byte = bytes[Math.floor(index / digitsPerByte)];
  const shift = 8 - (winternitzWidth * (index % digitsPerByte) + winternitzWidth);
  return (byte >> shift) & winternitzMaxDigit;
}

function messageDigits(messageHash: Uint8Array) {
  const hashDigitCount = (hashLength * 8) / winternitzWidth;
  let checksum = 0;
  for (let i = 0; i < hashDigitCount; i++) {
    checksum += winternitzMaxDigit - coefficient(messageHash, i);
  }
  const withChecksum = concatBytes(messageHash, u16str(checksum << checksumLeftShift));
  return Array.from({ length: otsChainCount }, (_, i) => coefficient(withChecksum, i));
}

function chain(
  identifier: Uint8Array,
  leaf: number,
  chainIndex: number,
  start: Uint8Array,
  from: number,
  to: number
) {
  let value = start;
  for (let step = from; step < to; step++) {
    value = hash(identifier, u32str(leaf), u16str(chainIndex), u8str(step), value);
  }
  return value;
}

function otsPrivateValue({ seed, identifier }: LmsKeyMaterial, leaf: number, chainIndex: number) {
  return hash(identifier, u32str(leaf), u16str(chainIndex), u8str(privateKeyMarker), seed);
}

function otsMessageHash(
  identifier: Uint8Array,
  leaf: number,
  randomizer: Uint8Array,
  message: Uint8Array
) {
  return hash(identifier, u32str(leaf), u16str(domainMessage), randomizer, message);
}

function otsPublicKeyHash(identifier: Uint8Array, leaf: number, chainEnds: Uint8Array[]) {
  return hash(identifier, u32str(leaf), u16str(domainPublicKey), ...chainEnds);
}

function assertLeaf(leaf: number, leafCount: number) {
  if (!Number.isInteger(leaf) || leaf < 0 || leaf >= leafCount)
    throw new Error(`LMS leaf must be an integer from 0 to ${leafCount - 1}`);
}

function assertKeyMaterial({ seed, identifier }: LmsKeyMaterial) {
  if (seed.length !== hashLength) throw new Error(`LMS seed must be ${hashLength} bytes`);
  if (identifier.length !== identifierLength)
    throw new Error(`LMS identifier must be ${identifierLength} bytes`);
}

function otsPublicKey(keyMaterial: LmsKeyMaterial, leaf: number) {
  const chainEnds = Array.from({ length: otsChainCount }, (_, i) =>
    chain(
      keyMaterial.identifier,
      leaf,
      i,
      otsPrivateValue(keyMaterial, leaf, i),
      0,
      winternitzMaxDigit
    )
  );
  return otsPublicKeyHash(keyMaterial.identifier, leaf, chainEnds);
}

/**
 * Signs one message with one LM-OTS key. Exported for the RFC 9858 test vector only and
 * deliberately left out of the package index: callers sign with `signLmsMessage`.
 */
export function signLmOtsMessage({ seed, identifier, leaf, message }: SignLmOtsMessageArgs) {
  assertKeyMaterial({ seed, identifier });
  assertLeaf(leaf, maxLeafIndex + 1);
  const randomizer = hash(
    identifier,
    u32str(leaf),
    u16str(randomizerIndex),
    u8str(privateKeyMarker),
    seed
  );
  const digits = messageDigits(otsMessageHash(identifier, leaf, randomizer, message));
  const chainValues = digits.map((digit, i) =>
    chain(identifier, leaf, i, otsPrivateValue({ seed, identifier }, leaf, i), 0, digit)
  );
  return concatBytes(u32str(lmOtsTypeSha256N24W4), randomizer, ...chainValues);
}

function buildVaultTree(keyMaterial: LmsKeyMaterial) {
  const leafCount = 2 ** vaultTreeHeight;
  const nodes: Uint8Array[] = [];
  for (let leaf = 0; leaf < leafCount; leaf++) {
    const nodeNumber = leafCount + leaf;
    nodes[nodeNumber] = hash(
      keyMaterial.identifier,
      u32str(nodeNumber),
      u16str(domainLeaf),
      otsPublicKey(keyMaterial, leaf)
    );
  }
  for (let nodeNumber = leafCount - 1; nodeNumber >= 1; nodeNumber--) {
    nodes[nodeNumber] = hash(
      keyMaterial.identifier,
      u32str(nodeNumber),
      u16str(domainInterior),
      nodes[2 * nodeNumber],
      nodes[2 * nodeNumber + 1]
    );
  }
  return nodes;
}

function encodePublicKey(identifier: Uint8Array, root: Uint8Array) {
  return concatBytes(u32str(lmsTypeSha256M24H5), u32str(lmOtsTypeSha256N24W4), identifier, root);
}

/** True when `key` is a 48-byte SHA-256/192 W4 LMS public key of a height the vault accepts. */
export function isLmsPublicKey(key: Uint8Array) {
  return (
    key.length === publicKeyLength &&
    lmsHeightsByType.has(readU32(key, 0)) &&
    readU32(key, 4) === lmOtsTypeSha256N24W4
  );
}

export function createLmsPublicKey(keyMaterial: LmsKeyMaterial) {
  assertKeyMaterial(keyMaterial);
  return encodePublicKey(keyMaterial.identifier, buildVaultTree(keyMaterial)[1]);
}

/**
 * Signs `message` with one leaf of a height-5 tree. LMS is stateful: the caller must never sign two
 * different messages with the same leaf, and must record a leaf as used before the signature
 * leaves the device.
 */
export function signLmsMessage({ seed, identifier, leaf, message, publicKey }: SignLmsMessageArgs) {
  assertKeyMaterial({ seed, identifier });
  const leafCount = 2 ** vaultTreeHeight;
  assertLeaf(leaf, leafCount);
  const nodes = buildVaultTree({ seed, identifier });
  if (!bytesEqual(encodePublicKey(identifier, nodes[1]), publicKey))
    throw new Error('LMS key material does not match the vault public key');
  const authenticationPath: Uint8Array[] = [];
  for (let nodeNumber = leafCount + leaf; nodeNumber > 1; nodeNumber >>= 1) {
    authenticationPath.push(nodes[nodeNumber ^ 1]);
  }
  return concatBytes(
    u32str(leaf),
    signLmOtsMessage({ seed, identifier, leaf, message }),
    u32str(lmsTypeSha256M24H5),
    ...authenticationPath
  );
}

export function verifyLmsSignature({
  publicKey,
  message,
  signature,
}: VerifyLmsSignatureArgs): LmsSignatureVerification | null {
  if (publicKey.length !== publicKeyLength || signature.length < 8) return null;
  const lmsType = readU32(publicKey, 0);
  const height = lmsHeightsByType.get(lmsType);
  if (height === undefined || readU32(publicKey, 4) !== lmOtsTypeSha256N24W4) return null;
  const identifier = publicKey.slice(8, 8 + identifierLength);
  const root = publicKey.slice(8 + identifierLength);

  const leafCount = 2 ** height;
  const expectedLength = 4 + otsSignatureLength + 4 + height * hashLength;
  if (signature.length !== expectedLength) return null;
  const leaf = readU32(signature, 0);
  if (leaf >= leafCount || readU32(signature, 4) !== lmOtsTypeSha256N24W4) return null;
  if (readU32(signature, 4 + otsSignatureLength) !== lmsType) return null;

  const randomizer = signature.slice(8, 8 + hashLength);
  const chainValuesOffset = 8 + hashLength;
  const digits = messageDigits(otsMessageHash(identifier, leaf, randomizer, message));
  const chainEnds = digits.map((digit, i) => {
    const offset = chainValuesOffset + i * hashLength;
    const chainValue = signature.slice(offset, offset + hashLength);
    return chain(identifier, leaf, i, chainValue, digit, winternitzMaxDigit);
  });
  const candidateOtsPublicKey = otsPublicKeyHash(identifier, leaf, chainEnds);

  const pathOffset = 4 + otsSignatureLength + 4;
  let nodeNumber = leafCount + leaf;
  let node = hash(identifier, u32str(nodeNumber), u16str(domainLeaf), candidateOtsPublicKey);
  for (let level = 0; nodeNumber > 1; level++) {
    const offset = pathOffset + level * hashLength;
    const sibling = signature.slice(offset, offset + hashLength);
    const parent = nodeNumber >> 1;
    node =
      nodeNumber % 2 === 1
        ? hash(identifier, u32str(parent), u16str(domainInterior), sibling, node)
        : hash(identifier, u32str(parent), u16str(domainInterior), node, sibling);
    nodeNumber = parent;
  }

  if (!bytesEqual(node, root)) return null;
  return { leaf, leafCount };
}
