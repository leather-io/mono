import { bytesToHex, hexToBytes } from '@noble/hashes/utils';

import { deriveRootKeychainFromMnemonicSync, verifyLmsSignature } from '@leather.io/crypto';

import { makePqVaultDerivationPath, signPqVaultSeedMessage } from './pq-vault-derivation';
import { createPqVaultRotationMessage, createPqVaultWithdrawalMessage } from './pq-vault-messages';
import { signPqVaultRotation, signPqVaultWithdrawal } from './pq-vault-signing';

const mnemonic =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const chainId = 2147483648;
const vault = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.pqstx';
const owner = 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5';
const keyIndex = 0;
const amount = 2500000;
const recipient = 'ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG';
const registeredKey = hexToBytes(
  '0000000a00000007a98f69ec2fbc31137ae29e7ea57d4bb63cd85f780f37b1eec982555e01c26df11ec80abb9d278c32'
);
const nextKey = hexToBytes(
  '0000000a00000007c67fbe0afa0526de793f98e31fc91a566beae863ecfa2214616ef6d91628294c3c7f2502a1dc23f0'
);

function deriveSeedSignature(index: number) {
  const rootKeychain = deriveRootKeychainFromMnemonicSync(mnemonic);
  const { privateKey } = rootKeychain.derive(makePqVaultDerivationPath(0, index));
  if (!privateKey) throw new Error('Expected a private key');
  return signPqVaultSeedMessage(bytesToHex(privateKey));
}

const seedSignature = deriveSeedSignature(keyIndex);
const nextSeedSignature = deriveSeedSignature(keyIndex + 1);

describe(signPqVaultWithdrawal.name, () => {
  test('signs a withdrawal at leaf 25 without a next key', () => {
    const { signature, nextKey: returnedNextKey } = signPqVaultWithdrawal({
      seedSignature,
      registeredKey,
      chainId,
      vault,
      owner,
      keyIndex,
      leaf: 25,
      amount,
      recipient,
    });
    const message = createPqVaultWithdrawalMessage({
      vault,
      chainId,
      owner,
      keyIndex,
      amount,
      recipient,
    });
    expect(returnedNextKey).toBeUndefined();
    expect(verifyLmsSignature({ publicKey: registeredKey, message, signature })).toEqual({
      leaf: 25,
      leafCount: 32,
    });
  });

  test.each([26, 30])('throws on a withdrawal at leaf %s without a next key', leaf => {
    expect(() =>
      signPqVaultWithdrawal({
        seedSignature,
        registeredKey,
        chainId,
        vault,
        owner,
        keyIndex,
        leaf,
        amount,
        recipient,
      })
    ).toThrow('A withdrawal at vault leaf 26 or later must name the next key');
  });

  test.each([26, 30])('signs a withdrawal at leaf %s that names the next key', leaf => {
    const { signature, nextKey: returnedNextKey } = signPqVaultWithdrawal({
      seedSignature,
      nextSeedSignature,
      registeredKey,
      chainId,
      vault,
      owner,
      keyIndex,
      leaf,
      amount,
      recipient,
    });
    const message = createPqVaultWithdrawalMessage({
      vault,
      chainId,
      owner,
      keyIndex,
      amount,
      recipient,
      nextKey,
    });
    expect(returnedNextKey).toEqual(nextKey);
    expect(verifyLmsSignature({ publicKey: registeredKey, message, signature })).toEqual({
      leaf,
      leafCount: 32,
    });
  });

  test('throws on a withdrawal at leaf 31 without a next key', () => {
    expect(() =>
      signPqVaultWithdrawal({
        seedSignature,
        registeredKey,
        chainId,
        vault,
        owner,
        keyIndex,
        leaf: 31,
        amount,
        recipient,
      })
    ).toThrow('Vault leaf 31 is reserved for a key rotation');
  });

  test('throws on a withdrawal at leaf 31 that names the next key', () => {
    expect(() =>
      signPqVaultWithdrawal({
        seedSignature,
        nextSeedSignature,
        registeredKey,
        chainId,
        vault,
        owner,
        keyIndex,
        leaf: 31,
        amount,
        recipient,
      })
    ).toThrow('Vault leaf 31 is reserved for a key rotation');
  });

  test('derives the next key from the seed signature for the next key index', () => {
    const { signature, nextKey: returnedNextKey } = signPqVaultWithdrawal({
      seedSignature,
      nextSeedSignature,
      registeredKey,
      chainId,
      vault,
      owner,
      keyIndex,
      leaf: 1,
      amount,
      recipient,
    });
    const message = createPqVaultWithdrawalMessage({
      vault,
      chainId,
      owner,
      keyIndex,
      amount,
      recipient,
      nextKey,
    });
    expect(returnedNextKey).toEqual(nextKey);
    expect(verifyLmsSignature({ publicKey: registeredKey, message, signature })).toEqual({
      leaf: 1,
      leafCount: 32,
    });
  });
});

describe(signPqVaultRotation.name, () => {
  test('signs a rotation at leaf 31', () => {
    const { signature, nextKey: returnedNextKey } = signPqVaultRotation({
      seedSignature,
      nextSeedSignature,
      registeredKey,
      chainId,
      vault,
      owner,
      keyIndex,
      leaf: 31,
    });
    const message = createPqVaultRotationMessage({ vault, chainId, owner, keyIndex, nextKey });
    expect(returnedNextKey).toEqual(nextKey);
    expect(verifyLmsSignature({ publicKey: registeredKey, message, signature })).toEqual({
      leaf: 31,
      leafCount: 32,
    });
  });

  test('signs the same rotation at leaf 31 to the same bytes', () => {
    const rotationArgs = {
      seedSignature,
      nextSeedSignature,
      registeredKey,
      chainId,
      vault,
      owner,
      keyIndex,
      leaf: 31,
    };
    const first = signPqVaultRotation(rotationArgs);
    const second = signPqVaultRotation(rotationArgs);
    expect(second.signature).toEqual(first.signature);
  });

  test('throws when the registered key belongs to another owner', () => {
    expect(() =>
      signPqVaultRotation({
        seedSignature,
        nextSeedSignature,
        registeredKey,
        chainId,
        vault,
        owner: recipient,
        keyIndex,
        leaf: 31,
      })
    ).toThrow('Derived vault key does not match the registered key');
  });
});
