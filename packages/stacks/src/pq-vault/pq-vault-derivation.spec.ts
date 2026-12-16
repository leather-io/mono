import { bytesToHex } from '@noble/hashes/utils';
import { hashMessage } from '@stacks/encryption';

import { deriveRootKeychainFromMnemonicSync } from '@leather.io/crypto';

import {
  derivePqVaultKeyMaterial,
  derivePqVaultPublicKey,
  makePqVaultDerivationPath,
  pqVaultSeedMessage,
  signPqVaultSeedMessage,
} from './pq-vault-derivation';

const mnemonic =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const chainId = 2147483648;
const vault = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.pqstx';
const owner = 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5';
const r = '406fbe8c7cf738e2052033ce9e066aaa3808d4a56bf327dfe6a47cbfe1bb71be';
const s = '15f792999928b1743bda8678a4bb7cee8aa09e67fbdd3b46097654b50159f2eb';

function deriveSeedSignature() {
  const rootKeychain = deriveRootKeychainFromMnemonicSync(mnemonic);
  const { privateKey } = rootKeychain.derive(makePqVaultDerivationPath(0, 0));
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
