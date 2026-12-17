import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import { hashMessage } from '@stacks/encryption';
import { c32address } from 'c32check';
import fc from 'fast-check';

import { deriveRootKeychainFromMnemonicSync } from '@leather.io/crypto';

import {
  derivePqVaultKeyMaterial,
  derivePqVaultPublicKey,
  makePqVaultDerivationPath,
  pqVaultSeedMessage,
  preparePqVaultSigning,
  signPqVaultSeedMessage,
} from './pq-vault-derivation';

const mnemonic =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const chainId = 2147483648;
const vault = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.pqstx';
const owner = 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5';
const r = '406fbe8c7cf738e2052033ce9e066aaa3808d4a56bf327dfe6a47cbfe1bb71be';
const s = '15f792999928b1743bda8678a4bb7cee8aa09e67fbdd3b46097654b50159f2eb';

function deriveSeedSignature(keyIndex = 0) {
  const rootKeychain = deriveRootKeychainFromMnemonicSync(mnemonic);
  const { privateKey } = rootKeychain.derive(makePqVaultDerivationPath(0, keyIndex));
  if (!privateKey) throw new Error('Expected a private key');
  return signPqVaultSeedMessage(bytesToHex(privateKey));
}

describe(makePqVaultDerivationPath.name, () => {
  test('hardens every level', () => {
    expect(makePqVaultDerivationPath(2, 7)).toEqual(`m/5757'/20561'/0'/2'/7'`);
  });
});

describe(signPqVaultSeedMessage.name, () => {
  test('signs the pqSTX digest', () => {
    expect(bytesToHex(hashMessage(pqVaultSeedMessage))).toEqual(
      '946f3253d6d334b12cf3d3353e7f6e8c288b1bc53e592b8d9643f13d41d696a7'
    );
  });

  test('returns r || s without the recovery byte', () => {
    expect(bytesToHex(deriveSeedSignature())).toEqual(r + s);
  });
});

describe(derivePqVaultKeyMaterial.name, () => {
  test('derives SEED and I of the test vector', () => {
    const { seed, identifier } = derivePqVaultKeyMaterial({
      seedSignature: deriveSeedSignature(),
      chainId,
      vault,
      owner,
    });
    expect(bytesToHex(seed)).toEqual('2eb1b324b40a1fd7b98a685a2a61a67ff920628292a8006e');
    expect(bytesToHex(identifier)).toEqual('a98f69ec2fbc31137ae29e7ea57d4bb6');
  });

  test('throws on a signature with the recovery byte', () => {
    expect(() =>
      derivePqVaultKeyMaterial({
        seedSignature: new Uint8Array(65),
        chainId,
        vault,
        owner,
      })
    ).toThrow('Vault seed signature must be 64 bytes');
  });
});

describe(derivePqVaultPublicKey.name, () => {
  test('derives the height-5 public key of the test vector', () => {
    const publicKey = derivePqVaultPublicKey({
      seedSignature: deriveSeedSignature(),
      chainId,
      vault,
      owner,
    });
    expect(bytesToHex(publicKey)).toEqual(
      '0000000a00000007a98f69ec2fbc31137ae29e7ea57d4bb63cd85f780f37b1eec982555e01c26df11ec80abb9d278c32'
    );
  });
});

describe(preparePqVaultSigning.name, () => {
  const registeredKey = hexToBytes(
    '0000000a00000007a98f69ec2fbc31137ae29e7ea57d4bb63cd85f780f37b1eec982555e01c26df11ec80abb9d278c32'
  );
  const nextKey =
    '0000000a00000007c67fbe0afa0526de793f98e31fc91a566beae863ecfa2214616ef6d91628294c3c7f2502a1dc23f0';

  test('returns the tree for the registered key', () => {
    const { keyMaterial, publicKey, nextPublicKey } = preparePqVaultSigning({
      seedSignature: deriveSeedSignature(0),
      chainId,
      vault,
      owner,
      registeredKey,
    });
    expect(bytesToHex(keyMaterial.seed)).toEqual(
      '2eb1b324b40a1fd7b98a685a2a61a67ff920628292a8006e'
    );
    expect(publicKey).toEqual(registeredKey);
    expect(nextPublicKey).toBeUndefined();
  });

  test('derives the next key from key index 1', () => {
    const { nextPublicKey } = preparePqVaultSigning({
      seedSignature: deriveSeedSignature(0),
      nextSeedSignature: deriveSeedSignature(1),
      chainId,
      vault,
      owner,
      registeredKey,
    });
    expect(nextPublicKey && bytesToHex(nextPublicKey)).toEqual(nextKey);
  });

  test('throws when the registered key belongs to another owner', () => {
    expect(() =>
      preparePqVaultSigning({
        seedSignature: deriveSeedSignature(0),
        chainId,
        vault,
        owner: 'ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG',
        registeredKey,
      })
    ).toThrow('Derived vault key does not match the registered key');
  });

  test('throws when the next key repeats the registered key', () => {
    expect(() =>
      preparePqVaultSigning({
        seedSignature: deriveSeedSignature(0),
        nextSeedSignature: deriveSeedSignature(0),
        chainId,
        vault,
        owner,
        registeredKey,
      })
    ).toThrow('Next vault key must differ from the registered key');
  });
});

describe('pq-vault derivation properties', () => {
  const derivationRuns = 100;
  const testnetVersions = [26, 21];

  function standardPrincipalArbitrary(versions: number[]) {
    return fc
      .tuple(fc.constantFrom(...versions), fc.uint8Array({ minLength: 20, maxLength: 20 }))
      .map(([version, hash]) => c32address(version, bytesToHex(hash)));
  }

  function contractPrincipalArbitrary(versions: number[]) {
    return fc
      .tuple(standardPrincipalArbitrary(versions), fc.stringMatching(/^[a-z][a-z0-9-]{0,20}$/))
      .map(([address, name]) => `${address}.${name}`);
  }

  const uintArbitrary = fc.bigInt({ min: 0n, max: 2n ** 128n - 1n });

  const derivationFields: (keyof Parameters<typeof derivePqVaultKeyMaterial>[0])[] = [
    'seedSignature',
    'chainId',
    'vault',
    'owner',
  ];

  const derivationArgsArbitrary = fc.record({
    seedSignature: fc.uint8Array({ minLength: 64, maxLength: 64 }),
    chainId: uintArbitrary,
    vault: contractPrincipalArbitrary(testnetVersions),
    owner: standardPrincipalArbitrary(testnetVersions),
  });

  test('changing chain, vault, owner or seed signature changes SEED and I', () => {
    fc.assert(
      fc.property(
        derivationArgsArbitrary,
        derivationArgsArbitrary,
        fc.constantFrom(...derivationFields),
        (args, otherArgs, field) => {
          const changedArgs = { ...args, [field]: otherArgs[field] };
          fc.pre(String(changedArgs[field]) !== String(args[field]));
          const keyMaterial = derivePqVaultKeyMaterial(args);
          const changedKeyMaterial = derivePqVaultKeyMaterial(changedArgs);
          expect(bytesToHex(changedKeyMaterial.seed)).not.toEqual(bytesToHex(keyMaterial.seed));
          expect(bytesToHex(changedKeyMaterial.identifier)).not.toEqual(
            bytesToHex(keyMaterial.identifier)
          );
        }
      ),
      { numRuns: derivationRuns }
    );
  });
});
