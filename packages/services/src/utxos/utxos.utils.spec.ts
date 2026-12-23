import { type AccountAddresses, type OwnedUtxo, type Utxo, type UtxoId } from '@leather.io/models';
import { initBigNumber } from '@leather.io/utils';

import {
  type LeatherApiBitcoinTransaction,
  type LeatherApiStakingBond,
  type LeatherApiUtxo,
} from '../infrastructure/api/leather/leather-api.client';
import {
  createLockedUtxosFromBonds,
  createOwnedUtxoFromLeather,
  dustSatThreshold,
  fallbackUtxoHeight,
  filterMatchesAnyUtxoId,
  filterOutMatchesAnyUtxoId,
  getBondStakerAddress,
  getKeyOrigin,
  getOutboundUtxos,
  getUtxoIdFromOutpoint,
  getUtxoTotals,
  isDustUtxo,
  isUnconfirmedUtxo,
  selectUniqueUtxoIds,
  sumUtxoValues,
  utxoToId,
} from './utxos.utils';

describe(getUtxoIdFromOutpoint.name, () => {
  it('splits a valid outpoint and produces a corresponding utxo id', () => {
    const txid = 'abcdef12345';
    const vout = '0';
    const outpoint = `${txid}:${vout}`;
    const utxoId = getUtxoIdFromOutpoint(outpoint);
    expect(utxoId?.txid).toEqual(txid);
    expect(utxoId?.vout).toEqual(Number(vout));
  });

  it('returns undefined for invalid outpoints', () => {
    expect(getUtxoIdFromOutpoint('abcdef12345')).toEqual(undefined);
    expect(getUtxoIdFromOutpoint('abcdef:abcdef')).toEqual(undefined);
    expect(getUtxoIdFromOutpoint('')).toEqual(undefined);
    expect(getUtxoIdFromOutpoint(null)).toEqual(undefined);
    expect(getUtxoIdFromOutpoint(undefined)).toEqual(undefined);
  });
});

describe('utxo list filtering', () => {
  const utxos: Utxo[] = [
    {
      txid: '1234',
      vout: 0,
      value: 100000,
    },
    {
      txid: '2468',
      vout: 1,
      value: 100000,
    },
    {
      txid: '3692',
      vout: 2,
      value: 100000,
    },
    {
      txid: '4826',
      vout: 3,
      value: 100000,
    },
  ];

  const ids: UtxoId[] = [
    {
      txid: '1234',
      vout: 4,
    },
    {
      txid: '2468',
      vout: 1,
    },
    {
      txid: '4826',
      vout: 3,
    },
    {
      txid: '5050',
      vout: 5,
    },
  ];

  describe(filterMatchesAnyUtxoId.name, () => {
    it('filters for matching utxos against list of utxo ids', () => {
      const filteredUtxos = utxos.filter(filterMatchesAnyUtxoId(ids));
      expect(filteredUtxos).toEqual([
        {
          txid: '2468',
          vout: 1,
          value: 100000,
        },
        {
          txid: '4826',
          vout: 3,
          value: 100000,
        },
      ]);
    });
    it('handles empty id lists', () => {
      const filteredUtxos = utxos.filter(filterMatchesAnyUtxoId([]));
      expect(filteredUtxos).toEqual([]);
    });
  });

  describe(filterOutMatchesAnyUtxoId.name, () => {
    it('filters out matching utxos against list of utxo ids', () => {
      const filteredUtxos = utxos.filter(filterOutMatchesAnyUtxoId(ids));
      expect(filteredUtxos).toEqual([
        {
          txid: '1234',
          vout: 0,
          value: 100000,
        },
        {
          txid: '3692',
          vout: 2,
          value: 100000,
        },
      ]);
    });
    it('handles empty id lists', () => {
      const filteredUtxos = utxos.filter(filterOutMatchesAnyUtxoId([]));
      expect(filteredUtxos.length).toEqual(4);
    });
  });
});

describe(isUnconfirmedUtxo.name, () => {
  const utxos: Utxo[] = [
    {
      txid: '1234',
      vout: 0,
      value: 100000,
      height: 1234,
    },
    {
      txid: '2468',
      vout: 1,
      value: 100000,
    },
    {
      txid: '3692',
      vout: 2,
      value: 100000,
      height: 2468,
    },
    {
      txid: '4826',
      vout: 3,
      value: 100000,
    },
  ];

  it('should filter confirmed tx with a block height value', () => {
    const unconfirmedUtxos = utxos.filter(isUnconfirmedUtxo);
    expect(unconfirmedUtxos).toEqual([
      {
        txid: '2468',
        vout: 1,
        value: 100000,
      },
      {
        txid: '4826',
        vout: 3,
        value: 100000,
      },
    ]);
  });
});

describe(utxoToId.name, () => {
  it('returns the id of a UTXO', () => {
    const txid = 'txid';
    const vout = 2;
    const utxoId = { txid, vout };
    const utxo: Utxo = {
      ...utxoId,
      value: 50000,
    };
    expect(utxoToId(utxo)).toEqual(utxoId);
  });
});

describe(isDustUtxo.name, () => {
  it('returns a boolean reflecting whether utxo value is less than dust sat threshold', () => {
    const dustUtxo: Utxo = {
      txid: 'dust',
      vout: 0,
      value: dustSatThreshold - 1,
    };
    const nonDustUtxo: Utxo = {
      txid: 'non-dust',
      vout: 0,
      value: dustSatThreshold + 1,
    };
    expect(isDustUtxo(dustUtxo)).toEqual(true);
    expect(isDustUtxo(nonDustUtxo)).toEqual(false);
  });
});

describe(sumUtxoValues.name, () => {
  it('returns summed values of all utxo in list', () => {
    const utxos: Utxo[] = [
      {
        txid: '1',
        vout: 0,
        value: 10000,
      },
      {
        txid: '2',
        vout: 0,
        value: 20000,
      },
      {
        txid: '3',
        vout: 0,
        value: 30000,
      },
      {
        txid: '4',
        vout: 0,
        value: 40000,
      },
    ];
    expect(sumUtxoValues(utxos)).toEqual(initBigNumber('100000'));
  });
});

describe(selectUniqueUtxoIds.name, () => {
  const utxos: Utxo[] = [
    {
      txid: '1234',
      vout: 0,
      value: 100000,
    },
    {
      txid: '1234',
      vout: 0,
      value: 200000,
    },
    {
      txid: '1234',
      vout: 1,
      value: 100000,
    },
    {
      txid: '5678',
      vout: 0,
      value: 100000,
    },
    {
      txid: '5678',
      vout: 0,
      value: 300000,
    },
  ];

  it('removes duplicate UTXOs, keeping first occurrence', () => {
    expect(selectUniqueUtxoIds(utxos)).toEqual([
      {
        txid: '1234',
        vout: 0,
        value: 100000,
      },
      {
        txid: '1234',
        vout: 1,
        value: 100000,
      },
      {
        txid: '5678',
        vout: 0,
        value: 100000,
      },
    ]);
  });

  it('removes duplicate UTXO IDs', () => {
    const utxos: UtxoId[] = [
      {
        txid: '1234',
        vout: 0,
      },
      {
        txid: '1234',
        vout: 0,
      },
      {
        txid: '1234',
        vout: 1,
      },
      {
        txid: '5678',
        vout: 0,
      },
      {
        txid: '5678',
        vout: 0,
      },
    ];
    expect(selectUniqueUtxoIds(utxos)).toEqual([
      {
        txid: '1234',
        vout: 0,
      },
      {
        txid: '1234',
        vout: 1,
      },
      {
        txid: '5678',
        vout: 0,
      },
    ]);
  });
});

describe(getOutboundUtxos.name, () => {
  const ORIGINAL_TX_HEIGHT = 100_000;
  const ownedVin = {
    txid: '3',
    n: 0,
    value: '10000',
    address: 'bc1q123',
    owned: true,
    path: 'bc1q123-path',
  };
  const externalVin = {
    txid: '2',
    n: 1,
    value: '20000',
    address: 'bc1q246',
    path: 'bc1q246-path',
  };
  const ownedVout = {
    n: 0,
    value: '30000',
    address: 'bc1q369',
    owned: true,
    path: 'bc1q369-path',
  };
  const txs: LeatherApiBitcoinTransaction[] = [
    {
      txid: '1',
      vin: [ownedVin],
      vout: [],
    },
    {
      txid: '2',
      vin: [externalVin],
      vout: [],
    },
    {
      txid: '3',
      height: ORIGINAL_TX_HEIGHT,
      vin: [],
      vout: [ownedVout],
    },
    {
      txid: '4',
      height: 60000, // confirmed
      vin: [],
      vout: [],
    },
  ];

  it('maps owned vins of unconfirmed, outbound transactions to UTXOs', () => {
    const outboundUtxos = getOutboundUtxos(txs, 'fingerprint');

    expect(outboundUtxos.length).toEqual(1);
    expect(outboundUtxos[0].txid).toEqual(ownedVin.txid);
    expect(outboundUtxos[0].vout).toEqual(ownedVin.n);
    expect(outboundUtxos[0].address).toEqual(ownedVin.address);
    expect(outboundUtxos[0].path).toEqual(ownedVin.path);
    expect(outboundUtxos[0].value).toEqual(Number(ownedVin.value));
    expect(outboundUtxos[0].keyOrigin).toEqual('fingerprint/bc1q123-path');
  });

  it('reads the original tx height if available, otherwise falls back to a default', () => {
    const originalHeightUtxos = getOutboundUtxos(txs, 'fingerprint');
    const defaultHeightUtxos = getOutboundUtxos(txs.slice(0, 1), 'fingerprint');

    expect(originalHeightUtxos[0].height).toEqual(ORIGINAL_TX_HEIGHT);
    expect(defaultHeightUtxos[0].height).toEqual(fallbackUtxoHeight);
  });

  it('skips owned vins without a txid', () => {
    const outboundUtxos = getOutboundUtxos(
      [
        {
          txid: '5',
          vin: [
            {
              n: 0,
              value: '10000',
              address: 'bc1q123',
              owned: true,
              path: 'bc1q123-path',
            },
          ],
          vout: [],
        },
      ],
      'fingerprint'
    );

    expect(outboundUtxos).toEqual([]);
  });

  describe('the spent output index', () => {
    // `vin.n` is the position of the input in the spending transaction, not the
    // index of the output it spends. Input 0 here spends output 1 of `parent-a`
    // and input 1 spends output 0 of `parent-b`.
    const spending: LeatherApiBitcoinTransaction = {
      txid: 'spending',
      vin: [
        { txid: 'parent-a', n: 0, value: '8578', address: 'bc1qaaa', owned: true },
        { txid: 'parent-b', n: 1, value: '546', address: 'bc1qbbb', owned: true },
      ],
      vout: [],
    };
    const parentA: LeatherApiBitcoinTransaction = {
      txid: 'parent-a',
      height: ORIGINAL_TX_HEIGHT,
      vin: [],
      vout: [
        { n: 0, value: '1000', address: 'bc1qother' },
        { n: 1, value: '8578', address: 'bc1qaaa', owned: true },
        { n: 2, value: '1234', address: 'bc1qaaa', owned: true },
      ],
    };
    const parentB: LeatherApiBitcoinTransaction = {
      txid: 'parent-b',
      height: ORIGINAL_TX_HEIGHT,
      vin: [],
      vout: [{ n: 0, value: '546', address: 'bc1qbbb', owned: true }],
    };

    it('reads it from the owned output of the parent transaction', () => {
      const outboundUtxos = getOutboundUtxos([spending, parentA, parentB], 'fingerprint');

      expect(outboundUtxos.map(utxo => `${utxo.txid}:${utxo.vout}`)).toEqual([
        'parent-a:1',
        'parent-b:0',
      ]);
    });

    it('keeps the input position when the parent is not in the history', () => {
      const outboundUtxos = getOutboundUtxos([spending], 'fingerprint');

      expect(outboundUtxos.map(utxo => `${utxo.txid}:${utxo.vout}`)).toEqual([
        'parent-a:0',
        'parent-b:1',
      ]);
    });

    it('keeps the input position when two outputs of the parent match', () => {
      const ambiguousParent: LeatherApiBitcoinTransaction = {
        ...parentA,
        vout: [
          { n: 1, value: '8578', address: 'bc1qaaa', owned: true },
          { n: 2, value: '8578', address: 'bc1qaaa', owned: true },
        ],
      };
      const outboundUtxos = getOutboundUtxos([spending, ambiguousParent], 'fingerprint');

      expect(outboundUtxos[0]?.vout).toEqual(0);
    });
  });
});

describe(createOwnedUtxoFromLeather.name, () => {
  it('maps a Leather API UTXO to an Owned UTXO', () => {
    const fingerprint = 'deadbeef';
    const utxo: LeatherApiUtxo = {
      txid: '1234',
      vout: 0,
      value: '100000',
      address: 'bc1q123',
      path: 'bc1q123-path',
    };
    const ownedUtxo = createOwnedUtxoFromLeather(utxo, fingerprint);
    expect(ownedUtxo.txid).toEqual(utxo.txid);
    expect(ownedUtxo.vout).toEqual(utxo.vout);
    expect(ownedUtxo.value).toEqual(100000);
    expect(ownedUtxo.address).toEqual(utxo.address);
    expect(ownedUtxo.path).toEqual(utxo.path);
    expect(ownedUtxo.keyOrigin).toEqual('deadbeef/bc1q123-path');
  });
});

describe(getKeyOrigin.name, () => {
  it('returns the key origin for a given fingerprint and path', () => {
    const fingerprint = 'deadbeef';
    const path = "m/84'/0'/0'/0/0";
    const keyOrigin = getKeyOrigin(fingerprint, path);
    expect(keyOrigin).toEqual("deadbeef/84'/0'/0'/0/0");
  });
});

describe(getUtxoTotals.name, () => {
  const fingerprint = 'deadbeef';
  const address = 'bc1q123';

  const confirmedUtxo: OwnedUtxo = {
    txid: 'a',
    vout: 0,
    value: 100_000,
    height: 800_000,
    address,
    path: "m/84'/0'/0'/0/0",
    keyOrigin: "deadbeef/84'/0'/0'/0/0",
  };

  const dustUtxo: OwnedUtxo = { ...confirmedUtxo, txid: 'b', value: dustSatThreshold - 1 };

  const unconfirmedUtxo: OwnedUtxo = {
    txid: 'c',
    vout: 0,
    value: 50_000,
    address,
    path: "m/84'/0'/0'/0/1",
    keyOrigin: "deadbeef/84'/0'/0'/0/1",
  };

  function createPendingOutboundTx(vinTxid: string, value: string): LeatherApiBitcoinTransaction {
    return {
      txid: `pending-${vinTxid}`,
      vin: [{ txid: vinTxid, n: 0, value, address, owned: true, path: "m/84'/0'/0'/0/2" }],
      vout: [],
    };
  }

  it('returns empty lists for empty inputs', () => {
    expect(getUtxoTotals(fingerprint, [], [])).toEqual({
      confirmed: [],
      inbound: [],
      outbound: [],
      dust: [],
      unspendable: [],
      available: [],
      locked: [],
    });
  });

  it('splits utxos into confirmed and inbound by block height', () => {
    const totals = getUtxoTotals(fingerprint, [confirmedUtxo, unconfirmedUtxo], []);

    expect(totals.confirmed).toEqual([confirmedUtxo]);
    expect(totals.inbound).toEqual([unconfirmedUtxo]);
    expect(totals.available).toEqual([confirmedUtxo]);
  });

  it('keeps dust utxos in the confirmed list while marking them unspendable', () => {
    const totals = getUtxoTotals(fingerprint, [confirmedUtxo, dustUtxo], []);

    expect(totals.confirmed).toEqual([confirmedUtxo, dustUtxo]);
    expect(totals.dust).toEqual([dustUtxo]);
    expect(totals.unspendable).toEqual([dustUtxo]);
    expect(totals.available).toEqual([confirmedUtxo]);
  });

  it('appends outbound utxos to the confirmed list and excludes them from available', () => {
    const totals = getUtxoTotals(
      fingerprint,
      [confirmedUtxo],
      [createPendingOutboundTx('d', '70000')]
    );

    expect(totals.outbound.length).toEqual(1);
    expect(totals.outbound[0].txid).toEqual('d');
    expect(totals.confirmed).toEqual([confirmedUtxo, totals.outbound[0]]);
    expect(totals.unspendable).toEqual([totals.outbound[0]]);
    expect(totals.available).toEqual([confirmedUtxo]);
  });

  it('lists a utxo that is both outbound and dust only once as unspendable', () => {
    const totals = getUtxoTotals(
      fingerprint,
      [confirmedUtxo],
      [createPendingOutboundTx('e', String(dustSatThreshold - 1))]
    );

    expect(totals.outbound.length).toEqual(1);
    expect(totals.dust).toEqual(totals.outbound);
    expect(totals.unspendable.length).toEqual(1);
    expect(totals.available).toEqual([confirmedUtxo]);
  });

  it('keeps available equal to confirmed minus unspendable', () => {
    const totals = getUtxoTotals(
      fingerprint,
      [confirmedUtxo, dustUtxo, unconfirmedUtxo],
      [createPendingOutboundTx('d', '70000')]
    );

    expect(sumUtxoValues(totals.available)).toEqual(
      sumUtxoValues(totals.confirmed).minus(sumUtxoValues(totals.unspendable))
    );
  });
});

describe(getBondStakerAddress.name, () => {
  const hdAccount: AccountAddresses = {
    id: { fingerprint: 'deadbeef', accountIndex: 0 },
    bitcoin: {
      type: 'hd',
      taprootDescriptor: 'tr(...)',
      nativeSegwitDescriptor: 'wpkh(...)',
      zeroIndexNativeSegwitPayerAddress: 'bc1qpayer',
    },
  };

  it('uses the zero-index native segwit payer address for hd accounts', () => {
    expect(getBondStakerAddress(hdAccount)).toEqual('bc1qpayer');
  });

  it('returns null for hd accounts without a payer address', () => {
    const account: AccountAddresses = {
      ...hdAccount,
      bitcoin: { type: 'hd', taprootDescriptor: 'tr(...)', nativeSegwitDescriptor: 'wpkh(...)' },
    };
    expect(getBondStakerAddress(account)).toBeNull();
  });

  it('returns null when native segwit addresses are excluded', () => {
    expect(getBondStakerAddress(hdAccount, { nativeSegwitAddresses: true })).toBeNull();
  });

  it('uses the fixed address for fixed-address accounts', () => {
    const account: AccountAddresses = {
      id: { fingerprint: 'multisig-fp', accountIndex: 0 },
      bitcoin: { type: 'fixedAddress', address: 'bc1qvault', paymentType: 'p2wsh' },
    };
    expect(getBondStakerAddress(account)).toEqual('bc1qvault');
  });

  it('returns null for accounts without bitcoin address info', () => {
    expect(getBondStakerAddress({ id: { fingerprint: 'no-btc', accountIndex: 0 } })).toBeNull();
  });
});

describe(createLockedUtxosFromBonds.name, () => {
  const bond: LeatherApiStakingBond = {
    bondIndex: 4,
    stxAddress: 'SP1STAKER',
    enrollmentTxId: '0xenroll',
    registeredAtBurnHeight: 900_000,
    exitAnnouncedAtBurnHeight: null,
    outputs: [
      {
        txid: 'lock-a',
        vout: 1,
        amountSats: '200000000',
        unlockBurnHeight: 922_900,
        lockScriptHex: '00',
        spent: false,
        lastCheckedAt: null,
      },
      {
        txid: 'lock-b',
        vout: 0,
        amountSats: '50000000',
        unlockBurnHeight: 922_900,
        lockScriptHex: '00',
        spent: true,
        lastCheckedAt: '2026-09-01T00:00:00.000Z',
      },
    ],
  };

  it('maps unspent lock outputs to utxos and drops spent ones', () => {
    expect(createLockedUtxosFromBonds([bond])).toEqual([
      { txid: 'lock-a', vout: 1, value: 200_000_000 },
    ]);
  });

  it('flattens outputs across bonds', () => {
    const second: LeatherApiStakingBond = {
      ...bond,
      bondIndex: 5,
      outputs: [{ ...bond.outputs[0], txid: 'lock-c', amountSats: '100' }],
    };
    expect(createLockedUtxosFromBonds([bond, second])).toEqual([
      { txid: 'lock-a', vout: 1, value: 200_000_000 },
      { txid: 'lock-c', vout: 1, value: 100 },
    ]);
  });

  it('returns an empty list for no bonds', () => {
    expect(createLockedUtxosFromBonds([])).toEqual([]);
  });
});
