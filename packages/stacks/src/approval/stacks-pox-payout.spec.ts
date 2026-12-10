import { bytesToHex, hexToBytes } from '@stacks/common';
import {
  type ClarityValue,
  bufferCV,
  contractPrincipalCV,
  createContractCallPayload,
  intCV,
  listCV,
  noneCV,
  responseErrorCV,
  responseOkCV,
  serializeCV,
  someCV,
  stringAsciiCV,
  tupleCV,
  uintCV,
} from '@stacks/transactions';
import { describe, expect, test } from 'vitest';

import type { NetworkModes } from '@leather.io/models';

import { getStacksApprovalPayout, getStacksApprovalPoxAddresses } from './stacks-pox-payout';

const bootAddress = 'ST000000000000000000002AMW42H';
const otherAddress = 'ST2VCQJGH7PHP2DJK7Z0V48AGBHQAW3R3W2CK11A';
const signerManager = contractPrincipalCV(otherAddress, 'signer-manager');
const p2wpkhHash = '751e76e8199196d454941c45d1b3a323f1433bd6';
const p2wpkhMainnet = 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4';
const p2wpkhTestnet = 'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx';

const addressVectors: [string, string, NetworkModes, string][] = [
  [
    '00',
    '62e907b15cbf27d5425399ebf6f0fb50ebb88f18',
    'mainnet',
    '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
  ],
  [
    '00',
    '243f1394f44554f4ce3fd68649c19adc483ce924',
    'testnet',
    'mipcBbFg9gMiCh81Kj8tqqdgoZub1ZJRfn',
  ],
  [
    '01',
    'e9c3dd0c07aac76179ebc76a6c78d4d67c6c160a',
    'mainnet',
    '3P14159f73E4gFr7JterCCQh9QjiTjiZrG',
  ],
  [
    '01',
    '4e9f39ca4688ff102128ea4ccda34105324305b0',
    'testnet',
    '2MzQwSSnBHWHqSAqtTVQ6v47XtaisrJa1Vc',
  ],
  [
    '02',
    'e9c3dd0c07aac76179ebc76a6c78d4d67c6c160a',
    'mainnet',
    '3P14159f73E4gFr7JterCCQh9QjiTjiZrG',
  ],
  [
    '02',
    '4e9f39ca4688ff102128ea4ccda34105324305b0',
    'testnet',
    '2MzQwSSnBHWHqSAqtTVQ6v47XtaisrJa1Vc',
  ],
  [
    '03',
    'e9c3dd0c07aac76179ebc76a6c78d4d67c6c160a',
    'mainnet',
    '3P14159f73E4gFr7JterCCQh9QjiTjiZrG',
  ],
  [
    '03',
    '4e9f39ca4688ff102128ea4ccda34105324305b0',
    'testnet',
    '2MzQwSSnBHWHqSAqtTVQ6v47XtaisrJa1Vc',
  ],
  ['04', p2wpkhHash, 'mainnet', p2wpkhMainnet],
  ['04', p2wpkhHash, 'testnet', p2wpkhTestnet],
  [
    '05',
    '1863143c14c5166804bd19203356da136c985678cd4d27a1b8c6329604903262',
    'mainnet',
    'bc1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3qccfmv3',
  ],
  [
    '05',
    '1863143c14c5166804bd19203356da136c985678cd4d27a1b8c6329604903262',
    'testnet',
    'tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3q0sl5k7',
  ],
  [
    '06',
    '79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798',
    'mainnet',
    'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0',
  ],
  [
    '06',
    '000000c4a5cad46221b2a187905e5266362b99d5e91c6ce24d165dab93e86433',
    'testnet',
    'tb1pqqqqp399et2xygdj5xreqhjjvcmzhxw4aywxecjdzew6hylgvsesf3hn0c',
  ],
];

function poxAddress(version: string, hashbytes: string) {
  return tupleCV({
    version: bufferCV(hexToBytes(version)),
    hashbytes: bufferCV(hexToBytes(hashbytes)),
  });
}

function calldata(value: ClarityValue) {
  return someCV(bufferCV(hexToBytes(serializeCV(value))));
}

function rawCalldata(hex: string) {
  return someCV(bufferCV(hexToBytes(hex)));
}

const defaultSettings = tupleCV({
  'pox-addr': poxAddress('04', p2wpkhHash),
  'max-fee': uintCV(1000),
});

function stakeArgs(last: ClarityValue) {
  return [signerManager, uintCV(1000), uintCV(1), uintCV(100), last];
}

interface ReadArgs {
  functionName?: string;
  functionArgs?: ClarityValue[];
  contractAddress?: string;
  contractName?: string;
  mode?: NetworkModes;
}

function read({
  functionName = 'stake',
  functionArgs = stakeArgs(calldata(defaultSettings)),
  contractAddress = bootAddress,
  contractName = 'pox-5',
  mode = 'testnet',
}: ReadArgs = {}) {
  return getStacksApprovalPayout({
    payload: createContractCallPayload(contractAddress, contractName, functionName, functionArgs),
    contractAddress,
    poxContractAddress: bootAddress,
    poxContractName: 'pox-5',
    mode,
  });
}

function readSettings(settings: ClarityValue, rest: ReadArgs = {}) {
  return read({ functionArgs: stakeArgs(calldata(settings)), ...rest });
}

function tupleHex(fields: [string, ClarityValue][]) {
  const count = fields.length.toString(16).padStart(8, '0');
  const body = fields
    .map(
      ([key, value]) =>
        `${key.length.toString(16).padStart(2, '0')}${bytesToHex(new TextEncoder().encode(key))}${serializeCV(value)}`
    )
    .join('');
  return `0c${count}${body}`;
}

describe(getStacksApprovalPayout.name, () => {
  test.each([
    ['stake', stakeArgs(noneCV())],
    ['stake-update', [signerManager, signerManager, uintCV(1), uintCV(0), noneCV()]],
    ['register-for-bond', [uintCV(0), signerManager, uintCV(1), uintCV(2), noneCV()]],
    ['update-bond-registration', [signerManager, signerManager, noneCV()]],
  ])('reads none as clearing the payout address in %s', (functionName, functionArgs) => {
    expect(read({ functionName, functionArgs })).toEqual({ kind: 'none' });
  });

  test('reads a payout address alone', () => {
    expect(readSettings(tupleCV({ 'pox-addr': poxAddress('04', p2wpkhHash) }))).toEqual({
      kind: 'address',
      version: 4,
      hashbytes: p2wpkhHash,
      bitcoinAddress: p2wpkhTestnet,
      maxFee: null,
      minClaim: null,
    });
  });

  test('reads a payout address with a maximum fee', () => {
    expect(readSettings(defaultSettings)).toMatchObject({ maxFee: 1000n, minClaim: null });
  });

  test('reads a payout address with a maximum fee and a minimum claim', () => {
    expect(
      readSettings(
        tupleCV({
          'pox-addr': poxAddress('04', p2wpkhHash),
          'max-fee': uintCV(1000),
          'min-claim': uintCV(5000),
        })
      )
    ).toMatchObject({ maxFee: 1000n, minClaim: 5000n });
  });

  test.each(addressVectors)(
    'encodes version %s with hash %s on %s as %s',
    (version, hashbytes, mode, bitcoinAddress) => {
      expect(
        readSettings(tupleCV({ 'pox-addr': poxAddress(version, hashbytes) }), {
          mode,
        })
      ).toMatchObject({ kind: 'address', bitcoinAddress });
    }
  );

  test.each<[string, ClarityValue]>([
    [
      'an extra key',
      tupleCV({ 'pox-addr': poxAddress('04', p2wpkhHash), 'max-fee': uintCV(1), extra: uintCV(1) }),
    ],
    [
      'a minimum claim without a maximum fee',
      tupleCV({ 'pox-addr': poxAddress('04', p2wpkhHash), 'min-claim': uintCV(1) }),
    ],
    ['no pox-addr', tupleCV({ 'max-fee': uintCV(1) })],
    ['a pox-addr that is not a tuple', tupleCV({ 'pox-addr': bufferCV(hexToBytes(p2wpkhHash)) })],
    [
      'a pox-addr with an extra key',
      tupleCV({
        'pox-addr': tupleCV({
          version: bufferCV(hexToBytes('04')),
          hashbytes: bufferCV(hexToBytes(p2wpkhHash)),
          extra: uintCV(1),
        }),
      }),
    ],
    [
      'a uint version',
      tupleCV({
        'pox-addr': tupleCV({ version: uintCV(4), hashbytes: bufferCV(hexToBytes(p2wpkhHash)) }),
      }),
    ],
    [
      'string hashbytes',
      tupleCV({
        'pox-addr': tupleCV({ version: bufferCV(hexToBytes('04')), hashbytes: stringAsciiCV('x') }),
      }),
    ],
    [
      'a signed maximum fee',
      tupleCV({ 'pox-addr': poxAddress('04', p2wpkhHash), 'max-fee': intCV(1) }),
    ],
    [
      'a signed minimum claim',
      tupleCV({
        'pox-addr': poxAddress('04', p2wpkhHash),
        'max-fee': uintCV(1),
        'min-claim': intCV(1),
      }),
    ],
    ['version 7', tupleCV({ 'pox-addr': poxAddress('07', '11'.repeat(32)) })],
    ['version 255', tupleCV({ 'pox-addr': poxAddress('ff', '11'.repeat(32)) })],
    ['an empty version', tupleCV({ 'pox-addr': poxAddress('', p2wpkhHash) })],
    ['a two-byte version', tupleCV({ 'pox-addr': poxAddress('0004', p2wpkhHash) })],
    ['a 32-byte hash for version 4', tupleCV({ 'pox-addr': poxAddress('04', '11'.repeat(32)) })],
    ['a 20-byte hash for version 5', tupleCV({ 'pox-addr': poxAddress('05', p2wpkhHash) })],
    ['a 20-byte hash for version 6', tupleCV({ 'pox-addr': poxAddress('06', p2wpkhHash) })],
    ['a 19-byte hash for version 0', tupleCV({ 'pox-addr': poxAddress('00', '11'.repeat(19)) })],
    ['a value that is not a tuple', uintCV(1)],
    [
      'nesting deeper than the chain accepts',
      Array.from({ length: 40 }).reduce<ClarityValue>(value => listCV([value]), uintCV(1)),
    ],
  ])('cannot read settings with %s', (_label, settings) => {
    expect(readSettings(settings)).toEqual({ kind: 'unreadable' });
  });

  test('cannot read settings with trailing bytes', () => {
    expect(
      read({ functionArgs: stakeArgs(rawCalldata(`${serializeCV(defaultSettings)}00`)) })
    ).toEqual({
      kind: 'unreadable',
    });
  });

  test('cannot read settings whose keys are out of canonical order', () => {
    const hex = tupleHex([
      ['pox-addr', poxAddress('04', p2wpkhHash)],
      ['max-fee', uintCV(1000)],
    ]);
    expect(read({ functionArgs: stakeArgs(rawCalldata(hex)) })).toEqual({ kind: 'unreadable' });
  });

  test('reads settings written in canonical order by hand', () => {
    const hex = tupleHex([
      ['max-fee', uintCV(1000)],
      ['pox-addr', poxAddress('04', p2wpkhHash)],
    ]);
    expect(read({ functionArgs: stakeArgs(rawCalldata(hex)) })).toMatchObject({ kind: 'address' });
  });

  test('cannot read bytes that are not a Clarity value', () => {
    expect(read({ functionArgs: stakeArgs(rawCalldata('ff')) })).toEqual({ kind: 'unreadable' });
  });

  test('cannot read an empty buffer', () => {
    expect(read({ functionArgs: stakeArgs(rawCalldata('')) })).toEqual({ kind: 'unreadable' });
  });

  test('cannot read a buffer over 500 bytes', () => {
    const padded = tupleCV({
      'pox-addr': poxAddress('04', p2wpkhHash),
      'max-fee': uintCV(1),
    });
    const hex = `${serializeCV(padded)}${'00'.repeat(501)}`;
    expect(read({ functionArgs: stakeArgs(rawCalldata(hex)) })).toEqual({ kind: 'unreadable' });
  });

  test('cannot read a call missing its last argument', () => {
    expect(read({ functionArgs: [signerManager, uintCV(1000), uintCV(1), uintCV(100)] })).toEqual({
      kind: 'unreadable',
    });
  });

  test('cannot read a call with no arguments', () => {
    expect(read({ functionArgs: [] })).toEqual({ kind: 'unreadable' });
  });

  test.each<[string, ClarityValue]>([
    ['a bare buffer', bufferCV(hexToBytes(serializeCV(defaultSettings)))],
    ['an optional uint', someCV(uintCV(1))],
    ['a uint', uintCV(1)],
  ])('cannot read a last argument that is %s', (_label, last) => {
    expect(read({ functionArgs: stakeArgs(last) })).toEqual({ kind: 'unreadable' });
  });

  test('ignores a contract named pox-5 at another address', () => {
    expect(read({ contractAddress: otherAddress })).toBeNull();
  });

  test('ignores another contract at the boot address', () => {
    expect(read({ contractName: 'pox-4' })).toBeNull();
  });

  test.each(['unstake', 'claim-rewards', 'constructor', 'toString'])(
    'ignores the pox-5 function %s',
    functionName => {
      expect(read({ functionName, functionArgs: [signerManager] })).toBeNull();
    }
  );
});

describe(getStacksApprovalPoxAddresses.name, () => {
  function addressEntry(
    argumentIndex: number,
    version: number,
    hashbytes: string,
    bitcoinAddress: string
  ) {
    return { argumentIndex, kind: 'address', version, hashbytes, bitcoinAddress };
  }

  test.each(addressVectors)(
    'lists version %s with hash %s on %s as %s',
    (version, hashbytes, mode, bitcoinAddress) => {
      expect(
        getStacksApprovalPoxAddresses(
          [poxAddress(version, hashbytes), uintCV(1000), uintCV(5000)],
          mode
        )
      ).toEqual([addressEntry(0, parseInt(version, 16), hashbytes, bitcoinAddress)]);
    }
  );

  test.each<[string, NetworkModes, string]>([
    ['00'.repeat(32), 'mainnet', 'bc1p'],
    ['00'.repeat(32), 'testnet', 'tb1p'],
    ['ff'.repeat(32), 'mainnet', 'bc1p'],
    ['ff'.repeat(32), 'testnet', 'tb1p'],
  ])('encodes taproot hash %s on %s without a point check', (hashbytes, mode, prefix) => {
    const [entry] = getStacksApprovalPoxAddresses([poxAddress('06', hashbytes)], mode);
    const payout = readSettings(tupleCV({ 'pox-addr': poxAddress('06', hashbytes) }), { mode });
    expect(entry).toMatchObject({ kind: 'address', version: 6, hashbytes });
    expect(entry?.kind === 'address' && entry.bitcoinAddress.startsWith(prefix)).toBe(true);
    expect(payout).toMatchObject({
      kind: 'address',
      bitcoinAddress: entry?.kind === 'address' ? entry.bitcoinAddress : null,
    });
  });

  test.each<[string, ClarityValue]>([
    ['a list', listCV([poxAddress('04', p2wpkhHash)])],
    ['a tuple', tupleCV({ to: poxAddress('04', p2wpkhHash) })],
    ['an optional', someCV(poxAddress('04', p2wpkhHash))],
    ['an ok response', responseOkCV(poxAddress('04', p2wpkhHash))],
    ['an err response', responseErrorCV(poxAddress('04', p2wpkhHash))],
    [
      'several layers',
      listCV([someCV(tupleCV({ inner: responseOkCV(listCV([poxAddress('04', p2wpkhHash)])) }))]),
    ],
    [
      'a tuple holding only a version key',
      tupleCV({ version: bufferCV(hexToBytes('04')), inner: poxAddress('04', p2wpkhHash) }),
    ],
    [
      'a tuple holding only a hashbytes key',
      tupleCV({ hashbytes: bufferCV(hexToBytes('04')), inner: poxAddress('04', p2wpkhHash) }),
    ],
  ])('lists an address nested in %s', (_label, argument) => {
    expect(getStacksApprovalPoxAddresses([argument], 'testnet')).toEqual([
      addressEntry(0, 4, p2wpkhHash, p2wpkhTestnet),
    ]);
  });

  test('lists several addresses in argument order and then in value order', () => {
    const p2pkhHash = '62e907b15cbf27d5425399ebf6f0fb50ebb88f18';
    const p2trHash = '79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798';
    expect(
      getStacksApprovalPoxAddresses(
        [
          uintCV(1),
          listCV([poxAddress('04', p2wpkhHash), poxAddress('00', p2pkhHash)]),
          noneCV(),
          tupleCV({ a: poxAddress('06', p2trHash), b: poxAddress('04', p2wpkhHash) }),
        ],
        'mainnet'
      )
    ).toEqual([
      addressEntry(1, 4, p2wpkhHash, p2wpkhMainnet),
      addressEntry(1, 0, p2pkhHash, '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa'),
      addressEntry(
        3,
        6,
        p2trHash,
        'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0'
      ),
      addressEntry(3, 4, p2wpkhHash, p2wpkhMainnet),
    ]);
  });

  test.each<[string, ClarityValue]>([
    [
      'a decoy address in an extra field',
      tupleCV({
        version: bufferCV(hexToBytes('04')),
        hashbytes: bufferCV(hexToBytes(p2wpkhHash)),
        extra: poxAddress('04', '22'.repeat(20)),
      }),
    ],
    [
      'a scalar extra field',
      tupleCV({
        version: bufferCV(hexToBytes('04')),
        hashbytes: bufferCV(hexToBytes(p2wpkhHash)),
        extra: uintCV(1),
      }),
    ],
    [
      'a uint version',
      tupleCV({ version: uintCV(4), hashbytes: bufferCV(hexToBytes(p2wpkhHash)) }),
    ],
    [
      'string hashbytes',
      tupleCV({ version: bufferCV(hexToBytes('04')), hashbytes: stringAsciiCV(p2wpkhHash) }),
    ],
    ['version 7', poxAddress('07', '11'.repeat(32))],
    ['an empty version', poxAddress('', p2wpkhHash)],
    ['a two-byte version', poxAddress('0004', p2wpkhHash)],
    ['a 32-byte hash for version 4', poxAddress('04', '11'.repeat(32))],
    ['a 20-byte hash for version 6', poxAddress('06', p2wpkhHash)],
    ['an empty hash', poxAddress('00', '')],
  ])('lists one unreadable entry for a tuple with %s', (_label, argument) => {
    expect(getStacksApprovalPoxAddresses([argument], 'testnet')).toEqual([
      { argumentIndex: 0, kind: 'unreadable' },
    ]);
  });

  test.each<[string, ClarityValue]>([
    ['a tuple with only a version key', tupleCV({ version: bufferCV(hexToBytes('04')) })],
    ['a tuple with only a hashbytes key', tupleCV({ hashbytes: bufferCV(hexToBytes(p2wpkhHash)) })],
    [
      'a buffer holding a serialized address',
      bufferCV(hexToBytes(serializeCV(poxAddress('04', p2wpkhHash)))),
    ],
  ])('does not list %s', (_label, argument) => {
    expect(getStacksApprovalPoxAddresses([argument, listCV([argument])], 'testnet')).toEqual([]);
  });

  test('lists nothing for arguments without addresses', () => {
    expect(getStacksApprovalPoxAddresses([], 'mainnet')).toEqual([]);
    expect(
      getStacksApprovalPoxAddresses([uintCV(1), noneCV(), stringAsciiCV('x')], 'mainnet')
    ).toEqual([]);
  });
});
