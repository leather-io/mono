import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import { c32address } from 'c32check';
import fc from 'fast-check';

import { isLmsPublicKey, signLmsMessage, verifyLmsSignature } from '@leather.io/crypto';

import { createPqVaultRotationMessage, createPqVaultWithdrawalMessage } from './pq-vault-messages';

const vault = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.pqstx';
const chainId = 2147483648;
const owner = 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5';
const keyIndex = 0;
const amount = 2500000;
const recipient = 'ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG';
const nextKey = hexToBytes(
  '0000000a00000007c67fbe0afa0526de793f98e31fc91a566beae863ecfa2214616ef6d91628294c3c7f2502a1dc23f0'
);

const heightTwentyKey = hexToBytes(
  '0000000d00000007404142434445464748494a4b4c4d4e4f9c08a50d170406869892802ee4142fcdeac990f110c2460c'
);

const vaultSeed = hexToBytes('2eb1b324b40a1fd7b98a685a2a61a67ff920628292a8006e');
const vaultIdentifier = hexToBytes('a98f69ec2fbc31137ae29e7ea57d4bb6');
const vaultPublicKey = hexToBytes(
  '0000000a00000007a98f69ec2fbc31137ae29e7ea57d4bb63cd85f780f37b1eec982555e01c26df11ec80abb9d278c32'
);

const withdrawalMessage =
  '0c0000000906616d6f756e7401000000000000000000000000002625a00561737365740d0000000373747805636861696e0100000000000000000000000080000000096b65792d696e6465780100000000000000000000000000000000086e6578742d6b657909056f776e6572051a7321b74e2b6a7e949e6c4ad313035b166509501709726563697069656e74051a99e2ec69ac5b6e67b4e26edd0e2c1c1a6b9bbd2305746f6b656e09057661756c74061a6d78de7b0625dfbfc16c3a8a5735f6dc3dc3f2ce057071737478';
const withdrawalMessageWithNextKey =
  '0c0000000906616d6f756e7401000000000000000000000000002625a00561737365740d0000000373747805636861696e0100000000000000000000000080000000096b65792d696e6465780100000000000000000000000000000000086e6578742d6b65790a02000000300000000a00000007c67fbe0afa0526de793f98e31fc91a566beae863ecfa2214616ef6d91628294c3c7f2502a1dc23f0056f776e6572051a7321b74e2b6a7e949e6c4ad313035b166509501709726563697069656e74051a99e2ec69ac5b6e67b4e26edd0e2c1c1a6b9bbd2305746f6b656e09057661756c74061a6d78de7b0625dfbfc16c3a8a5735f6dc3dc3f2ce057071737478';
const rotationMessage =
  '0c0000000505636861696e0100000000000000000000000080000000096b65792d696e6465780100000000000000000000000000000000086e6578742d6b657902000000300000000a00000007c67fbe0afa0526de793f98e31fc91a566beae863ecfa2214616ef6d91628294c3c7f2502a1dc23f0056f776e6572051a7321b74e2b6a7e949e6c4ad313035b1665095017057661756c74061a6d78de7b0625dfbfc16c3a8a5735f6dc3dc3f2ce057071737478';
const leafZeroSignature =
  '0000000000000007e2683695de508ced3b4a6959ad290505814e560c900c892dbfba87763d7630236e1b5d59e7eb8d9d02ab739b39b1b5c0400b4c4bef6949e44a8a992d84427225ecef64dcffe82a2adc49c95789d62520c28c88e25a135da111dac4ff92429a64e9bb3814812e5cdf5f40f7af3f3df2e53af43d27ed29988a1a304c9dda51dc7794518116dfcb26c9d4193622513763e05a651948ae542baeaf43010e2cfaf919af1ee8fe0c2031ca2269201f0ff7fbf270f622c538b329fb9ff1c4c00bdbd9b01700547c5628d4931cadcfa4d4c51cdfe6d68fb0210fbdb090b32b879f53cecd283ab1e4c21acd2db2521183d256f92377e119f8ea93cf0de2762d403b1a8382dbbf240f55111aa053152e6eea39fb2bb9b39e33bc51757549f8fa65e6c1404a71fe6170e8baaa6e4bd4c6a61ac3f9733271822fb0eda594d062711868aa2e902ef5c3c1211d9c422d5aa108554a3c07acb83d565a50e013e2c937bdab8f85bf01a4304f819be4d8b033b729bdc65d277d4ac82bc24365f8a70a18bf4656509d615e152e6999408bf1304f27ced3dbcd03415db0f20e0c486a0402d1601cf982932e433eb0c5a3b576be9b5f92be49e0cceb174c04d90b01b38ec5e6de300ea1996952b6784dcac1bab0f9b995b98d8902a7639bb12c7a1a6886f447a37dccf7adbe749f651876506e4864068740055563e431db000b87c755fc55db0702accfb7e911e0e735199a2a07029ca012eadbe4496323e0803ceeea4639c5b2720f3835c10bbf9a63b4d7ecfc2f5884ee58e5c5b6911efc7e712cacbe3feb2fc51cd331636700091fa53b57e45ea1aac0619b4b693ed06ee047a35e474bab9cc798669c674ce15280233450cb3d29398636a4fd7a09780cec2a6fde4fff4ed98e47fe570c8e298d8ddd2faa489b327c997e9cdb787025b5e4d2f914c2a4d180838a84931a2e23aeced8fc8a5cddba768a492c36bcbeb14e8030b0512d6af822cc49efba80641de054f3c3f884c87fa6369d0694317d3b3680e451a167b948d287c89baa8d716323a7631950fdaa2de2bce546d4a9f5d77a659849df3f45a511db4537b6dfb28261338f29bd553b1cb4bd11afc7d9bd0e56e1074c49a499cec726ec0fe24ab3d96866330c81485b857a4d945c789731ac9edee5bbfa818164ac5b91ca11f61c9528330d6558eec1d7c8dc826151dc066de4158959aefb977988f24306736f8f6636ae7e8ee1f691c9d6b9e7872e268acc04a8499dfc996705140069c49fcc0b5b2b9dd0d043dc574445d966975f102c19dc80b86ed409f10839198e9101d9a9a3dfea50a81dcae6de2ed6e0edf8ae86827d7c37588a525dd5dd566f11e474c7a0afc328ecfd7be2333d0caae45f973144051e5c17fd6e8bdee1ee39e701241de23e2614f383deba1da8c3da9cbb33001d653ffbacca488b5e5156a69b6c775ed68c6f27c37d16754e5e4b6b227dba58b0b02b5d9aa0eb3f1e8e01fc7cc600227c29470b6b2a8b850b7209041e5b3854e423b1ed3bd4a3b5dac63b7addfdc518fd8d686e6c1287edda9a679cdff29a500f924d8d9b8248ece9edd69d4bd46bd6ac3a93b1886609452f08dfb046de8e815c781fed256ece77af86d2bad67cb0d9fc56b0725086b94aebf55c040629a878f264ccdf5718b94587be315770fcac432a4786b662af5c534351bdf86faa4d327cbc918c20d8f29d7366066be80c8f093017a6a06d3fde5a72b60b1d901bdc209b44afdb559bc72c083bb158500000000a16b44732fe810c9966aa06f40ea9cc57a4d59b7ba30faf2cb1717ad2537d649491b83ca3ce9750835a3628e78e581afe11d7e53beacfd9d7b53da057baca4e36dc09d8170162b476768b9669c56f9badafb1ff9c56c9e1091e5aca2867c875258dc35c7d3b482a721a63426faf0b79a585bf3ebe1b26f202';

describe(createPqVaultWithdrawalMessage.name, () => {
  test('serializes a withdrawal without a next key', () => {
    const message = createPqVaultWithdrawalMessage({
      vault,
      chainId,
      owner,
      keyIndex,
      amount,
      recipient,
    });
    expect(bytesToHex(message)).toEqual(withdrawalMessage);
  });

  test('serializes a withdrawal that names the next key', () => {
    const message = createPqVaultWithdrawalMessage({
      vault,
      chainId,
      owner,
      keyIndex,
      amount,
      recipient,
      nextKey,
    });
    expect(bytesToHex(message)).toEqual(withdrawalMessageWithNextKey);
  });

  test('throws on a next key of the wrong length', () => {
    expect(() =>
      createPqVaultWithdrawalMessage({
        vault,
        chainId,
        owner,
        keyIndex,
        amount,
        recipient,
        nextKey: nextKey.slice(1),
      })
    ).toThrow('Vault public key must be a 48-byte SHA-256/192 W4 LMS public key');
  });

  test('throws on a next key with the wrong LM-OTS type', () => {
    const wrongType = nextKey.slice();
    wrongType[7] = 0x08;
    expect(() =>
      createPqVaultWithdrawalMessage({
        vault,
        chainId,
        owner,
        keyIndex,
        amount,
        recipient,
        nextKey: wrongType,
      })
    ).toThrow('Vault public key must be a 48-byte SHA-256/192 W4 LMS public key');
  });

  test('throws on a next key of height 20', () => {
    expect(() =>
      createPqVaultWithdrawalMessage({
        vault,
        chainId,
        owner,
        keyIndex,
        amount,
        recipient,
        nextKey: heightTwentyKey,
      })
    ).toThrow('Vault public key must be a 48-byte SHA-256/192 W4 LMS public key of height 5');
  });

  test('throws on a mainnet recipient on testnet', () => {
    expect(() =>
      createPqVaultWithdrawalMessage({
        vault,
        chainId,
        owner,
        keyIndex,
        amount,
        recipient: 'SP2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CDFJ5R2',
      })
    ).toThrow('is not an address on chain 2147483648');
  });

  test('throws on a testnet recipient on mainnet', () => {
    expect(() =>
      createPqVaultWithdrawalMessage({
        vault,
        chainId: 1,
        owner,
        keyIndex,
        amount,
        recipient,
      })
    ).toThrow('is not an address on chain 1');
  });
});

describe(createPqVaultRotationMessage.name, () => {
  test('serializes a rotation to the next key', () => {
    const message = createPqVaultRotationMessage({ vault, chainId, owner, keyIndex, nextKey });
    expect(bytesToHex(message)).toEqual(rotationMessage);
  });

  test('throws on a next key of height 20', () => {
    expect(() =>
      createPqVaultRotationMessage({ vault, chainId, owner, keyIndex, nextKey: heightTwentyKey })
    ).toThrow('Vault public key must be a 48-byte SHA-256/192 W4 LMS public key of height 5');
  });
});

describe('signing a vault withdrawal', () => {
  const message = hexToBytes(withdrawalMessage);

  test('reproduces the leaf 0 signature', () => {
    const signature = signLmsMessage({
      seed: vaultSeed,
      identifier: vaultIdentifier,
      height: 5,
      leaf: 0,
      message,
      publicKey: vaultPublicKey,
    });
    expect(bytesToHex(signature)).toEqual(leafZeroSignature);
    expect(bytesToHex(sha256(signature))).toEqual(
      '3d9a0a446461af4e9bee3593687b8943da8884910bd8b48ebc14971c379d6bbd'
    );
    expect(verifyLmsSignature({ publicKey: vaultPublicKey, message, signature })).toEqual({
      leaf: 0,
      leafCount: 32,
    });
  });

  test('reproduces the leaf 31 signature', () => {
    const signature = signLmsMessage({
      seed: vaultSeed,
      identifier: vaultIdentifier,
      height: 5,
      leaf: 31,
      message,
      publicKey: vaultPublicKey,
    });
    expect(bytesToHex(sha256(signature))).toEqual(
      'd2644c13eeac5dada7eac62f1d3e8e0f3131a7d536c8a54372ab3fc9bd4de33c'
    );
    expect(verifyLmsSignature({ publicKey: vaultPublicKey, message, signature })).toEqual({
      leaf: 31,
      leafCount: 32,
    });
  });
});

describe('pq-vault message properties', () => {
  const messageRuns = 100;
  const testnetVersions = [26, 21];
  const mainnetVersions = [22, 20];
  const mainnetChainId = 1n;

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
  const testnetChainIdArbitrary = uintArbitrary.filter(id => id !== mainnetChainId);
  const heightFiveKeyArbitrary = fc
    .uint8Array({ minLength: 40, maxLength: 40 })
    .map(rest => Uint8Array.from([...hexToBytes('0000000a00000007'), ...rest]));

  const withdrawalFields: (keyof Parameters<typeof createPqVaultWithdrawalMessage>[0])[] = [
    'keyIndex',
    'vault',
    'chainId',
    'owner',
    'amount',
    'recipient',
    'nextKey',
  ];
  const rotationFields: (keyof Parameters<typeof createPqVaultRotationMessage>[0])[] = [
    'keyIndex',
    'vault',
    'chainId',
    'owner',
    'nextKey',
  ];

  const withdrawalArgsArbitrary = fc.record({
    vault: contractPrincipalArbitrary(testnetVersions),
    chainId: testnetChainIdArbitrary,
    owner: standardPrincipalArbitrary(testnetVersions),
    keyIndex: uintArbitrary,
    amount: uintArbitrary,
    recipient: standardPrincipalArbitrary(testnetVersions),
    nextKey: fc.option(heightFiveKeyArbitrary, { nil: undefined }),
  });

  const rotationArgsArbitrary = fc.record({
    vault: contractPrincipalArbitrary(testnetVersions),
    chainId: testnetChainIdArbitrary,
    owner: standardPrincipalArbitrary(testnetVersions),
    keyIndex: uintArbitrary,
    nextKey: heightFiveKeyArbitrary,
  });

  const notHeightFiveKeyArbitrary = fc
    .oneof(
      fc.uint8Array({ maxLength: 64 }),
      fc
        .tuple(
          fc.constantFrom('0000000b', '0000000c', '0000000d', '0000000e'),
          fc.uint8Array({ minLength: 40, maxLength: 40 })
        )
        .map(([lmsType, rest]) => Uint8Array.from([...hexToBytes(lmsType + '00000007'), ...rest]))
    )
    .filter(key => !isLmsPublicKey(key, 5));

  test('changing any withdrawal field changes the message bytes', () => {
    fc.assert(
      fc.property(
        withdrawalArgsArbitrary,
        withdrawalArgsArbitrary,
        fc.constantFrom(...withdrawalFields),
        (args, otherArgs, field) => {
          const changedArgs = { ...args, [field]: otherArgs[field] };
          fc.pre(String(changedArgs[field]) !== String(args[field]));
          expect(bytesToHex(createPqVaultWithdrawalMessage(changedArgs))).not.toEqual(
            bytesToHex(createPqVaultWithdrawalMessage(args))
          );
        }
      ),
      { numRuns: messageRuns }
    );
  });

  test('changing any rotation field changes the message bytes', () => {
    fc.assert(
      fc.property(
        rotationArgsArbitrary,
        rotationArgsArbitrary,
        fc.constantFrom(...rotationFields),
        (args, otherArgs, field) => {
          const changedArgs = { ...args, [field]: otherArgs[field] };
          fc.pre(String(changedArgs[field]) !== String(args[field]));
          expect(bytesToHex(createPqVaultRotationMessage(changedArgs))).not.toEqual(
            bytesToHex(createPqVaultRotationMessage(args))
          );
        }
      ),
      { numRuns: messageRuns }
    );
  });

  test('a rotation message never equals a withdrawal message', () => {
    fc.assert(
      fc.property(
        withdrawalArgsArbitrary,
        rotationArgsArbitrary,
        (withdrawalArgs, rotationArgs) => {
          expect(bytesToHex(createPqVaultRotationMessage(rotationArgs))).not.toEqual(
            bytesToHex(createPqVaultWithdrawalMessage(withdrawalArgs))
          );
        }
      ),
      { numRuns: messageRuns }
    );
  });

  test('any next key that is not a height-5 key throws', () => {
    fc.assert(
      fc.property(withdrawalArgsArbitrary, notHeightFiveKeyArbitrary, (args, wrongKey) => {
        expect(() => createPqVaultWithdrawalMessage({ ...args, nextKey: wrongKey })).toThrow(
          'Vault public key must be'
        );
        expect(() => createPqVaultRotationMessage({ ...args, nextKey: wrongKey })).toThrow(
          'Vault public key must be'
        );
      }),
      { numRuns: messageRuns }
    );
  });

  test('any recipient on the wrong network throws', () => {
    const wrongNetworkArbitrary = fc.oneof(
      fc.record({
        chainId: fc.constant(mainnetChainId),
        recipient: standardPrincipalArbitrary(testnetVersions),
      }),
      fc.record({
        chainId: testnetChainIdArbitrary,
        recipient: standardPrincipalArbitrary(mainnetVersions),
      })
    );
    fc.assert(
      fc.property(withdrawalArgsArbitrary, wrongNetworkArbitrary, (args, wrongNetwork) => {
        expect(() => createPqVaultWithdrawalMessage({ ...args, ...wrongNetwork })).toThrow(
          'is not an address on chain'
        );
      }),
      { numRuns: messageRuns }
    );
  });
});
