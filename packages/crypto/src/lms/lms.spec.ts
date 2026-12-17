import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils';
import fc from 'fast-check';

import {
  createLmsPublicKey,
  createLmsSigner,
  isLmsPublicKey,
  signLmOtsMessage,
  signLmsMessage,
  verifyLmsSignature,
} from './lms';

const rfcSeed = hexToBytes('202122232425262728292a2b2c2d2e2f3031323334353637');
const rfcIdentifier = hexToBytes('404142434445464748494a4b4c4d4e4f');
const rfcLeaf = 100;
const rfcMessage = utf8ToBytes('Test message for SHA256/192 w=4');
const rfcPublicKey = hexToBytes(
  '0000000d00000007404142434445464748494a4b4c4d4e4f9c08a50d170406869892802ee4142fcdeac990f110c2460c'
);
const rfcSignature = hexToBytes(
  '0000006400000007853fa6e1a65fef076acd2485505b93be9aeb2641e3d3805c1887f26f4bcdb6ac0337b76fa5d6603834287e010b20516f7c336df2134c0a981f1ec2bb7baee516e91e67d3bd16c8d945a7f2be4fd84a604ae3743efc609ee0e69572e9c6d4a68250e877b75d3cae63e9d5c15a32bb3cd17045f6b3e195284fdd1ee3cfbe18f1cbd06ef3e7af34b1844d42dac453115a4507ed525cec120d054b403c61a7e5034fac4be6ef5412d194d4b6bbc0ae6cd3fe9993d583ee06f4030bc832efec24d1f713f5088731b91a98491fa3adf1b322bce26df24c8415e3a46bdfe07a6fd48e6d951515758cd6434991098bf6949249fca338ec235871dd564998d07d9b1b1b8d644e657fee8039da8fe195d129faddb12d543b86b0ab8cf6f26c121783f3b828d03f793b42909272f688e4ef6d46e82bdd1a02b1ff86c3b79920b2e6f19faf75c623242f1f2c549f84fb2f4c3ffead3120d97baea507467bb2da79f132bbe15b596fdfcb70983107ebca2597de9d55bd83bcae5c28a85259dadb354859986e60c8afa0b10bd08a8f9ed9b1ede3377075fe0ae36349f7d2ed7bfc9ece0d4cd6972059329419feaf3b9a1045b6cfa4ae89b1cea8950aea4af870d1a3a3909ebc5a3013d6deb927abc0f95093e83cb36a9c1d6f13add19268ac7a0371f8335b0952a57fdb0141d55d937dd6ebb08fee8a5cf426ac97d54ee7aa17e6c57be5e62a52a6b1b986730d3a3aad8a7d327ddf883e6bc7b636eb2a5c4f2a635ae5bada5418d43dfedb69c0a0209334fac89d420d6ad5a2e1df95d26a1bfeb99a5e8455061bfdf2d6e8394caf8a4be699b8afa38e524d4053330af478f85bf33d3ca3a35bc96987282bd513a8f6a52db9ba36aa90882b3bf573fa275449d8d49eb30bed2bb17a0ecc7d8a20807f2ea3dd37acd46c713cc2ac9d01a20a30d6832eef86a1e26d1cad7761bf4130a6565572766026509deeddaf46b605452b218a4e137a7ce063b546a35c52510f0ea2cac879192ec443e43b37c5ffa23da7a7fc254324a3de705c771794f10ea356e5a747e5146fd804a47719803c185b380e34b8dcc8269c2b073d86b2307cf90c6c3ef9271f2d53df2579f0c4cfb632db37a9025965f70b4616673228e98644be6576417b7a97f104350259e7f697408cdf8cf81a3e7741626ccdb87ad8531264cb5ceb7c8c097cec505091a3ee3a826c54f78169abc2e7d0a318dac10250ba940e51e79a3f572fb32bf442be6fd81267946e6387f9a8c705d945c653f2684655e3fa6b9ee311d8a091bef9898292fa272fb8761f066c23d87aa10d67871cc5419c843b796855c51ad1272e9264acd2035a82b12c2ddbc85adfcd7c22366a36495349391dbf0001064b8f6b28365445d733e48f1b058a6cb3e71bbb8df3e90406299894f4ca682943ceeba410b33b07716ffc18d6eab75f2d6372f1133605fa3c3ed66f2d8f7c5abe59e87d4500965e347523d73cb356c144827aaa22b1c72a15293c7400e02aaefcf36f68a8246900e6e6228e7ad19d1450c23434f1e45043dc2b6db57f20d8f5b344d4162aa651333287cd8bf8fac41c78d61fe2929209bfe2dc5a2f80205c043b22e540a29f0ea0a5ff529e55bf1dfe4296fc4bb4ac2e875322ab115db479fe979d64f78409af4ec3ad3b758fff83af1b9c48e90ca39366f426c2fb921df55c72786a9217723945a1ac1a66af7def4f8b367001732cce0e5bac91ac9d603807f8bab105b46d315d4cb88feb1c8686884b0000000d13d1a8ef00c5811c15c4d774fdcf75155315aff53ebdff8fb6a54f12c165963dd5690cc9842b0e2190afc5443497584c832155599d00aced84bb3b59170396f7db4fa84aa8577f76cf9367d6e99d3d5be3555d7156b004f2002f505681b1ad229b9b46a666672aa8ee662c3a0456a9adda7a44fbaca46789577dcd36dc5cdff34b864d0a32492a0acbcaa6c011748f205b91ab2ab84f2333fb3e3b9acaecdac38b58aa5f32e718e225631ed6674cccb8c119acbd4992ab3130a6e912deec59835ab52fbc549430f8b403e4a2a51cc7f46fc143d365763aa1708fd25bcd657a790e54718d970906242a3b8a97dff18e91a44c4ba818a8dd2d242251265b023b826077eb740f6682e6c4ada2b85a67988d406132c2ad899099e44cfe610c3a5af70b406224411a59597e5dda0f31cd16c914b67e96141661f0074f43eb02273481bc324ded26c64f2388559d8c8bd0ef8b34ca4afebfac2a689b4246c264241488dcf922350dc44f7bc09d57dc1126291b2318810e0f44801c071e572fd032c780f44c9503a4c03c37417dc96422ba0849c37956f9fd5d33ea4fcab84276effec652ca77d7d47ac93c633d99e0a236f03d5587d1990ffaef737fced1f5cdd8f373844e9f316aad41a0b12302639f83a2d74c9fe30d305a942bc0c30352a5e44dfb'
);

const heightFiveSeed = hexToBytes('2eb1b324b40a1fd7b98a685a2a61a67ff920628292a8006e');
const heightFiveIdentifier = hexToBytes('a98f69ec2fbc31137ae29e7ea57d4bb6');
const heightFivePublicKey = hexToBytes(
  '0000000a00000007a98f69ec2fbc31137ae29e7ea57d4bb63cd85f780f37b1eec982555e01c26df11ec80abb9d278c32'
);
const heightFive = 5;
const message = utf8ToBytes('LMS message');

describe(signLmOtsMessage.name, () => {
  const otsSignature = signLmOtsMessage({
    seed: rfcSeed,
    identifier: rfcIdentifier,
    leaf: rfcLeaf,
    message: rfcMessage,
  });

  test('reproduces the LM-OTS signature of RFC 9858 appendix A.4', () => {
    expect(otsSignature).toHaveLength(1252);
    expect(bytesToHex(otsSignature.slice(4, 28))).toEqual(
      '853fa6e1a65fef076acd2485505b93be9aeb2641e3d3805c'
    );
    expect(bytesToHex(otsSignature.slice(28, 52))).toEqual(
      '1887f26f4bcdb6ac0337b76fa5d6603834287e010b20516f'
    );
    expect(bytesToHex(otsSignature.slice(1228))).toEqual(
      'ac91ac9d603807f8bab105b46d315d4cb88feb1c8686884b'
    );
    expect(bytesToHex(sha256(otsSignature))).toEqual(
      '76296e7e4e784b4f90181de4f0d8ba406e718c0457cdb636c23407b495341988'
    );
    expect(otsSignature).toEqual(rfcSignature.slice(4, 1256));
  });

  test.each([-1, 2 ** 32, 1.5])('throws on leaf %s instead of wrapping it', leaf => {
    expect(() =>
      signLmOtsMessage({ seed: rfcSeed, identifier: rfcIdentifier, leaf, message: rfcMessage })
    ).toThrow('LMS leaf must be an integer from 0 to 4294967295');
  });
});

describe(isLmsPublicKey.name, () => {
  test('accepts a key of the given height', () => {
    expect(isLmsPublicKey(heightFivePublicKey, heightFive)).toBe(true);
    expect(isLmsPublicKey(rfcPublicKey, 20)).toBe(true);
  });

  test('rejects a key of another height', () => {
    expect(isLmsPublicKey(rfcPublicKey, heightFive)).toBe(false);
    expect(isLmsPublicKey(heightFivePublicKey, 20)).toBe(false);
  });

  test('rejects a wrong length, LMS type or LM-OTS type', () => {
    const wrongLmsType = heightFivePublicKey.slice();
    wrongLmsType[3] = 0x05;
    const wrongOtsType = heightFivePublicKey.slice();
    wrongOtsType[7] = 0x08;
    expect(isLmsPublicKey(heightFivePublicKey.slice(1), heightFive)).toBe(false);
    expect(isLmsPublicKey(wrongLmsType, heightFive)).toBe(false);
    expect(isLmsPublicKey(wrongOtsType, heightFive)).toBe(false);
  });
});

describe(createLmsPublicKey.name, () => {
  test('builds the 48-byte height-5 public key', () => {
    const publicKey = createLmsPublicKey({
      seed: heightFiveSeed,
      identifier: heightFiveIdentifier,
      height: heightFive,
    });
    expect(publicKey).toEqual(heightFivePublicKey);
  });

  test('throws on a seed of the wrong length', () => {
    expect(() =>
      createLmsPublicKey({
        seed: heightFiveSeed.slice(1),
        identifier: heightFiveIdentifier,
        height: heightFive,
      })
    ).toThrow('LMS seed must be 24 bytes');
  });

  test('throws on an unsupported height', () => {
    expect(() =>
      createLmsPublicKey({ seed: heightFiveSeed, identifier: heightFiveIdentifier, height: 6 })
    ).toThrow('LMS tree height must be one of 5, 10 to build or sign');
  });

  test.each([15, 20, 25])('refuses to build a height-%s tree', height => {
    expect(() =>
      createLmsPublicKey({ seed: heightFiveSeed, identifier: heightFiveIdentifier, height })
    ).toThrow('LMS tree height must be one of 5, 10 to build or sign');
  });
});

describe(createLmsSigner.name, () => {
  test('signs from one tree with the same key and bytes as signLmsMessage', () => {
    const signer = createLmsSigner({
      seed: heightFiveSeed,
      identifier: heightFiveIdentifier,
      height: heightFive,
    });
    expect(signer.publicKey).toEqual(heightFivePublicKey);
    const signerMessage = utf8ToBytes('signer message');
    expect(signer.sign({ leaf: 3, message: signerMessage })).toEqual(
      signLmsMessage({
        seed: heightFiveSeed,
        identifier: heightFiveIdentifier,
        height: heightFive,
        leaf: 3,
        message: signerMessage,
        publicKey: heightFivePublicKey,
      })
    );
  });

  test('throws on a leaf outside the tree', () => {
    const signer = createLmsSigner({
      seed: heightFiveSeed,
      identifier: heightFiveIdentifier,
      height: heightFive,
    });
    expect(() => signer.sign({ leaf: 32, message: new Uint8Array() })).toThrow(
      'LMS leaf must be an integer from 0 to 31'
    );
  });
});

describe(signLmsMessage.name, () => {
  test('makes a 1,380-byte signature that verifies against the key', () => {
    const signature = signLmsMessage({
      seed: heightFiveSeed,
      identifier: heightFiveIdentifier,
      height: heightFive,
      leaf: 7,
      message,
      publicKey: heightFivePublicKey,
    });
    expect(signature).toHaveLength(1380);
    expect(verifyLmsSignature({ publicKey: heightFivePublicKey, message, signature })).toEqual({
      leaf: 7,
      leafCount: 32,
    });
  });

  test.each([-1, 32, 1.5])('throws on leaf %s', leaf => {
    expect(() =>
      signLmsMessage({
        seed: heightFiveSeed,
        identifier: heightFiveIdentifier,
        height: heightFive,
        leaf,
        message,
        publicKey: heightFivePublicKey,
      })
    ).toThrow('LMS leaf must be an integer from 0 to 31');
  });

  test('throws when the key material does not build the vault key', () => {
    expect(() =>
      signLmsMessage({
        seed: heightFiveSeed,
        identifier: heightFiveIdentifier,
        height: heightFive,
        leaf: 0,
        message,
        publicKey: rfcPublicKey,
      })
    ).toThrow('LMS key material does not match the public key');
  });
});

describe(verifyLmsSignature.name, () => {
  test('accepts the RFC 9858 appendix A.4 signature as leaf 100 of 1,048,576', () => {
    expect(
      verifyLmsSignature({ publicKey: rfcPublicKey, message: rfcMessage, signature: rfcSignature })
    ).toEqual({ leaf: 100, leafCount: 1048576 });
  });

  test('rejects a different message', () => {
    expect(
      verifyLmsSignature({ publicKey: rfcPublicKey, message, signature: rfcSignature })
    ).toBeNull();
  });

  test('rejects a tampered signature', () => {
    const tampered = rfcSignature.slice();
    tampered[100] ^= 1;
    expect(
      verifyLmsSignature({ publicKey: rfcPublicKey, message: rfcMessage, signature: tampered })
    ).toBeNull();
  });

  test('rejects a truncated signature', () => {
    expect(
      verifyLmsSignature({
        publicKey: rfcPublicKey,
        message: rfcMessage,
        signature: rfcSignature.slice(0, -1),
      })
    ).toBeNull();
  });

  test('rejects a signature for a different key', () => {
    expect(
      verifyLmsSignature({
        publicKey: heightFivePublicKey,
        message: rfcMessage,
        signature: rfcSignature,
      })
    ).toBeNull();
  });

  test('rejects an unsupported key type', () => {
    const unsupported = rfcPublicKey.slice();
    unsupported[3] = 0x05;
    expect(
      verifyLmsSignature({ publicKey: unsupported, message: rfcMessage, signature: rfcSignature })
    ).toBeNull();
  });
});

describe('LMS properties', () => {
  const signAndVerifyRuns = 10;
  const damageRuns = 200;

  test('a signature from any seed, leaf and message verifies, and signing is deterministic', () => {
    fc.assert(
      fc.property(
        fc.uint8Array({ minLength: 24, maxLength: 24 }),
        fc.uint8Array({ minLength: 16, maxLength: 16 }),
        fc.integer({ min: 0, max: 31 }),
        fc.uint8Array({ maxLength: 256 }),
        (seed, identifier, leaf, anyMessage) => {
          const publicKey = createLmsPublicKey({ seed, identifier, height: heightFive });
          const signArgs = {
            seed,
            identifier,
            height: heightFive,
            leaf,
            message: anyMessage,
            publicKey,
          };
          const signature = signLmsMessage(signArgs);
          expect(signLmsMessage(signArgs)).toEqual(signature);
          expect(verifyLmsSignature({ publicKey, message: anyMessage, signature })).toEqual({
            leaf,
            leafCount: 32,
          });
        }
      ),
      { numRuns: signAndVerifyRuns }
    );
  });

  describe('damage', () => {
    const signature = signLmsMessage({
      seed: heightFiveSeed,
      identifier: heightFiveIdentifier,
      height: heightFive,
      leaf: 3,
      message,
      publicKey: heightFivePublicKey,
    });

    function damage(bytes: Uint8Array) {
      return fc.oneof(
        fc.tuple(fc.nat({ max: bytes.length - 1 }), fc.nat({ max: 7 })).map(([index, bit]) => {
          const flipped = bytes.slice();
          flipped[index] ^= 1 << bit;
          return flipped;
        }),
        fc.nat({ max: bytes.length - 1 }).map(length => bytes.slice(0, length)),
        fc
          .uint8Array({ minLength: 1, maxLength: 64 })
          .map(extra => Uint8Array.from([...bytes, ...extra]))
      );
    }

    test('any flipped bit, cut or extension of the signature is rejected', () => {
      fc.assert(
        fc.property(damage(signature), damaged => {
          expect(
            verifyLmsSignature({ publicKey: heightFivePublicKey, message, signature: damaged })
          ).toBeNull();
        }),
        { numRuns: damageRuns }
      );
    });

    test('any flipped bit, cut or extension of the public key is rejected', () => {
      fc.assert(
        fc.property(damage(heightFivePublicKey), damaged => {
          expect(verifyLmsSignature({ publicKey: damaged, message, signature })).toBeNull();
        }),
        { numRuns: damageRuns }
      );
    });
  });
});
