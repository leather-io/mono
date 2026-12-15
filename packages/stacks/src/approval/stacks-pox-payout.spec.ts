import { bytesToHex, hexToBytes } from '@stacks/common';
import {
  type ClarityValue,
  bufferCV,
  createContractCallPayload,
  listCV,
  noneCV,
  serializeCV,
  someCV,
  tupleCV,
  uintCV,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import type { NetworkModes } from '@leather.io/models';

import {
  bootAddress,
  calldata,
  p2wpkhHash,
  p2wpkhTestnet,
  poxAddress,
  signerManager,
  stakeArgs,
} from './stacks-approval-fixtures';
import {
  accountAddresses,
  amountArbitrary,
  clarityNameArbitrary,
  clarityValueArbitrary,
  contractNameArbitrary,
  nestingArbitrary,
  payoutFunctionNames,
  payoutSettingsArbitrary,
  toPayoutCalldata,
  toPayoutFunctionArgs,
  toPoxAddressValue,
  unreadableCalldataArbitrary,
  unreadablePoxAddressArbitrary,
} from './stacks-approval-generators.test-utils';
import { getStacksApprovalPayout, getStacksApprovalPoxAddresses } from './stacks-pox-payout';

const p2wpkhMainnet = 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4';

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

function rawCalldata(hex: string) {
  return someCV(bufferCV(hexToBytes(hex)));
}

const defaultSettings = tupleCV({
  'pox-addr': poxAddress('04', p2wpkhHash),
  'max-fee': uintCV(1000),
});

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
});

describe('properties of generated payout settings and PoX addresses', () => {
  const modes = fc.constantFrom<NetworkModes>('mainnet', 'testnet');
  const functionNames = fc.constantFrom(...payoutFunctionNames);
  const bitcoinPrefixes = { mainnet: /^(1|3|bc1)/, testnet: /^(m|n|2|tb1)/ };
  const notPayoutCalls = fc.oneof(
    contractNameArbitrary
      .filter(contractName => contractName !== 'pox-5')
      .map(contractName => ({ contractName })),
    fc.constantFrom(...accountAddresses.testnet).map(contractAddress => ({ contractAddress })),
    fc
      .oneof(clarityNameArbitrary, fc.constantFrom('unstake', 'constructor', 'toString'))
      .filter(functionName => !payoutFunctionNames.some(name => name === functionName))
      .map(functionName => ({ functionName }))
  );

  test('reads generated settings in every payout function and encodes the address for the network', () => {
    fc.assert(
      fc.property(payoutSettingsArbitrary, functionNames, modes, (settings, functionName, mode) => {
        const functionArgs = toPayoutFunctionArgs(
          functionName,
          signerManager,
          toPayoutCalldata(settings)
        );
        const bitcoinAddress: unknown = expect.stringMatching(bitcoinPrefixes[mode]);
        expect(read({ functionName, functionArgs, mode })).toEqual({
          kind: 'address',
          ...settings,
          bitcoinAddress,
        });
      }),
      { numRuns: 50 }
    );
  });

  test('reads none as clearing the payout address in every payout function', () => {
    payoutFunctionNames.forEach(functionName => {
      const functionArgs = toPayoutFunctionArgs(functionName, signerManager, noneCV());
      expect(read({ functionName, functionArgs })).toEqual({ kind: 'none' });
    });
  });

  test('cannot read broken settings, a broken last argument or a wrong argument count', () => {
    fc.assert(
      fc.property(
        unreadableCalldataArbitrary,
        payoutSettingsArbitrary,
        functionNames,
        fc.boolean(),
        (calldata, settings, functionName, hasExtraArgument) => {
          const broken = toPayoutFunctionArgs(functionName, signerManager, calldata);
          const valid = toPayoutFunctionArgs(
            functionName,
            signerManager,
            toPayoutCalldata(settings)
          );
          const miscounted = hasExtraArgument ? [uintCV(0), ...valid] : valid.slice(1);
          expect(read({ functionName, functionArgs: broken })).toEqual({ kind: 'unreadable' });
          expect(read({ functionName, functionArgs: miscounted })).toEqual({ kind: 'unreadable' });
        }
      ),
      { numRuns: 80 }
    );
  });

  test('reads no payout from another contract, another address or another function', () => {
    fc.assert(
      fc.property(notPayoutCalls, call => {
        expect(read(call)).toBeNull();
      }),
      { numRuns: 50 }
    );
  });

  test('lists an address once under its argument however deep it is nested, with the same encoding as the payout', () => {
    fc.assert(
      fc.property(
        payoutSettingsArbitrary,
        fc.array(amountArbitrary.map(uintCV), { maxLength: 2 }),
        nestingArbitrary(0, 7),
        modes,
        (settings, before, nest, mode) => {
          const { version, hashbytes } = settings;
          const payout = read({ functionArgs: stakeArgs(toPayoutCalldata(settings)), mode });
          const functionArgs = [...before, nest(toPoxAddressValue(settings)), noneCV()];
          expect(getStacksApprovalPoxAddresses(functionArgs, mode)).toEqual([
            {
              argumentIndex: before.length,
              kind: 'address',
              version,
              hashbytes,
              bitcoinAddress: payout?.kind === 'address' ? payout.bitcoinAddress : null,
            },
          ]);
        }
      ),
      { numRuns: 50 }
    );
  });

  test('lists a broken address as one unreadable entry under its argument', () => {
    fc.assert(
      fc.property(
        unreadablePoxAddressArbitrary,
        fc.array(amountArbitrary.map(uintCV), { maxLength: 2 }),
        nestingArbitrary(0, 7),
        (address, before, nest) => {
          expect(getStacksApprovalPoxAddresses([...before, nest(address)], 'testnet')).toEqual([
            { argumentIndex: before.length, kind: 'unreadable' },
          ]);
        }
      ),
      { numRuns: 50 }
    );
  });

  test('lists no address for any other value or for half an address', () => {
    fc.assert(
      fc.property(
        clarityValueArbitrary(accountAddresses.testnet),
        payoutSettingsArbitrary,
        fc.constantFrom('version', 'hashbytes'),
        (value, settings, key) => {
          const { [key]: half } = toPoxAddressValue(settings).value;
          const halfAddress = tupleCV({ [key]: half ?? value });
          expect(
            getStacksApprovalPoxAddresses(
              [value, toPayoutCalldata(settings), halfAddress],
              'testnet'
            )
          ).toEqual([]);
        }
      ),
      { numRuns: 50 }
    );
  });
});
