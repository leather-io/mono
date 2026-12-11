import { describe, expect, it } from 'vitest';

import type { BitcoinTransaction, OwnedUtxo } from '@leather.io/models';
import { type UtxoTotals, emptyUtxos } from '@leather.io/services';

import {
  findLedgerTaprootExposure,
  ledgerTaprootExposureSignatureThreshold,
  makeLedgerTaprootExposureMessageId,
} from './ledger-taproot-exposure.utils';

const taprootDescriptor =
  "tr([e87a850b/86'/0'/0']xpub6C4MQD2bVDTfdnVe5AYKB6gE7BE4yQeKBRgukQ4Hi3ph)";
const taprootAddress = 'bc1putuzj9lyfcm8fef9jpy85nmh33cxuq9u6wyuk536t9kemdk37yjqmkc0pg';
const otherTaprootAddress = 'bc1pmk2sacpfyy4v5phl8tq6eggu4e8laztep7fsgkkx0nc6m9vydjesaw0g2r';
const nativeSegwitAddress = 'bc1q530dz4h80kwlzywlhx2qn0k6vdtftd93c499yq';
const externalAddress = 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4';

function makeSend(txid: string, inputAddresses: string[] = [taprootAddress]): BitcoinTransaction {
  return {
    txid,
    vin: inputAddresses.map((address, n) => ({ n, owned: true, address, value: '10000' })),
    vout: [{ n: 0, owned: false, address: externalAddress, value: '9000' }],
  };
}

function makeReceive(txid: string): BitcoinTransaction {
  return {
    txid,
    vin: [{ n: 0, owned: false, address: externalAddress, value: '10000' }],
    vout: [{ n: 0, owned: true, address: taprootAddress, value: '9000' }],
  };
}

function makeSends(count: number, inputAddresses?: string[], txidPrefix = 'send') {
  return Array.from({ length: count }, (_, index) =>
    makeSend(`${txidPrefix}-${index}`, inputAddresses)
  );
}

const oneBelowThreshold = ledgerTaprootExposureSignatureThreshold - 1;
const manyTaprootInputs = Array.from(
  { length: ledgerTaprootExposureSignatureThreshold },
  () => taprootAddress
);

function makeUtxo(address: string, overrides: Partial<OwnedUtxo> = {}): OwnedUtxo {
  return {
    txid: 'funding-0',
    vout: 0,
    value: 50000,
    height: 810200,
    address,
    path: "m/86'/0'/0'/0/0",
    keyOrigin: "e87a850b/86'/0'/0'/0/0",
    ...overrides,
  };
}

function makeUtxos(overrides: Partial<UtxoTotals>): UtxoTotals {
  return { ...emptyUtxos, ...overrides };
}

const ledgerArgs = {
  walletType: 'ledger',
  bitcoinNetworkMode: 'mainnet',
  taprootDescriptor,
  taprootTransactions: makeSends(ledgerTaprootExposureSignatureThreshold),
  utxos: makeUtxos({ confirmed: [makeUtxo(taprootAddress)] }),
} as const;

const exposure = {
  address: taprootAddress,
  signatureCount: ledgerTaprootExposureSignatureThreshold,
};

describe(findLedgerTaprootExposure.name, () => {
  it('ignores a software wallet with enough taproot sends', () => {
    expect(findLedgerTaprootExposure({ ...ledgerArgs, walletType: 'software' })).toBeNull();
  });

  it('ignores an account whose wallet type is unknown', () => {
    expect(findLedgerTaprootExposure({ ...ledgerArgs, walletType: undefined })).toBeNull();
  });

  it.each(['testnet', 'regtest', 'signet'] as const)(
    'ignores a Ledger wallet with enough taproot sends on %s',
    bitcoinNetworkMode => {
      expect(findLedgerTaprootExposure({ ...ledgerArgs, bitcoinNetworkMode })).toBeNull();
    }
  );

  it('ignores an account with no taproot address', () => {
    expect(findLedgerTaprootExposure({ ...ledgerArgs, taprootDescriptor: undefined })).toBeNull();
  });

  it('ignores a Ledger wallet with no taproot sends', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: [makeReceive('receive-0'), makeReceive('receive-1')],
      })
    ).toBeNull();
  });

  it('ignores a Ledger wallet one send below the threshold', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: makeSends(ledgerTaprootExposureSignatureThreshold - 1),
      })
    ).toBeNull();
  });

  it('flags a Ledger wallet with exactly the threshold of sends', () => {
    expect(findLedgerTaprootExposure(ledgerArgs)).toEqual({
      address: taprootAddress,
      signatureCount: ledgerTaprootExposureSignatureThreshold,
    });
  });

  it('flags a Ledger wallet above the threshold and reports the count', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: makeSends(ledgerTaprootExposureSignatureThreshold + 3),
      })
    ).toEqual({
      address: taprootAddress,
      signatureCount: ledgerTaprootExposureSignatureThreshold + 3,
    });
  });

  it('counts every owned taproot input of a transaction as a signature', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: [
          ...makeSends(oneBelowThreshold - 1),
          makeSend('multi-input', [taprootAddress, taprootAddress, taprootAddress]),
        ],
      })
    ).toEqual({ address: taprootAddress, signatureCount: oneBelowThreshold + 2 });
  });

  it('flags a single transaction whose owned taproot inputs reach the threshold', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: [makeSend('consolidation', manyTaprootInputs)],
      })
    ).toEqual(exposure);
  });

  it('ignores a single transaction one owned taproot input below the threshold', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: [makeSend('consolidation', manyTaprootInputs.slice(1))],
      })
    ).toBeNull();
  });

  it('does not count taproot inputs the account does not own', () => {
    const consolidation = makeSend('consolidation', manyTaprootInputs);
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: [
          {
            ...consolidation,
            vin: consolidation.vin.map(input =>
              input.n === 0 ? input : { ...input, owned: false }
            ),
          },
        ],
      })
    ).toBeNull();
  });

  it('does not count inputs from other addresses in the same transaction', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: [
          makeSend('consolidation', [
            ...manyTaprootInputs.slice(1),
            otherTaprootAddress,
            nativeSegwitAddress,
          ]),
        ],
      })
    ).toBeNull();
  });

  it('counts the same transaction once when it is listed twice', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: [...makeSends(oneBelowThreshold), makeSend('send-0')],
      })
    ).toBeNull();
  });

  it('does not add up signatures from different taproot addresses', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: [
          ...makeSends(oneBelowThreshold),
          ...makeSends(oneBelowThreshold, [otherTaprootAddress], 'other'),
        ],
      })
    ).toBeNull();
  });

  it('does not count owned native segwit inputs', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: makeSends(ledgerTaprootExposureSignatureThreshold, [
          nativeSegwitAddress,
        ]),
      })
    ).toBeNull();
  });

  it('counts a taproot input in a transaction that also spends native segwit', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: [
          ...makeSends(oneBelowThreshold),
          makeSend('mixed', [nativeSegwitAddress, taprootAddress]),
        ],
      })
    ).toEqual(exposure);
  });
});

describe(`${findLedgerTaprootExposure.name} funds condition`, () => {
  it('ignores an exposed taproot address that holds no unspent outputs', () => {
    expect(findLedgerTaprootExposure({ ...ledgerArgs, utxos: emptyUtxos })).toBeNull();
  });

  it('ignores an emptied address however many sends it has', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: makeSends(ledgerTaprootExposureSignatureThreshold + 5),
        utxos: emptyUtxos,
      })
    ).toBeNull();
  });

  it('flags an exposed address holding a confirmed output', () => {
    expect(findLedgerTaprootExposure(ledgerArgs)).toEqual(exposure);
  });

  it('flags an exposed address holding only a pending inbound output', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        utxos: makeUtxos({ inbound: [makeUtxo(taprootAddress, { height: undefined })] }),
      })
    ).toEqual(exposure);
  });

  it('flags an exposed address holding only a dust-sized output, such as an inscription', () => {
    const dustUtxo = makeUtxo(taprootAddress, { value: 546 });
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        utxos: makeUtxos({ confirmed: [dustUtxo], dust: [dustUtxo], unspendable: [dustUtxo] }),
      })
    ).toEqual(exposure);
  });

  it('ignores an exposed address whose only output is being spent by a pending transaction', () => {
    const outboundUtxo = makeUtxo(taprootAddress);
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        utxos: makeUtxos({
          confirmed: [outboundUtxo],
          outbound: [outboundUtxo],
          unspendable: [outboundUtxo],
        }),
      })
    ).toBeNull();
  });

  it('ignores an exposed address when only other addresses of the account hold funds', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        utxos: makeUtxos({
          confirmed: [makeUtxo(otherTaprootAddress), makeUtxo(nativeSegwitAddress, { vout: 1 })],
        }),
      })
    ).toBeNull();
  });

  it('flags the funded address when a more-signed address is empty', () => {
    expect(
      findLedgerTaprootExposure({
        ...ledgerArgs,
        taprootTransactions: [
          ...makeSends(ledgerTaprootExposureSignatureThreshold + 1),
          ...makeSends(ledgerTaprootExposureSignatureThreshold, [otherTaprootAddress], 'other'),
        ],
        utxos: makeUtxos({ confirmed: [makeUtxo(otherTaprootAddress)] }),
      })
    ).toEqual({
      address: otherTaprootAddress,
      signatureCount: ledgerTaprootExposureSignatureThreshold,
    });
  });
});

describe(makeLedgerTaprootExposureMessageId.name, () => {
  it('changes when the signature count grows, so a dismissed warning returns', () => {
    expect(
      makeLedgerTaprootExposureMessageId({ address: taprootAddress, signatureCount: 2 })
    ).not.toBe(makeLedgerTaprootExposureMessageId({ address: taprootAddress, signatureCount: 3 }));
  });
});
