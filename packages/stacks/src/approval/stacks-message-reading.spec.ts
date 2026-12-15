import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@stacks/common';
import {
  type ClarityValue,
  bufferCV,
  listCV,
  publicKeyFromSignatureRsv,
  serializeCV,
  someCV,
  stringAsciiCV,
  tupleCV,
  uintCV,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { signMessage, signStructuredDataMessage, verifySip018Signature } from '../message-signing';
import { publicKey as accountKey, privateKey, sender } from './stacks-approval-fixtures';
import {
  maxStacksMessageBytes,
  readStacksMessageSigner,
  readStacksPlainMessage,
  readStacksStructuredMessage,
} from './stacks-message-reading';

const sipDomain = tupleCV({
  name: stringAsciiCV('Test App'),
  version: stringAsciiCV('1.0.0'),
  'chain-id': uintCV(1),
});
const sipMessage = stringAsciiCV('Hello World');
const sipHash = '1bfdab6d4158313ce34073fbb8d6b0fc32c154d439def12247a0f44bb2225259';

function hashOf(message: ClarityValue, domain: ClarityValue) {
  const result = readStacksStructuredMessage(serializeCV(message), serializeCV(domain));
  return result.ok ? result.reading.messageHash : null;
}

function withByte(bytes: Uint8Array, at: number, byte: number) {
  const changed = Uint8Array.from(bytes);
  changed[at] = byte;
  return changed;
}

describe(readStacksMessageSigner.name, () => {
  test('gives the address of the key on each network', () => {
    expect(readStacksMessageSigner(accountKey, 'testnet')).toEqual({
      publicKey: accountKey,
      address: sender,
    });
    expect(readStacksMessageSigner(accountKey, 'mainnet')?.address.startsWith('SP')).toEqual(true);
  });

  test('refuses what is not a public key', () => {
    expect(readStacksMessageSigner('zz', 'testnet')).toBeNull();
  });
});

describe(readStacksPlainMessage.name, () => {
  test('hashes with the Stacks message prefix, as the wallet signs', () => {
    const prefixed = utf8ToBytes('\x17Stacks Signed Message:\n\x0bHello World');
    expect(readStacksPlainMessage('Hello World')).toEqual({
      status: 'read',
      byteLength: 11,
      messageHash: bytesToHex(sha256(prefixed)),
    });
  });

  test('reads a message of exactly the size limit and not one byte more', () => {
    expect(readStacksPlainMessage('a'.repeat(maxStacksMessageBytes)).status).toEqual('read');
    expect(readStacksPlainMessage('a'.repeat(maxStacksMessageBytes + 1))).toEqual({
      status: 'too-large',
    });
    expect(readStacksPlainMessage('€'.repeat(maxStacksMessageBytes / 2))).toEqual({
      status: 'too-large',
    });
  });

  test('gives the hash that a wallet signature of any text is made over', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary', maxLength: 300 }), message => {
        const reading = readStacksPlainMessage(message);
        const { signature, publicKey } = signMessage(message, privateKey);
        expect(reading.status).toEqual('read');
        expect(publicKey).toEqual(accountKey);
        if (reading.status !== 'read') return;
        expect(reading.byteLength).toEqual(new TextEncoder().encode(message).length);
        expect(publicKeyFromSignatureRsv(reading.messageHash, signature)).toEqual(accountKey);
      }),
      { numRuns: 100 }
    );
  });
});

describe(readStacksStructuredMessage.name, () => {
  test('matches the SIP-018 test vector', () => {
    expect(hashOf(sipMessage, sipDomain)).toEqual(sipHash);
  });

  test('gives a hash that the wallet signature verifies against', () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 64 }), fc.nat(), (bytes, number) => {
        const message = tupleCV({ data: bufferCV(bytes), items: listCV([uintCV(number)]) });
        const { signature, publicKey } = signStructuredDataMessage(message, sipDomain, privateKey);
        expect(verifySip018Signature({ message, domain: sipDomain, signature, publicKey })).toEqual(
          true
        );
        const messageHash = hashOf(message, sipDomain);
        if (messageHash === null) throw new Error('Expected a message hash');
        expect(publicKeyFromSignatureRsv(messageHash, signature)).toEqual(publicKey);
      }),
      { numRuns: 50 }
    );
  });

  test('accepts a 0x prefix and upper-case hex and keeps the canonical bytes', () => {
    const hex = serializeCV(sipMessage);
    const result = readStacksStructuredMessage(`0x${hex.toUpperCase()}`, serializeCV(sipDomain));
    expect(result.ok && result.reading.messageHex).toEqual(hex);
    expect(result.ok && result.reading.messageHash).toEqual(sipHash);
  });

  test.each([
    ['is not a tuple', uintCV(1)],
    ['has no name', tupleCV({ version: stringAsciiCV('1'), 'chain-id': uintCV(1) })],
    ['has no version', tupleCV({ name: stringAsciiCV('a'), 'chain-id': uintCV(1) })],
    ['has no chain id', tupleCV({ name: stringAsciiCV('a'), version: stringAsciiCV('1') })],
    [
      'has a chain id inside an optional',
      tupleCV({
        name: stringAsciiCV('a'),
        version: stringAsciiCV('1'),
        'chain-id': someCV(uintCV(1)),
      }),
    ],
  ])('reads a domain that %s without fields or a hash', (_name, domain) => {
    const result = readStacksStructuredMessage(serializeCV(sipMessage), serializeCV(domain));
    expect(result.ok && result.reading.domainFields).toBeNull();
    expect(result.ok && result.reading.messageHash).toBeNull();
  });

  test('refuses a tuple whose keys are not in canonical order', () => {
    const canonical = serializeCV(tupleCV({ a: uintCV(1), b: uintCV(2) }));
    const fieldA = canonical.slice(10, 10 + 4 + 34);
    const fieldB = canonical.slice(10 + 4 + 34);
    const reordered = `${canonical.slice(0, 10)}${fieldB}${fieldA}`;
    expect(reordered.length).toEqual(canonical.length);
    expect(readStacksStructuredMessage(reordered, serializeCV(sipDomain))).toEqual({
      ok: false,
      reason: 'undecodable-message',
    });
  });

  test('refuses a value nested deeper than the display limit', () => {
    const deep = Array.from({ length: 40 }).reduce<ClarityValue>(value => someCV(value), uintCV(1));
    expect(readStacksStructuredMessage(serializeCV(deep), serializeCV(sipDomain))).toEqual({
      ok: false,
      reason: 'invalid-clarity-value',
    });
  });

  test('refuses a value so deeply nested that it cannot be decoded', () => {
    const nested = `${'0a'.repeat(maxStacksMessageBytes - 17)}${serializeCV(uintCV(1))}`;
    expect(readStacksStructuredMessage(nested, serializeCV(sipDomain)).ok).toEqual(false);
  });

  test('never throws on broken bytes and only hashes canonical values', () => {
    const validHex = serializeCV(tupleCV({ amount: uintCV(5), memo: stringAsciiCV('hi') }));
    const validBytes = hexToBytes(validHex);
    fc.assert(
      fc.property(
        fc.oneof(
          fc.anything(),
          fc.uint8Array({ maxLength: 60 }).map(bytes => bytesToHex(bytes)),
          fc
            .record({
              at: fc.nat({ max: validBytes.length - 1 }),
              byte: fc.nat({ max: 255 }),
            })
            .map(({ at, byte }) => bytesToHex(withByte(validBytes, at, byte)))
        ),
        input => {
          const asMessage = readStacksStructuredMessage(input, serializeCV(sipDomain));
          const asDomain = readStacksStructuredMessage(validHex, input);
          if (asMessage.ok) expect(asMessage.reading.messageHex).toEqual(input);
          if (asDomain.ok) expect(asDomain.reading.domainHex).toEqual(input);
          expect(asDomain.ok && asDomain.reading.domainFields !== null).toEqual(
            asDomain.ok && asDomain.reading.messageHash !== null
          );
        }
      ),
      { numRuns: 1000 }
    );
  });
});
