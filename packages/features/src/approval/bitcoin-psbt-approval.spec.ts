import * as btc from '@scure/btc-signer';
import { tapLeafHash } from '@scure/btc-signer/payment';
import { RawPSBTV0 } from '@scure/btc-signer/psbt';
import { bytesToHex, hexToBytes } from '@stacks/common';
import { describe, expect, test } from 'vitest';

import { describeApprovalContract } from './approval-contract.test-utils';
import { createBitcoinPsbtApproval } from './bitcoin-psbt-approval';
import type {
  BitcoinApprovalOwner,
  BitcoinPsbtApproval,
  BitcoinPsbtApprovalContext,
} from './bitcoin-psbt-approval.types';

const accountNativeSegwitKey = '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798';
const accountTaprootKey = '02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5';
const otherKey = '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9';
const network = btc.TEST_NETWORK;

const accountTaprootXOnly = hexToBytes(accountTaprootKey).slice(1);
const otherXOnly = hexToBytes(otherKey).slice(1);
const accountWpkh = btc.p2wpkh(hexToBytes(accountNativeSegwitKey), network);
const accountTaproot = btc.p2tr(accountTaprootXOnly, undefined, network);
const otherWpkh = btc.p2wpkh(hexToBytes(otherKey), network);
const otherTaproot = btc.p2tr(otherXOnly, undefined, network);
const taprootWpkh = btc.p2wpkh(hexToBytes(accountTaprootKey), network);

const soleLeaf = btc.p2tr_pk(accountTaprootXOnly).script;
const jointLeaf = btc.Script.encode([
  accountTaprootXOnly,
  'CHECKSIGVERIFY',
  otherXOnly,
  'CHECKSIG',
]);
const soleTree = btc.p2tr(otherXOnly, { script: soleLeaf }, network, true);
const jointTree = btc.p2tr(otherXOnly, { script: jointLeaf }, network, true);

const firstTxid = 'aa'.repeat(32);
const secondTxid = 'bb'.repeat(32);
const thirdTxid = 'cc'.repeat(32);
const generousReferenceFeeRate = 1_000;

const context: BitcoinPsbtApprovalContext = {
  requester: { source: 'external', origin: 'https://app.example', connection: 'connected' },
  signingAccount: { address: accountWpkh.address ?? '', index: 0, signer: 'software' },
  network: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
  bitcoinNetwork: 'testnet',
  accountKeys: { nativeSegwit: accountNativeSegwitKey, taproot: accountTaprootKey },
  walletUtxos: [],
  referenceFeeRate: generousReferenceFeeRate,
};

type InputUpdate = Parameters<btc.Transaction['addInput']>[0];
type OutputUpdate = Parameters<btc.Transaction['addOutput']>[0];

interface PsbtShape {
  inputs: InputUpdate[];
  outputs: OutputUpdate[];
  version?: number;
  lockTime?: number;
  psbtVersion?: number;
}

function makePsbt({ inputs, outputs, version, lockTime, psbtVersion }: PsbtShape) {
  const transaction = new btc.Transaction({
    allowUnknownOutputs: true,
    allowUnknownInputs: true,
    disableScriptCheck: true,
    version,
    lockTime,
  });
  outputs.forEach(output => transaction.addOutput(output));
  inputs.forEach(input =>
    transaction.addInput({ ...input, finalScriptSig: undefined, finalScriptWitness: undefined })
  );
  inputs.forEach(({ finalScriptSig, finalScriptWitness }, index) => {
    if (finalScriptSig || finalScriptWitness)
      transaction.updateInput(index, { finalScriptSig, finalScriptWitness }, true);
  });
  return bytesToHex(transaction.toPSBT(psbtVersion));
}

function witnessInput(txid: string, script: Uint8Array, amount: bigint, index = 0): InputUpdate {
  return { txid, index, witnessUtxo: { script, amount } };
}

function previousTransaction(script: Uint8Array, amount: bigint, salt = 0) {
  const raw = btc.RawTx.encode({
    version: 2,
    segwitFlag: false,
    inputs: [
      {
        txid: hexToBytes(thirdTxid),
        index: salt,
        finalScriptSig: new Uint8Array([0x51]),
        sequence: 0,
      },
    ],
    outputs: [{ script, amount }],
    lockTime: 0,
  });
  return { raw, txid: btc.Transaction.fromRaw(raw).id };
}

function nonWitnessInput(script: Uint8Array, amount: bigint, salt = 0) {
  const previous = previousTransaction(script, amount, salt);
  return { txid: previous.txid, index: 0, nonWitnessUtxo: previous.raw };
}

function payment(script: Uint8Array, amount: bigint): OutputUpdate {
  return { script, amount };
}

type TaprootOutput = ReturnType<typeof btc.p2tr>;

function leafFields(tree: TaprootOutput) {
  return { tapInternalKey: tree.tapInternalKey, tapLeafScript: tree.tapLeafScript };
}

function treeFields(tree: TaprootOutput) {
  return { ...leafFields(tree), tapMerkleRoot: tree.tapMerkleRoot };
}

function approve(request: unknown, approvalContext = context) {
  const result = createBitcoinPsbtApproval(request, approvalContext);
  if (!result.ok) throw new Error(`expected an approval, got ${result.reason}`);
  return result.approval;
}

function failure(request: unknown, approvalContext = context) {
  const result = createBitcoinPsbtApproval(request, approvalContext);
  return result.ok ? null : result.reason;
}

function blockReasons(approval: BitcoinPsbtApproval) {
  return approval.state.status === 'blocked' ? approval.state.reasons : [];
}

function warningReasons(approval: BitcoinPsbtApproval) {
  return approval.state.status === 'warned' ? approval.state.reasons : [];
}

function walletUtxo(txid: string, script: Uint8Array, sats: bigint) {
  return { txid, vout: 0, sats, script: bytesToHex(script) };
}

function withWitnessUtxo(hex: string, script: Uint8Array, amount: bigint) {
  const decoded = RawPSBTV0.decode(hexToBytes(hex));
  const inputs = decoded.inputs.map(input => ({ ...input, witnessUtxo: { script, amount } }));
  return bytesToHex(RawPSBTV0.encode({ ...decoded, inputs }));
}

const simplePayment = makePsbt({
  inputs: [nonWitnessInput(accountWpkh.script, 100_000n)],
  outputs: [payment(otherWpkh.script, 60_000n), payment(accountWpkh.script, 39_000n)],
});

describe('a verified payment', () => {
  test('is ready and binds the exact psbt and the inputs to sign', () => {
    const approval = approve({ hex: simplePayment });
    expect(approval.state).toEqual({
      status: 'ready',
      notes: [],
      signable: {
        psbtHex: simplePayment,
        inputsToSign: [
          {
            index: 0,
            key: 'native-segwit',
            publicKey: accountNativeSegwitKey,
            supplyInternalKey: false,
            sighashType: 0x01,
            taprootKeyPath: false,
            leafHashes: [],
          },
        ],
        broadcast: false,
      },
    });
  });

  test('shows the amounts, owners and exact totals', () => {
    const approval = approve({ hex: simplePayment });
    expect(approval.inputs[0]).toMatchObject({
      owner: 'account',
      spend: { kind: 'native-segwit' },
      signing: { status: 'will-sign', sighash: 'all' },
      prevout: {
        script: { kind: 'address', type: 'p2wpkh', address: accountWpkh.address },
        amount: { status: 'known', sats: 100_000n, source: 'previous-transaction' },
      },
    });
    expect(approval.outputs.map(output => [output.owner, output.commitment])).toEqual([
      ['other', 'all-signatures'],
      ['account', 'all-signatures'],
    ]);
    expect(approval.totals).toEqual({
      accountSpend: { status: 'known', sats: 100_000n },
      accountReturn: { status: 'known', sats: 39_000n },
      accountOutflow: { status: 'known', direction: 'pays', sats: 61_000n },
      fee: { status: 'known', sats: 1_000n },
      feeRate: { status: 'bounded', atLeastSatsPerVbyte: 7.09, atMostSatsPerVbyte: 8.07 },
    });
  });

  test('accepts upper case hex with a prefix and binds the same bytes', () => {
    const approval = approve({ hex: `0x${simplePayment.toUpperCase()}` });
    expect(approval.state.status === 'ready' && approval.state.signable.psbtHex).toEqual(
      simplePayment
    );
  });

  test('derives the unsigned transaction id for witness-only inputs', () => {
    const approval = approve({ hex: simplePayment });
    const transaction = btc.Transaction.fromPSBT(hexToBytes(simplePayment));
    transaction.updateInput(0, { finalScriptWitness: [new Uint8Array([1])] });
    expect(approval.transaction.transactionId).toEqual(transaction.id);
  });
});

describe('amount trust', () => {
  test('trusts every amount when every signature is taproot without anyone-can-pay', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [
            {
              ...witnessInput(firstTxid, accountTaproot.script, 50_000n),
              tapInternalKey: accountTaprootXOnly,
            },
            witnessInput(secondTxid, otherWpkh.script, 10_000n),
          ],
          outputs: [payment(otherWpkh.script, 59_000n)],
        }),
      },
      { ...context, walletUtxos: [walletUtxo(firstTxid, accountTaproot.script, 50_000n)] }
    );
    expect(approval.inputs.map(input => input.prevout?.amount)).toEqual([
      { status: 'known', sats: 50_000n, source: 'wallet-utxo' },
      { status: 'known', sats: 10_000n, source: 'taproot-commitment' },
    ]);
    expect(approval.totals.fee).toEqual({ status: 'known', sats: 1_000n });
    expect(approval.state.status).toEqual('ready');
  });

  test('reports account totals as unknown when an anyone-can-pay signature joins others', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [
            { ...witnessInput(firstTxid, accountWpkh.script, 100_000_000n), sighashType: 0x83 },
            nonWitnessInput(accountWpkh.script, 10_000n),
          ],
          outputs: [
            payment(otherWpkh.script, 99_999_000n),
            payment(accountWpkh.script, 99_000_000n),
          ],
        }),
        allowedSighash: [0x83],
      },
      { ...context, walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 100_000_000n)] }
    );
    expect(approval.outputs.map(output => output.commitment)).toEqual([
      'all-signatures',
      'some-signatures',
    ]);
    expect(approval.totals.accountReturn).toEqual({ status: 'unknown' });
    expect(approval.totals.accountOutflow).toEqual({ status: 'unknown' });
    expect(warningReasons(approval)).toEqual(['sighash-single', 'sighash-anyone-can-pay']);
  });

  test('shows what a single anyone-can-pay listing binds', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [
            witnessInput(firstTxid, otherWpkh.script, 1_000n),
            { ...witnessInput(secondTxid, accountTaproot.script, 546n), sighashType: 0x83 },
          ],
          outputs: [payment(otherTaproot.script, 546n), payment(accountWpkh.script, 100_000n)],
        }),
        signAtIndex: 1,
        allowedSighash: [0x83],
      },
      { ...context, walletUtxos: [walletUtxo(secondTxid, accountTaproot.script, 546n)] }
    );
    expect(approval.inputs[1]?.prevout?.amount).toEqual({
      status: 'known',
      sats: 546n,
      source: 'wallet-utxo',
    });
    expect(approval.outputs.map(output => output.commitment)).toEqual(['none', 'all-signatures']);
    expect(approval.totals).toMatchObject({
      accountSpend: { status: 'unknown' },
      accountReturn: { status: 'unknown' },
      accountOutflow: { status: 'unknown' },
      fee: { status: 'unknown' },
    });
    expect(approval.inputs.map(input => input.owner)).toEqual(['unknown', 'account']);
    expect(warningReasons(approval)).toEqual([
      'sighash-single',
      'sighash-anyone-can-pay',
      'unverified-amount',
    ]);
  });

  test('shows per-input bindings of a multi-item listing', () => {
    function item(txid: string): InputUpdate {
      return { ...witnessInput(txid, accountTaproot.script, 546n), sighashType: 0x83 };
    }
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [item(firstTxid), item(secondTxid)],
          outputs: [payment(accountWpkh.script, 50_000n), payment(accountWpkh.script, 60_000n)],
        }),
        allowedSighash: [0x83],
      },
      {
        ...context,
        walletUtxos: [
          walletUtxo(firstTxid, accountTaproot.script, 546n),
          walletUtxo(secondTxid, accountTaproot.script, 546n),
        ],
      }
    );
    expect(approval.inputs.map(input => input.prevout?.amount)).toEqual([
      { status: 'known', sats: 546n, source: 'wallet-utxo' },
      { status: 'known', sats: 546n, source: 'wallet-utxo' },
    ]);
    expect(approval.state.status).toEqual('warned');
    expect(approval.outputs.map(output => output.commitment)).toEqual([
      'some-signatures',
      'some-signatures',
    ]);
    expect(approval.totals.accountOutflow).toEqual({ status: 'unknown' });
  });

  test('asks the signer to supply the internal key of a key path spend without one', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [
          nonWitnessInput(accountTaproot.script, 50_000n),
          witnessInput(firstTxid, otherWpkh.script, 10_000n),
        ],
        outputs: [payment(otherWpkh.script, 59_000n)],
      }),
    });
    expect(approval.state.status === 'ready' && approval.state.signable.inputsToSign).toEqual([
      {
        index: 0,
        key: 'taproot',
        publicKey: bytesToHex(accountTaprootXOnly),
        supplyInternalKey: true,
        sighashType: 0x00,
        taprootKeyPath: true,
        leafHashes: [],
      },
    ]);
    expect(approval.inputs[1]?.prevout?.amount).toEqual({
      status: 'known',
      sats: 10_000n,
      source: 'taproot-commitment',
    });
  });

  test('does not treat an anyone-can-pay taproot signature as committing to other amounts', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [
            { ...witnessInput(firstTxid, accountTaproot.script, 50_000n), sighashType: 0x81 },
            witnessInput(secondTxid, otherWpkh.script, 10_000n),
          ],
          outputs: [payment(otherWpkh.script, 59_000n)],
        }),
        allowedSighash: [0x81],
      },
      { ...context, walletUtxos: [walletUtxo(firstTxid, accountTaproot.script, 50_000n)] }
    );
    expect(approval.inputs[1]?.prevout?.amount).toEqual({ status: 'unknown' });
    expect(approval.totals.fee).toEqual({ status: 'unknown' });
    expect(approval.totals.accountReturn).toEqual({ status: 'known', sats: 0n });
    expect(approval.totals.accountOutflow).toEqual({ status: 'unknown' });
    expect(warningReasons(approval)).toEqual(['sighash-anyone-can-pay', 'unverified-amount']);
  });

  test('knows what returns under a single all anyone-can-pay signature', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [{ ...nonWitnessInput(accountWpkh.script, 100_000n), sighashType: 0x81 }],
        outputs: [payment(otherWpkh.script, 60_000n), payment(accountWpkh.script, 39_000n)],
      }),
      allowedSighash: [0x81],
    });
    expect(approval.totals.accountReturn).toEqual({ status: 'known', sats: 39_000n });
    expect(warningReasons(approval)).toEqual(['sighash-anyone-can-pay']);
  });

  test('never treats absence from wallet utxos as proof an input is not the account', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [
            witnessInput(firstTxid, accountWpkh.script, 50_000n),
            witnessInput(secondTxid, otherWpkh.script, 5_000n),
          ],
          outputs: [payment(accountWpkh.script, 40_000n), payment(otherWpkh.script, 14_000n)],
        }),
        signAtIndex: 0,
      },
      { ...context, walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 50_000n)] }
    );
    expect(approval.inputs.map(input => input.owner)).toEqual(['account', 'unknown']);
    expect(approval.totals.accountOutflow).toEqual({ status: 'unknown' });
    expect(warningReasons(approval)).toEqual(['unverified-amount']);
  });

  test('proves another party input with a supplied previous transaction', () => {
    const other = previousTransaction(otherWpkh.script, 10_000n, 5);
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [
            witnessInput(firstTxid, accountWpkh.script, 50_000n),
            witnessInput(other.txid, otherWpkh.script, 10_000n),
          ],
          outputs: [payment(otherWpkh.script, 59_000n)],
        }),
        signAtIndex: 0,
      },
      {
        ...context,
        walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 50_000n)],
        previousTransactions: [bytesToHex(other.raw)],
      }
    );
    expect(approval.inputs[1]?.prevout?.amount).toEqual({
      status: 'known',
      sats: 10_000n,
      source: 'previous-transaction',
    });
    expect(approval.totals.accountOutflow).toEqual({
      status: 'known',
      direction: 'pays',
      sats: 50_000n,
    });
    expect(approval.totals.fee).toEqual({ status: 'known', sats: 1_000n });
    expect(approval.state.status).toEqual('ready');
  });

  test('blocks a claimed prevout that a supplied previous transaction contradicts', () => {
    const other = previousTransaction(otherWpkh.script, 10_000n, 5);
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [
            nonWitnessInput(accountWpkh.script, 50_000n),
            witnessInput(other.txid, otherWpkh.script, 1_000n),
          ],
          outputs: [payment(otherWpkh.script, 50_000n)],
        }),
        signAtIndex: 0,
      },
      { ...context, previousTransactions: [bytesToHex(other.raw)] }
    );
    expect(blockReasons(approval)).toEqual(['invalid-previous-transaction']);
  });

  test('knows a plain multi-input send from wallet utxos', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [
            witnessInput(firstTxid, accountWpkh.script, 60_000n),
            witnessInput(secondTxid, accountWpkh.script, 50_000n),
          ],
          outputs: [payment(otherWpkh.script, 100_000n), payment(accountWpkh.script, 9_000n)],
        }),
      },
      {
        ...context,
        walletUtxos: [
          walletUtxo(firstTxid, accountWpkh.script, 60_000n),
          walletUtxo(secondTxid, accountWpkh.script, 50_000n),
        ],
      }
    );
    expect(approval.totals).toMatchObject({
      accountOutflow: { status: 'known', sats: 101_000n },
      fee: { status: 'known', sats: 1_000n },
    });
    expect(approval.state.status).toEqual('ready');
  });

  test('blocks a claimed amount that disagrees with the wallet utxo', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [witnessInput(firstTxid, accountWpkh.script, 5_000n)],
          outputs: [payment(otherWpkh.script, 4_000n)],
        }),
      },
      { ...context, walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 50_000n)] }
    );
    expect(blockReasons(approval)).toEqual(['wallet-utxo-mismatch']);
  });

  test('blocks a wallet utxo claimed as another party input', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [
            nonWitnessInput(accountWpkh.script, 50_000n),
            witnessInput(firstTxid, otherWpkh.script, 5_000n),
          ],
          outputs: [payment(otherWpkh.script, 54_000n)],
        }),
        signAtIndex: 0,
      },
      { ...context, walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 5_000n)] }
    );
    expect(blockReasons(approval)).toEqual(['wallet-utxo-mismatch']);
  });

  test('accepts a wallet utxo listed twice and rejects one listed with other data', () => {
    const request = {
      hex: makePsbt({
        inputs: [witnessInput(firstTxid, accountWpkh.script, 50_000n)],
        outputs: [payment(otherWpkh.script, 49_000n)],
      }),
    };
    const coin = walletUtxo(firstTxid, accountWpkh.script, 50_000n);
    expect(approve(request, { ...context, walletUtxos: [coin, coin] }).state.status).toEqual(
      'ready'
    );
    const otherAmount = { ...coin, sats: 40_000n };
    expect(failure(request, { ...context, walletUtxos: [coin, otherAmount] })).toEqual(
      'invalid-wallet-utxos'
    );
  });

  test('reads wallet utxos written in upper case hex', () => {
    const coin = walletUtxo(firstTxid, accountWpkh.script, 50_000n);
    const upperCase = { ...coin, txid: coin.txid.toUpperCase(), script: coin.script.toUpperCase() };
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [witnessInput(firstTxid, accountWpkh.script, 50_000n)],
          outputs: [payment(otherWpkh.script, 49_000n)],
        }),
      },
      { ...context, walletUtxos: [upperCase] }
    );
    expect(approval.inputs[0]?.prevout?.amount).toMatchObject({ source: 'wallet-utxo' });
    expect(approval.state.status).toEqual('ready');
  });

  test('rejects malformed wallet utxos', () => {
    expect(
      failure(
        { hex: simplePayment },
        { ...context, walletUtxos: [{ txid: 'zz', vout: 0, sats: 1n, script: '' }] }
      )
    ).toEqual('invalid-wallet-utxos');
  });

  test('blocks a previous transaction that does not match the outpoint', () => {
    const input = nonWitnessInput(accountWpkh.script, 100_000n);
    const hex = makePsbt({ inputs: [input], outputs: [payment(otherWpkh.script, 99_000n)] });
    const serializedTxid = bytesToHex(hexToBytes(input.txid).reverse());
    const approval = approve({ hex: hex.replace(serializedTxid, firstTxid) });
    expect(approval.inputs[0]?.txid).toEqual(firstTxid);
    expect(approval.inputs[0]?.prevout?.amount).toEqual({ status: 'unknown' });
    expect(blockReasons(approval)).toEqual(['invalid-previous-transaction']);
  });

  test('blocks a witness utxo that disagrees with the previous transaction beside it', () => {
    const hex = makePsbt({
      inputs: [nonWitnessInput(accountWpkh.script, 100_000n)],
      outputs: [payment(otherWpkh.script, 99_000n)],
    });
    const otherAmount = approve({ hex: withWitnessUtxo(hex, accountWpkh.script, 90_000n) });
    expect(otherAmount.inputs[0]?.prevout?.amount).toEqual({ status: 'unknown' });
    expect(blockReasons(otherAmount)).toEqual(['invalid-previous-transaction']);
    const otherScript = approve({ hex: withWitnessUtxo(hex, otherWpkh.script, 100_000n) });
    expect(blockReasons(otherScript)).toEqual(['invalid-previous-transaction']);
    const same = approve({ hex: withWitnessUtxo(hex, accountWpkh.script, 100_000n) });
    expect(same.state.status).toEqual('ready');
  });
});

describe('unproven account inputs', () => {
  const accountWrapped = btc.p2sh(accountWpkh, network);
  const accountScripts: [string, Uint8Array][] = [
    ['native segwit', accountWpkh.script],
    ['taproot key path', accountTaproot.script],
  ];

  function spendOf(txid: string, script: Uint8Array) {
    return makePsbt({
      inputs: [witnessInput(txid, script, 50_000n)],
      outputs: [payment(otherWpkh.script, 49_000n)],
    });
  }

  function besideProvenInput(input: InputUpdate) {
    return makePsbt({
      inputs: [nonWitnessInput(accountWpkh.script, 50_000n), input],
      outputs: [payment(otherWpkh.script, 59_000n)],
    });
  }

  test.each(accountScripts)('blocks a %s input that only a witness utxo describes', (_, script) => {
    const approval = approve({ hex: spendOf(firstTxid, script) });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['unproven-account-input'] });
  });

  test.each(accountScripts)('accepts a %s input that the wallet holds as a coin', (_, script) => {
    const approval = approve(
      { hex: spendOf(firstTxid, script) },
      { ...context, walletUtxos: [walletUtxo(firstTxid, script, 50_000n)] }
    );
    expect(approval.inputs[0]?.prevout?.amount).toEqual({
      status: 'known',
      sats: 50_000n,
      source: 'wallet-utxo',
    });
    expect(approval.totals.fee).toEqual({ status: 'known', sats: 1_000n });
    expect(approval.state.status).toEqual('ready');
  });

  test.each(accountScripts)(
    'accepts a %s input whose previous transaction is supplied',
    (_, script) => {
      const previous = previousTransaction(script, 50_000n, 9);
      const approval = approve(
        { hex: spendOf(previous.txid, script) },
        { ...context, previousTransactions: [bytesToHex(previous.raw)] }
      );
      expect(approval.inputs[0]?.prevout?.amount).toEqual({
        status: 'known',
        sats: 50_000n,
        source: 'previous-transaction',
      });
      expect(approval.state.status).toEqual('ready');
    }
  );

  test('only warns about an unproven input of another party', () => {
    const approval = approve({
      hex: besideProvenInput(witnessInput(firstTxid, otherWpkh.script, 10_000n)),
    });
    expect(approval.inputs[1]?.prevout?.amount).toEqual({ status: 'unknown' });
    expect(approval.totals.accountOutflow).toEqual({ status: 'unknown' });
    expect(approval.transaction.transactionId).toEqual(null);
    expect(approval.state.status).toEqual('warned');
    expect(warningReasons(approval)).toEqual(['unverified-amount']);
  });

  test('blocks an unproven account input the request does not ask to sign', () => {
    const approval = approve({
      hex: besideProvenInput(witnessInput(firstTxid, accountTaproot.script, 10_000n)),
      signAtIndex: 0,
    });
    expect(blockReasons(approval)).toEqual(['unproven-account-input']);
  });

  test('blocks an unproven account input that is already finalized', () => {
    const approval = approve({
      hex: besideProvenInput({
        ...witnessInput(firstTxid, accountWpkh.script, 10_000n),
        finalScriptWitness: [new Uint8Array([1])],
      }),
    });
    expect(approval.inputs[1]?.psbtStatus).toEqual('finalized');
    expect(blockReasons(approval)).toEqual(['unproven-account-input']);
  });

  test('blocks an unproven nested segwit input of the account key', () => {
    const approval = approve({
      hex: besideProvenInput(witnessInput(firstTxid, accountWrapped.script, 10_000n)),
    });
    expect(blockReasons(approval)).toEqual(['unproven-account-input']);
  });
});

describe('ownership', () => {
  test('does not own a native segwit input locked to the taproot key', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [witnessInput(firstTxid, taprootWpkh.script, 10_000n)],
        outputs: [payment(otherWpkh.script, 9_000n)],
      }),
    });
    expect(approval.inputs[0]).toMatchObject({ owner: 'unknown', spend: null });
    expect(blockReasons(approval)).toEqual(['nothing-to-sign']);
  });

  test('does not own a non-canonical push of the account witness program', () => {
    const nonCanonical = new Uint8Array([0x00, 0x4c, 0x14, ...accountWpkh.script.slice(2)]);
    const approval = approve({
      hex: makePsbt({
        inputs: [nonWitnessInput(accountWpkh.script, 100_000n)],
        outputs: [payment(nonCanonical, 99_000n)],
      }),
    });
    expect(approval.outputs[0]).toMatchObject({
      owner: 'other',
      script: { kind: 'unknown', script: { hex: bytesToHex(nonCanonical), truncated: false } },
    });
    expect(approval.totals.accountOutflow).toEqual({
      status: 'known',
      direction: 'pays',
      sats: 100_000n,
    });
    expect(warningReasons(approval)).toEqual(['non-address-output']);
  });

  test('ignores derivation claims in the psbt', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [
          {
            ...witnessInput(firstTxid, otherWpkh.script, 10_000n),
            bip32Derivation: [
              [hexToBytes(accountNativeSegwitKey), { fingerprint: 1, path: [0, 0] }],
            ],
          },
        ],
        outputs: [payment(otherWpkh.script, 9_000n)],
      }),
    });
    expect(blockReasons(approval)).toEqual(['nothing-to-sign']);
  });

  test('blocks a redeem script on a native segwit input', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [
            {
              ...witnessInput(firstTxid, accountWpkh.script, 10_000n),
              redeemScript: otherWpkh.script,
            },
          ],
          outputs: [payment(otherWpkh.script, 9_000n)],
        }),
      },
      { ...context, walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 10_000n)] }
    );
    expect(blockReasons(approval)).toEqual(['inconsistent-input-scripts']);
  });
});

describe('sign index requests', () => {
  const twoInputs = makePsbt({
    inputs: [
      witnessInput(firstTxid, accountWpkh.script, 10_000n),
      witnessInput(secondTxid, otherWpkh.script, 10_000n),
      {
        ...witnessInput(thirdTxid, accountWpkh.script, 10_000n),
        finalScriptWitness: [new Uint8Array([1])],
      },
    ],
    outputs: [payment(otherWpkh.script, 29_000n)],
  });
  const twoInputsContext: BitcoinPsbtApprovalContext = {
    ...context,
    walletUtxos: [
      walletUtxo(firstTxid, accountWpkh.script, 10_000n),
      walletUtxo(thirdTxid, accountWpkh.script, 10_000n),
    ],
  };

  test.each([[[0]], [undefined]])('signs the unfinalized account input for %j', signAtIndex => {
    const approval = approve({ hex: twoInputs, signAtIndex }, twoInputsContext);
    expect(approval.inputs.map(input => input.signing.status)).toEqual([
      'will-sign',
      'will-not-sign',
      'will-not-sign',
    ]);
    expect(approval.inputs[2]?.psbtStatus).toEqual('finalized');
  });

  test.each([
    [[5], ['sign-index-out-of-range', 'nothing-to-sign']],
    [[1], ['sign-index-not-owned', 'nothing-to-sign']],
    [[2], ['sign-index-finalized', 'nothing-to-sign']],
    [[], ['nothing-to-sign']],
  ])('blocks a request for %j', (signAtIndex, reasons) => {
    const approval = approve({ hex: twoInputs, signAtIndex }, twoInputsContext);
    expect(blockReasons(approval)).toEqual(reasons);
  });

  test.each([[[0, 0]], [0]])('signs input 0 once for %j', signAtIndex => {
    const approval = approve({ hex: twoInputs, signAtIndex }, twoInputsContext);
    const { state } = approval;
    if (state.status === 'blocked') throw new Error(`blocked by ${state.reasons.join()}`);
    expect(state.signable.inputsToSign.map(input => input.index)).toEqual([0]);
  });

  test('gives no sign index reason for an input with inconsistent taproot data', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [
          nonWitnessInput(accountWpkh.script, 50_000n),
          {
            ...witnessInput(firstTxid, accountTaproot.script, 20_000n),
            tapInternalKey: otherXOnly,
          },
        ],
        outputs: [payment(otherWpkh.script, 69_000n)],
      }),
      signAtIndex: [0, 1],
    });
    expect(blockReasons(approval)).toEqual(['inconsistent-taproot-data']);
  });

  test.each([[[0]], [undefined]])(
    'blocks a wallet coin that the psbt gives no input data for, asked as %j',
    signAtIndex => {
      const approval = approve(
        {
          hex: makePsbt({
            inputs: [{ txid: firstTxid, index: 0 }],
            outputs: [payment(otherWpkh.script, 9_000n)],
          }),
          signAtIndex,
        },
        { ...context, walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 10_000n)] }
      );
      expect(approval.inputs[0]).toMatchObject({ owner: 'account', prevout: null });
      expect(blockReasons(approval)).toEqual(['input-data-missing']);
    }
  );

  test('blocks broadcasting when another input is left unsigned', () => {
    const approval = approve(
      { hex: twoInputs, signAtIndex: [0], broadcast: true },
      twoInputsContext
    );
    expect(blockReasons(approval)).toEqual(['broadcast-incomplete']);
  });
});

describe('sighash', () => {
  function withSighash(sighashType: number, allowedSighash?: number[], outputCount = 1) {
    return approve({
      hex: makePsbt({
        inputs: [{ ...nonWitnessInput(accountWpkh.script, 100_000n), sighashType }],
        outputs: Array.from({ length: outputCount }, () => payment(otherWpkh.script, 1_000n)),
      }),
      allowedSighash,
    });
  }

  test.each([
    ['a type the request did not allow', 0x83, undefined, 'disallowed-sighash'],
    ['none even when allowed', 0x02, [0x02], 'sighash-none'],
    ['none with anyone-can-pay even when allowed', 0x82, [0x82], 'sighash-none'],
    ['an unknown type', 0x04, [0x83], 'invalid-sighash'],
  ])('blocks %s', (_, sighashType, allowedSighash, reason) => {
    expect(blockReasons(withSighash(sighashType, allowedSighash))).toEqual([reason]);
  });

  test('shows an input with an unknown sighash type as one it would sign', () => {
    const approval = withSighash(0x04, [0x83]);
    expect(approval.inputs[0]?.signing).toEqual({ status: 'will-sign', sighash: null });
    expect(approval.state.status).toEqual('blocked');
  });

  test('blocks single without an output at the same index', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [
          witnessInput(firstTxid, otherWpkh.script, 10_000n),
          { ...nonWitnessInput(accountWpkh.script, 100_000n), sighashType: 0x03 },
        ],
        outputs: [payment(otherWpkh.script, 1_000n)],
      }),
      allowedSighash: [0x03],
    });
    expect(blockReasons(approval)).toEqual(['invalid-sighash']);
  });

  test('warns about single and anyone-can-pay and leaves the fee unknown', () => {
    const approval = withSighash(0x83, [0x83]);
    expect(warningReasons(approval)).toEqual(['sighash-single', 'sighash-anyone-can-pay']);
    expect(approval.totals.fee).toEqual({ status: 'unknown' });
    expect(approval.inputs[0]?.signing).toEqual({
      status: 'will-sign',
      sighash: 'single-anyone-can-pay',
    });
  });
});

describe('taproot', () => {
  const otherLeaf = btc.p2tr_pk(otherXOnly).script;
  const tweakedOutput = btc.p2tr(accountTaprootXOnly, { script: otherLeaf }, network, true);

  function taprootInput(output: TaprootOutput, script = output.script): InputUpdate {
    return { ...nonWitnessInput(script, 20_000n), ...treeFields(output) };
  }

  test('signs the standard key path', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [witnessInput(firstTxid, accountTaproot.script, 20_000n)],
          outputs: [payment(otherTaproot.script, 19_000n)],
        }),
      },
      { ...context, walletUtxos: [walletUtxo(firstTxid, accountTaproot.script, 20_000n)] }
    );
    expect(approval.inputs[0]?.spend).toEqual({ kind: 'taproot', keyPath: 'standard', leaves: [] });
    expect(approval.state.status).toEqual('ready');
  });

  test('surfaces a script path spend of a leaf holding the account key', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [taprootInput(soleTree)],
        outputs: [payment(otherTaproot.script, 19_000n)],
      }),
    });
    expect(approval.inputs[0]).toMatchObject({
      owner: 'account',
      spend: {
        kind: 'taproot',
        keyPath: 'none',
        leaves: [
          {
            script: { hex: bytesToHex(soleLeaf), truncated: false },
            leafVersion: 0xc0,
            leafHash: bytesToHex(tapLeafHash(soleLeaf)),
          },
        ],
      },
    });
    expect(approval.totals.accountSpend).toEqual({ status: 'known', sats: 20_000n });
    expect(warningReasons(approval)).toEqual(['taproot-script-path']);
  });

  test('blocks script path spends for ledger', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [taprootInput(soleTree)],
          outputs: [payment(otherTaproot.script, 19_000n)],
        }),
      },
      { ...context, signingAccount: { ...context.signingAccount, signer: 'ledger' } }
    );
    expect(blockReasons(approval)).toEqual(['ledger-unsupported-spend']);
  });

  test('surfaces a key path spend of an output with a script tree', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [taprootInput(tweakedOutput)],
        outputs: [payment(otherTaproot.script, 19_000n)],
      }),
    });
    expect(approval.inputs[0]?.spend).toEqual({ kind: 'taproot', keyPath: 'tweaked', leaves: [] });
    expect(warningReasons(approval)).toEqual(['taproot-script-tree']);
  });

  test('surfaces a script tree output whose internal key is left out', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [
          {
            ...nonWitnessInput(tweakedOutput.script, 20_000n),
            tapMerkleRoot: tweakedOutput.tapMerkleRoot,
          },
        ],
        outputs: [payment(otherTaproot.script, 19_000n)],
      }),
    });
    expect(approval.inputs[0]?.spend).toEqual({ kind: 'taproot', keyPath: 'tweaked', leaves: [] });
    expect(warningReasons(approval)).toEqual(['taproot-script-tree']);
  });

  test.each<[string, InputUpdate]>([
    [
      'a leaf that the spent output does not commit to',
      taprootInput(soleTree, otherTaproot.script),
    ],
    [
      'a foreign internal key on the account output',
      { ...witnessInput(firstTxid, accountTaproot.script, 20_000n), tapInternalKey: otherXOnly },
    ],
    [
      'a merkle root that the account output does not commit to',
      {
        ...witnessInput(firstTxid, accountTaproot.script, 20_000n),
        tapInternalKey: accountTaprootXOnly,
        tapMerkleRoot: hexToBytes('11'.repeat(32)),
      },
    ],
  ])('blocks %s', (_, input) => {
    const approval = approve({
      hex: makePsbt({ inputs: [input], outputs: [payment(otherTaproot.script, 19_000n)] }),
    });
    expect(blockReasons(approval)).toEqual(['inconsistent-taproot-data', 'nothing-to-sign']);
  });

  test('blocks a tweaked key path spend for ledger', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [taprootInput(tweakedOutput)],
          outputs: [payment(otherTaproot.script, 19_000n)],
        }),
      },
      { ...context, signingAccount: { ...context.signingAccount, signer: 'ledger' } }
    );
    expect(blockReasons(approval)).toEqual(['ledger-unsupported-spend']);
  });

  test('blocks a taproot output made from the native segwit key', () => {
    const nativeXOnly = hexToBytes(accountNativeSegwitKey).slice(1);
    const nativeKeyTaproot = btc.p2tr(nativeXOnly, undefined, network);
    const approval = approve({
      hex: makePsbt({
        inputs: [
          nonWitnessInput(accountWpkh.script, 50_000n),
          { ...nonWitnessInput(nativeKeyTaproot.script, 20_000n, 1), tapInternalKey: nativeXOnly },
        ],
        outputs: [payment(otherTaproot.script, 69_000n)],
      }),
    });
    expect(approval.inputs[1]?.spend).toEqual(null);
    expect(blockReasons(approval)).toEqual(['inconsistent-taproot-data']);
  });
});

describe('outputs', () => {
  function opReturn(data: Uint8Array) {
    return btc.Script.encode(['RETURN', data]);
  }

  test('escapes op return data into printable ascii', () => {
    const data = new Uint8Array([0x68, 0x69, 0x22, 0x5c, 0x0a, 0xff]);
    const approval = approve({
      hex: makePsbt({
        inputs: [nonWitnessInput(accountWpkh.script, 100_000n)],
        outputs: [payment(opReturn(data), 0n), payment(otherWpkh.script, 99_000n)],
      }),
    });
    expect(approval.outputs[0]?.script).toEqual({
      kind: 'op-return',
      data: { hex: `06${bytesToHex(data)}`, text: '\\x06hi\\"\\\\\\x0a\\xff', truncated: false },
    });
    expect(approval.state.status).toEqual('ready');
  });

  test('warns when an op return burns value', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [nonWitnessInput(accountWpkh.script, 100_000n)],
        outputs: [payment(opReturn(new Uint8Array([1])), 1_000n)],
      }),
    });
    expect(warningReasons(approval)).toEqual(['non-address-output']);
  });

  test('truncates long data and warns', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [nonWitnessInput(accountWpkh.script, 100_000n)],
        outputs: [payment(opReturn(new Uint8Array(300).fill(0x41)), 0n)],
      }),
    });
    const script = approval.outputs[0]?.script;
    expect(script?.kind === 'op-return' && script.data.truncated).toEqual(true);
    expect(script?.kind === 'op-return' && script.data.hex.length).toEqual(512);
    expect(warningReasons(approval)).toEqual(['truncated-value']);
  });
});

describe('transaction facts', () => {
  test('reports lock time, replaceability and version', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [{ ...nonWitnessInput(accountWpkh.script, 100_000n), sequence: 0xfffffffd }],
        outputs: [payment(otherWpkh.script, 99_000n)],
        lockTime: 800_000,
      }),
    });
    expect(approval.transaction).toMatchObject({
      version: 2,
      lockTime: { kind: 'block-height', height: 800_000 },
      replacementSignal: 'signals-replacement',
    });
  });

  test('ignores a lock time that final sequences disable', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [{ ...nonWitnessInput(accountWpkh.script, 100_000n), sequence: 0xffffffff }],
        outputs: [payment(otherWpkh.script, 99_000n)],
        lockTime: 800_000,
      }),
    });
    expect(approval.transaction).toMatchObject({
      lockTime: { kind: 'none' },
      replacementSignal: 'no-replacement-signal',
    });
  });

  test('keeps lock time and replaceability open when sequences are not signed', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [
          {
            ...nonWitnessInput(accountWpkh.script, 100_000n),
            sequence: 0xffffffff,
            sighashType: 0x81,
          },
        ],
        outputs: [payment(otherWpkh.script, 99_000n)],
        lockTime: 900_000,
      }),
      allowedSighash: [0x81],
    });
    expect(approval.transaction).toMatchObject({
      lockTime: { kind: 'block-height', height: 900_000 },
      replacementSignal: 'unknown',
      transactionId: null,
    });
  });

  test('treats the transaction version as unsigned for relative locks', () => {
    const hex = makePsbt({
      inputs: [{ ...nonWitnessInput(accountWpkh.script, 100_000n), sequence: 10 }],
      outputs: [payment(otherWpkh.script, 99_000n)],
    });
    const versionOffset = 16;
    const versionHex = 'ffffffff';
    const patched = `${hex.slice(0, versionOffset)}${versionHex}${hex.slice(versionOffset + versionHex.length)}`;
    const approval = approve({ hex: patched });
    expect(approval.transaction.version).toEqual(0xffffffff);
    expect(approval.inputs[0]?.relativeLock).toEqual({ kind: 'blocks', blocks: 10 });
  });

  test.each([0, 2])('blocks a message signing transaction of version %d', version => {
    const approval = approve(
      {
        hex: makePsbt({
          version,
          inputs: [witnessInput(firstTxid, accountWpkh.script, 0n)],
          outputs: [payment(new Uint8Array([0x6a]), 0n)],
        }),
      },
      { ...context, walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 0n)] }
    );
    expect(blockReasons(approval)).toEqual(['message-signing-transaction']);
  });

  test('blocks a message signing output committed alone by single', () => {
    const approval = approve(
      {
        hex: makePsbt({
          version: 0,
          inputs: [{ ...witnessInput(firstTxid, accountWpkh.script, 0n), sighashType: 0x03 }],
          outputs: [payment(new Uint8Array([0x6a]), 0n), payment(otherWpkh.script, 0n)],
        }),
        allowedSighash: [0x03],
      },
      { ...context, walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 0n)] }
    );
    expect(blockReasons(approval)).toEqual(['message-signing-transaction']);
  });

  test('reports broadcast as part of what is signed', () => {
    const approval = approve({ hex: simplePayment, broadcast: true });
    expect(approval.broadcast).toEqual(true);
    expect(approval.state.status === 'ready' && approval.state.signable.broadcast).toEqual(true);
  });
});

describe('fees', () => {
  test('warns above the default maximum fee rate of a node', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [nonWitnessInput(accountWpkh.script, 100_000_000n)],
        outputs: [payment(otherWpkh.script, 1_000n)],
      }),
    });
    expect(warningReasons(approval)).toEqual(['high-fee']);
  });

  test('keeps the high fee warning when other inputs have no exact size', () => {
    const extras: InputUpdate[] = [
      nonWitnessInput(otherWpkh.script, 546n, 1),
      nonWitnessInput(accountWpkh.script, 1_000n, 2),
      { ...nonWitnessInput(soleTree.script, 1_000n, 3), ...leafFields(soleTree) },
    ];
    extras.forEach(extra => {
      const approval = approve({
        hex: makePsbt({
          inputs: [nonWitnessInput(accountWpkh.script, 100_000_000n), extra],
          outputs: [payment(otherWpkh.script, 1_000n)],
        }),
      });
      expect(warningReasons(approval)).toContain('high-fee');
    });
    const unplanned = approve({
      hex: makePsbt({
        inputs: [nonWitnessInput(accountWpkh.script, 100_000_000n), ...extras.slice(0, 2)],
        outputs: [payment(otherWpkh.script, 1_000n)],
      }),
      signAtIndex: 0,
    });
    expect(warningReasons(unplanned)).toContain('high-fee');
  });

  test('warns above the custom fee limit of the reference fee rate', () => {
    expect(
      warningReasons(approve({ hex: simplePayment }, { ...context, referenceFeeRate: 0.1 }))
    ).toEqual(['high-fee']);
    expect(
      approve({ hex: simplePayment }, { ...context, referenceFeeRate: 1 }).state.status
    ).toEqual('ready');
  });

  test('warns about a fee far above the reference fee rate', () => {
    const hex = makePsbt({
      inputs: [nonWitnessInput(accountWpkh.script, 100_000n)],
      outputs: [payment(otherWpkh.script, 7_000n)],
    });
    const approval = approve({ hex }, { ...context, referenceFeeRate: 1 });
    expect(approval.totals.fee).toEqual({ status: 'known', sats: 93_000n });
    expect(warningReasons(approval)).toEqual(['high-fee']);
    expect(approve({ hex }).state.status).toEqual('ready');
  });

  test.each([0, -1, Number.NaN])('applies no reference rule for a reference rate of %d', rate => {
    const approval = approve({ hex: simplePayment }, { ...context, referenceFeeRate: rate });
    expect(approval.state.status).toEqual('ready');
  });

  test.each([
    ['the largest fee', 10_000_000n, 40, generousReferenceFeeRate],
    ['the largest fee rate of a node', 930_000n, 1, generousReferenceFeeRate],
    ['the largest multiple of the reference fee rate', 9_300n, 1, 2],
  ])('warns only above %s', (_, limit, outputCount, referenceFeeRate) => {
    const funds = 100_000_000n;
    function stateWithFee(fee: bigint) {
      const share = (funds - fee) / BigInt(outputCount);
      const rest = funds - fee - share * BigInt(outputCount - 1);
      const outputs = Array.from({ length: outputCount }, (__, index) =>
        payment(otherWpkh.script, index === 0 ? rest : share)
      );
      const hex = makePsbt({ inputs: [nonWitnessInput(accountWpkh.script, funds)], outputs });
      const approval = approve({ hex }, { ...context, referenceFeeRate });
      expect(approval.totals.fee).toEqual({ status: 'known', sats: fee });
      return approval.state;
    }
    expect(stateWithFee(limit).status).toEqual('ready');
    expect(stateWithFee(limit + 1n)).toMatchObject({ status: 'warned', reasons: ['high-fee'] });
  });

  test('does not warn about a high fee when the account only receives', () => {
    const inputs = [
      nonWitnessInput(accountWpkh.script, 10_000n),
      nonWitnessInput(otherWpkh.script, 100_000_000n, 1),
    ];
    const receiving = approve({
      hex: makePsbt({ inputs, outputs: [payment(accountWpkh.script, 50_000n)] }),
      signAtIndex: 0,
    });
    expect(receiving.totals.fee).toEqual({ status: 'known', sats: 99_960_000n });
    expect(receiving.totals.accountOutflow).toEqual({
      status: 'known',
      direction: 'receives',
      sats: 40_000n,
    });
    expect(receiving.state.status).toEqual('ready');
    const paying = approve({
      hex: makePsbt({ inputs, outputs: [payment(accountWpkh.script, 5_000n)] }),
      signAtIndex: 0,
    });
    expect(paying.totals.accountOutflow).toMatchObject({ direction: 'pays' });
    expect(warningReasons(paying)).toEqual(['high-fee']);
  });
});

describe('inputs and outputs', () => {
  test('blocks a duplicate outpoint', () => {
    const input = nonWitnessInput(accountWpkh.script, 100_000n);
    const approval = approve({
      hex: makePsbt({ inputs: [input, input], outputs: [payment(otherWpkh.script, 150_000n)] }),
    });
    expect(blockReasons(approval)).toEqual(['duplicate-input']);
  });

  test('blocks a taproot signature when another input has no previous output', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [
          {
            ...nonWitnessInput(accountTaproot.script, 50_000n),
            tapInternalKey: accountTaprootXOnly,
          },
          { txid: firstTxid, index: 0 },
        ],
        outputs: [payment(otherWpkh.script, 49_000n)],
      }),
      signAtIndex: 0,
    });
    expect(blockReasons(approval)).toEqual(['input-data-missing']);
  });

  test('blocks a taproot signature beside a previous transaction too short for its input', () => {
    const foreign = nonWitnessInput(otherWpkh.script, 10_000n, 1);
    const hex = makePsbt({
      inputs: [
        { ...nonWitnessInput(accountTaproot.script, 50_000n), tapInternalKey: accountTaprootXOnly },
        foreign,
      ],
      outputs: [payment(otherWpkh.script, 59_000n)],
    });
    const serializedTxid = bytesToHex(hexToBytes(foreign.txid).reverse());
    const missingOutput = hex.replace(`${serializedTxid}00000000`, `${serializedTxid}05000000`);
    const approval = approve({ hex: missingOutput });
    expect(approval.inputs[1]).toMatchObject({ txid: foreign.txid, vout: 5, prevout: null });
    expect(blockReasons(approval)).toEqual(['input-data-missing']);
  });

  test('labels a jointly controlled input shared and leaves outflow unknown', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [
          { ...nonWitnessInput(jointTree.script, 20_000n, 1), ...treeFields(jointTree) },
          nonWitnessInput(accountWpkh.script, 50_000n),
        ],
        outputs: [payment(jointTree.script, 60_000n), payment(otherWpkh.script, 9_000n)],
      }),
    });
    expect(approval.inputs.map(input => input.owner)).toEqual(['shared', 'account']);
    expect(approval.outputs.map(output => output.owner)).toEqual(['other', 'other']);
    expect(approval.totals.accountSpend).toEqual({ status: 'unknown' });
    expect(approval.totals.accountOutflow).toEqual({ status: 'unknown' });
    expect(warningReasons(approval)).toEqual([
      'unverified-amount',
      'shared-input-signature',
      'taproot-script-path',
    ]);
  });

  test('counts a key path spend with the account internal key and a tree as the account', () => {
    const tree = btc.p2tr(
      accountTaprootXOnly,
      { script: btc.p2tr_pk(otherXOnly).script },
      network,
      true
    );
    const approval = approve({
      hex: makePsbt({
        inputs: [
          { ...nonWitnessInput(tree.script, 100_000_000n), tapMerkleRoot: tree.tapMerkleRoot },
        ],
        outputs: [payment(otherWpkh.script, 99_999_000n)],
      }),
    });
    expect(approval.inputs[0]?.owner).toEqual('account');
    expect(approval.totals.accountOutflow).toEqual({
      status: 'known',
      direction: 'pays',
      sats: 100_000_000n,
    });
    expect(
      approval.state.status === 'warned' && approval.state.signable.inputsToSign[0]
    ).toMatchObject({ taprootKeyPath: true, supplyInternalKey: true });
  });

  test('lists and warns about a leaf that holds the account key in a branch', () => {
    const branchLeaf = btc.Script.encode([
      'IF',
      accountTaprootXOnly,
      'ELSE',
      otherXOnly,
      'ENDIF',
      'CHECKSIG',
    ]);
    const tree = btc.p2tr(
      otherXOnly,
      [{ script: branchLeaf }, { script: btc.p2tr_pk(otherXOnly).script }],
      network,
      true
    );
    const approval = approve({
      hex: makePsbt({
        inputs: [
          { ...nonWitnessInput(tree.script, 20_000n, 1), ...leafFields(tree) },
          nonWitnessInput(accountWpkh.script, 50_000n),
        ],
        outputs: [payment(otherWpkh.script, 69_000n)],
      }),
    });
    expect(approval.inputs[0]).toMatchObject({
      owner: 'shared',
      spend: {
        kind: 'taproot',
        keyPath: 'none',
        leaves: [{ script: { hex: bytesToHex(branchLeaf) } }],
      },
    });
    expect(warningReasons(approval)).toEqual([
      'unverified-amount',
      'shared-input-signature',
      'taproot-script-path',
    ]);
    expect(approval.state.status === 'warned' && approval.state.signable.inputsToSign).toEqual([
      expect.objectContaining({
        index: 0,
        key: 'taproot',
        taprootKeyPath: false,
        leafHashes: [bytesToHex(tapLeafHash(branchLeaf))],
      }),
      expect.objectContaining({ index: 1 }),
    ]);
  });

  test('blocks a leaf that holds the native segwit key of the account', () => {
    const nativeKeyLeaf = btc.p2tr_pk(hexToBytes(accountNativeSegwitKey).slice(1)).script;
    const tree = btc.p2tr(
      otherXOnly,
      [{ script: jointLeaf }, { script: nativeKeyLeaf }],
      network,
      true
    );
    const approval = approve({
      hex: makePsbt({
        inputs: [
          { ...nonWitnessInput(tree.script, 20_000n, 1), ...leafFields(tree) },
          nonWitnessInput(accountWpkh.script, 50_000n),
        ],
        outputs: [payment(otherWpkh.script, 69_000n)],
      }),
    });
    expect(approval.inputs[0]?.spend).toEqual(null);
    expect(blockReasons(approval)).toEqual(['inconsistent-taproot-data']);
  });

  test('ignores leaves without an account key', () => {
    const tree = btc.p2tr(
      otherXOnly,
      [{ script: btc.p2tr_pk(otherXOnly).script }, { script: new Uint8Array([0x50]) }],
      network,
      true
    );
    const approval = approve({
      hex: makePsbt({
        inputs: [
          { ...nonWitnessInput(tree.script, 20_000n, 1), ...leafFields(tree) },
          nonWitnessInput(accountWpkh.script, 50_000n),
        ],
        outputs: [payment(otherWpkh.script, 69_000n)],
      }),
    });
    expect(approval.inputs[0]?.owner).toEqual('other');
    expect(approval.state.status === 'ready' && approval.state.signable.inputsToSign).toEqual([
      expect.objectContaining({ index: 1 }),
    ]);
  });

  test('shows relative lock times of signed inputs', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [
          { ...nonWitnessInput(accountWpkh.script, 100_000n), sequence: 0x0000ffff },
          { ...witnessInput(firstTxid, otherWpkh.script, 10_000n), sequence: 0x00400010 },
        ],
        outputs: [payment(otherWpkh.script, 109_000n)],
      }),
      signAtIndex: 0,
    });
    expect(approval.inputs.map(input => input.relativeLock)).toEqual([
      { kind: 'blocks', blocks: 0xffff },
      { kind: 'time', seconds: 16 * 512 },
    ]);
    expect(approval.transaction.replacementSignal).toEqual('signals-replacement');
  });
});

describe('context and requester', () => {
  test('blocks an account network that differs from the selected network', () => {
    const mainnetAddress = btc.p2wpkh(hexToBytes(accountNativeSegwitKey)).address ?? '';
    const approval = approve(
      { hex: simplePayment },
      {
        ...context,
        bitcoinNetwork: 'mainnet',
        signingAccount: { ...context.signingAccount, address: mainnetAddress },
      }
    );
    expect(blockReasons(approval)).toEqual(['network-mismatch']);
  });

  test.each([
    ['native segwit', accountWpkh.address ?? ''],
    ['taproot', accountTaproot.address ?? ''],
  ])('accepts the %s address of the signing keys as the shown account', (_, address) => {
    const approval = approve(
      { hex: simplePayment },
      { ...context, signingAccount: { ...context.signingAccount, address } }
    );
    expect(approval.state.status).toEqual('ready');
  });

  test('blocks when the context holds no account keys', () => {
    const approval = approve({ hex: simplePayment }, { ...context, accountKeys: {} });
    expect(approval.accountAddresses).toEqual({ nativeSegwit: null, taproot: null });
    expect(blockReasons(approval)).toEqual(['account-mismatch', 'nothing-to-sign']);
  });

  test('accepts a taproot account key given without its prefix', () => {
    const xOnlyKey = bytesToHex(accountTaprootXOnly);
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [nonWitnessInput(accountTaproot.script, 20_000n)],
          outputs: [payment(otherWpkh.script, 19_000n)],
        }),
      },
      { ...context, accountKeys: { nativeSegwit: accountNativeSegwitKey, taproot: xOnlyKey } }
    );
    const { state } = approval;
    if (state.status === 'blocked') throw new Error(`blocked by ${state.reasons.join()}`);
    expect(state.status).toEqual('ready');
    expect(state.signable.inputsToSign[0]).toMatchObject({ key: 'taproot', publicKey: xOnlyKey });
  });

  test('is ready for a payment on mainnet', () => {
    const mainnetAddress = btc.p2wpkh(hexToBytes(accountNativeSegwitKey)).address ?? '';
    const approval = approve(
      { hex: simplePayment },
      {
        ...context,
        network: { id: 'mainnet', name: 'Mainnet', mode: 'mainnet' },
        bitcoinNetwork: 'mainnet',
        signingAccount: { ...context.signingAccount, address: mainnetAddress },
      }
    );
    expect(approval.inputs[0]?.prevout?.script).toMatchObject({ address: mainnetAddress });
    expect(approval.accountAddresses.nativeSegwit).toEqual(mainnetAddress);
    expect(approval.state.status).toEqual('ready');
  });

  test('blocks a requested account that differs from the signing account', () => {
    expect(blockReasons(approve({ hex: simplePayment, account: 1 }))).toEqual(['account-mismatch']);
    expect(approve({ hex: simplePayment, account: 0 }).state.status).toEqual('ready');
    expect(failure({ hex: simplePayment, account: -1 })).toEqual('invalid-request');
  });

  test('blocks a requested network that differs from the selected network', () => {
    const approval = approve({ hex: simplePayment, network: 'mainnet' });
    expect(blockReasons(approval)).toEqual(['network-mismatch']);
  });

  test('blocks descriptor signing', () => {
    const approval = approve({ hex: simplePayment, descriptor: 'wsh(pk(x))' });
    expect(blockReasons(approval)).toEqual(['descriptor-signing-unsupported']);
  });

  test('keeps every block reason with causes before their consequences', () => {
    const approval = approve(
      {
        hex: makePsbt({
          inputs: [nonWitnessInput(accountWpkh.script, 10_000n)],
          outputs: [payment(otherWpkh.script, 20_000n)],
        }),
        network: 'mainnet',
        account: 1,
        descriptor: 'wsh(pk(x))',
      },
      {
        ...context,
        requester: {
          source: 'external',
          origin: 'https://app.example',
          connection: 'not-connected',
        },
      }
    );
    expect(approval.state).toEqual({
      status: 'blocked',
      reasons: [
        'requester-not-connected',
        'network-mismatch',
        'account-mismatch',
        'descriptor-signing-unsupported',
        'outputs-exceed-inputs',
      ],
    });
  });
});

describeApprovalContract({
  name: 'bitcoin psbt',
  context,
  approve(approvalContext) {
    return createBitcoinPsbtApproval({ hex: simplePayment }, approvalContext);
  },
  otherAccountContext: {
    ...context,
    signingAccount: { ...context.signingAccount, address: otherWpkh.address ?? '' },
  },
  otherAccountReason: 'account-mismatch',
  otherNetworkContext: { ...context, network: { id: 'mainnet', name: 'Mainnet', mode: 'mainnet' } },
});

describe('failures', () => {
  test.each([
    [null, 'invalid-request'],
    ['hex', 'invalid-request'],
    [{ hex: 5 }, 'invalid-request'],
    [{ hex: simplePayment, signAtIndex: -1 }, 'invalid-request'],
    [{ hex: simplePayment, signAtIndex: [0.5] }, 'invalid-request'],
    [{ hex: simplePayment, allowedSighash: [0x04] }, 'invalid-request'],
    [{ hex: simplePayment, broadcast: 'yes' }, 'invalid-request'],
    [{ hex: '' }, 'undecodable-psbt'],
    [{ hex: 'abc' }, 'undecodable-psbt'],
    [{ hex: 'zz' }, 'undecodable-psbt'],
    [{ hex: `${simplePayment}00` }, 'undecodable-psbt'],
    [{ hex: '00'.repeat(4 * 1024 * 1024 + 1) }, 'psbt-too-large'],
  ])('rejects %#', (request, reason) => {
    expect(failure(request)).toEqual(reason);
  });

  test('rejects an impossible amount', () => {
    const hex = makePsbt({
      inputs: [witnessInput(firstTxid, accountWpkh.script, 2_100_000_000_000_001n)],
      outputs: [payment(otherWpkh.script, 1n)],
    });
    expect(failure({ hex })).toEqual('invalid-amount');
  });

  test('rejects an invalid account key', () => {
    expect(
      failure(
        { hex: simplePayment },
        { ...context, accountKeys: { nativeSegwit: `02${'ff'.repeat(32)}` } }
      )
    ).toEqual('invalid-account-key');
  });

  test('never reaches the internal error guard on mutated psbts', () => {
    const seeds = [
      simplePayment,
      makePsbt({
        inputs: [
          {
            ...witnessInput(firstTxid, soleTree.script, 20_000n),
            ...treeFields(soleTree),
            sighashType: 0x83,
          },
          witnessInput(secondTxid, accountWpkh.script, 5_000n),
        ],
        outputs: [
          payment(btc.Script.encode(['RETURN', new Uint8Array([1, 2, 3])]), 0n),
          payment(otherTaproot.script, 19_000n),
        ],
      }),
    ];
    const mutationsPerSeed = 150;
    const state = { seed: 4242 };
    function random(limit: number) {
      state.seed = (state.seed * 1103515245 + 12345) & 0x7fffffff;
      return state.seed % limit;
    }
    const mutated = seeds.flatMap(seed =>
      Array.from({ length: mutationsPerSeed }, () => {
        const bytes = hexToBytes(seed);
        Array.from({ length: 1 + random(3) }).forEach(() => {
          bytes[random(bytes.length)] = random(256);
        });
        return bytesToHex(bytes.slice(0, bytes.length - random(4)));
      })
    );
    mutated.forEach(hex => {
      [undefined, [0, 1], 3].forEach(signAtIndex => {
        expect(failure({ hex, signAtIndex, allowedSighash: [0x83] })).not.toEqual('internal-error');
      });
    });
  });
});

describe('claims the request cannot prove', () => {
  test('blocks an unproven input whose claimed script holds the account key in a leaf', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [
          nonWitnessInput(accountWpkh.script, 50_000_000n),
          { ...witnessInput(secondTxid, jointTree.script, 5_000n), ...leafFields(jointTree) },
        ],
        outputs: [payment(accountWpkh.script, 50_000_000n), payment(otherWpkh.script, 10_000n)],
      }),
      signAtIndex: [0],
    });
    expect(approval.inputs.map(input => input.owner)).toEqual(['account', 'unknown']);
    expect(blockReasons(approval)).toEqual(['unproven-account-input']);
  });

  test('hides spend when the account signs a leaf it may satisfy alone', () => {
    const verifyLeaf = btc.Script.encode([accountTaprootXOnly, 'CHECKSIGVERIFY', 'OP_1']);
    const tree = btc.p2tr(otherXOnly, { script: verifyLeaf }, network, true);
    const approval = approve({
      hex: makePsbt({
        inputs: [
          { ...nonWitnessInput(tree.script, 100_000_000n, 1), ...leafFields(tree) },
          nonWitnessInput(accountWpkh.script, 100_000n),
        ],
        outputs: [payment(otherWpkh.script, 100_090_000n)],
      }),
    });
    expect(approval.inputs.map(input => input.owner)).toEqual(['shared', 'account']);
    expect(approval.totals.accountSpend).toEqual({ status: 'unknown' });
    expect(approval.totals.accountOutflow).toEqual({ status: 'unknown' });
    expect(warningReasons(approval)).toContain('shared-input-signature');
  });

  test('blocks a segwit signature whose input data only the wallet supplied', () => {
    const previous = previousTransaction(accountWpkh.script, 100_000n, 7);
    const result = createBitcoinPsbtApproval(
      {
        hex: makePsbt({
          inputs: [{ txid: previous.txid, index: 0 }],
          outputs: [payment(otherWpkh.script, 99_000n)],
        }),
      },
      { ...context, previousTransactions: [bytesToHex(previous.raw)] }
    );
    expect(result.ok && blockReasons(result.approval)).toEqual(['input-data-missing']);
  });

  test('rejects previous transactions beyond the size limits', () => {
    const request = { hex: simplePayment };
    const oversized = '00'.repeat(4_000_001);
    expect(failure(request, { ...context, previousTransactions: [oversized] })).toEqual(
      'invalid-previous-transactions'
    );
    const large = '00'.repeat(3_000_000);
    expect(failure(request, { ...context, previousTransactions: [large, large, large] })).toEqual(
      'invalid-previous-transactions'
    );
  });
});

describe('fee bounds', () => {
  test('warns about a large fee next to an input of unbounded size', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [
          nonWitnessInput(accountWpkh.script, 100_000_000n),
          nonWitnessInput(otherTaproot.script, 546n, 1),
        ],
        outputs: [payment(otherWpkh.script, 1_000n)],
      }),
    });
    expect(approval.totals.fee).toEqual({ status: 'known', sats: 99_999_546n });
    expect(warningReasons(approval)).toContain('high-fee');
  });

  test('warns about a fee above the absolute limit at a modest rate', () => {
    const outputs = Array.from({ length: 40 }, () => payment(otherWpkh.script, 2_225_000n));
    const approval = approve({
      hex: makePsbt({ inputs: [nonWitnessInput(accountWpkh.script, 100_000_000n)], outputs }),
    });
    const { feeRate } = approval.totals;
    expect(feeRate.status === 'bounded' && feeRate.atMostSatsPerVbyte).toBeLessThan(10_000);
    expect(warningReasons(approval)).toContain('high-fee');
  });

  test('does not trust the witness size of a finalized input of another party', () => {
    function shape(foreign: InputUpdate) {
      return approve({
        hex: makePsbt({
          inputs: [nonWitnessInput(accountWpkh.script, 100_000n), foreign],
          outputs: [payment(otherWpkh.script, 150_000n)],
        }),
      }).totals.feeRate;
    }
    const foreign = nonWitnessInput(otherWpkh.script, 60_000n, 1);
    expect(shape({ ...foreign, finalScriptWitness: [new Uint8Array([0x51])] })).toEqual(
      shape(foreign)
    );
  });
});

describe('fee bounds against small witnesses', () => {
  test('bounds the rate with the smallest taproot script path spend', () => {
    const oneOpcodeTree = btc.p2tr(otherXOnly, { script: new Uint8Array([0x51]) }, network, true);
    const foreign = Array.from({ length: 12 }, (_, salt) =>
      nonWitnessInput(oneOpcodeTree.script, 10_000n, salt + 1)
    );
    const approval = approve({
      hex: makePsbt({
        inputs: [
          {
            ...nonWitnessInput(accountTaproot.script, 100_000_000n),
            tapInternalKey: accountTaprootXOnly,
          },
          ...foreign,
        ],
        outputs: [payment(otherWpkh.script, 100_120_000n - 7_850_000n)],
      }),
      signAtIndex: [0],
    });
    expect(approval.totals.fee).toEqual({ status: 'known', sats: 7_850_000n });
    const { feeRate } = approval.totals;
    expect(feeRate.status === 'bounded' && feeRate.atMostSatsPerVbyte).toBeGreaterThan(11_182);
    expect(warningReasons(approval)).toContain('high-fee');
  });

  test('hides a negative fee behind the block', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [nonWitnessInput(accountWpkh.script, 10_000n)],
        outputs: [payment(otherWpkh.script, 49_000n)],
      }),
    });
    expect(blockReasons(approval)).toEqual(['outputs-exceed-inputs']);
    expect(approval.totals.fee).toEqual({ status: 'unknown' });
  });

  test('warns when an unsigned shared input hides spend', () => {
    const approval = approve({
      hex: makePsbt({
        inputs: [
          nonWitnessInput(accountWpkh.script, 100_000n),
          { ...nonWitnessInput(jointTree.script, 20_000n, 1), ...leafFields(jointTree) },
        ],
        outputs: [payment(otherWpkh.script, 110_000n)],
      }),
      signAtIndex: [0],
    });
    expect(approval.inputs[1]?.owner).toEqual('shared');
    expect(approval.totals.accountSpend).toEqual({ status: 'unknown' });
    expect(warningReasons(approval)).toContain('unverified-amount');
  });
});

describe('signature invariant', () => {
  type Kind =
    | 'accountWpkh'
    | 'accountTaproot'
    | 'accountWrapped'
    | 'accountLeaf'
    | 'accountVerifyLeaf'
    | 'shared'
    | 'otherWpkh'
    | 'otherTaproot'
    | 'otherWrapped'
    | 'otherLegacy';
  type Claim =
    | 'proven'
    | 'supplied'
    | 'true'
    | 'lie-amount'
    | 'lie-script'
    | 'none'
    | 'substitute'
    | 'finalized';
  type WalletMode = 'complete' | 'incomplete' | 'empty';

  const verifyLeaf = btc.Script.encode([accountTaprootXOnly, 'CHECKSIGVERIFY', 'OP_1']);
  const verifyTree = btc.p2tr(otherXOnly, { script: verifyLeaf }, network, true);
  const accountWrapped = btc.p2sh(btc.p2wpkh(hexToBytes(accountNativeSegwitKey), network), network);
  const otherWrapped = btc.p2sh(btc.p2wpkh(hexToBytes(otherKey), network), network);
  const otherLegacy = btc.p2pkh(hexToBytes(otherKey), network);
  const decodedAccountWpkh = btc.OutScript.decode(accountWpkh.script);
  const accountScriptCode = btc.OutScript.encode({
    type: 'pkh',
    hash: decodedAccountWpkh.type === 'wpkh' ? decodedAccountWpkh.hash : new Uint8Array(20),
  });

  const scriptOf: Record<Kind, Uint8Array> = {
    accountWpkh: accountWpkh.script,
    accountTaproot: accountTaproot.script,
    accountWrapped: accountWrapped.script,
    accountLeaf: soleTree.script,
    accountVerifyLeaf: verifyTree.script,
    shared: jointTree.script,
    otherWpkh: otherWpkh.script,
    otherTaproot: otherTaproot.script,
    otherWrapped: otherWrapped.script,
    otherLegacy: otherLegacy.script,
  };
  const accountKinds = new Set<Kind>([
    'accountWpkh',
    'accountTaproot',
    'accountWrapped',
    'accountLeaf',
    'accountVerifyLeaf',
  ]);
  const signingKinds = new Set<Kind>([...accountKinds, 'shared']);
  const lockedScripts = new Set(
    [accountWpkh, accountTaproot, accountWrapped, soleTree, verifyTree, jointTree].map(output =>
      bytesToHex(output.script)
    )
  );
  const segwitSpendable = new Set([
    bytesToHex(accountWpkh.script),
    bytesToHex(accountWrapped.script),
  ]);
  const nativeKinds = new Set<Kind>([
    'accountWpkh',
    'accountTaproot',
    'accountLeaf',
    'accountVerifyLeaf',
    'shared',
    'otherWpkh',
    'otherTaproot',
  ]);

  const state = { seed: 4321, txid: 1 };
  function random(limit: number) {
    state.seed = (state.seed + 0x6d2b79f5) | 0;
    const mixed = Math.imul(state.seed ^ (state.seed >>> 15), 1 | state.seed);
    const scrambled = mixed ^ (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed));
    return ((scrambled ^ (scrambled >>> 14)) >>> 0) % limit;
  }
  function pick<T>(items: T[]): T {
    const item = items[random(items.length)];
    if (item === undefined) throw new Error('empty choice');
    return item;
  }

  interface TrueInput {
    id: string;
    kind: Kind;
    amount: bigint;
    sequence: number;
    raw: Uint8Array | null;
    smallestWitness: boolean;
  }

  interface ClaimedInput {
    claim: Claim;
    script: Uint8Array | null;
    amount: bigint;
    sighashType: number | null;
  }

  interface TrueOutput {
    script: Uint8Array;
    amount: bigint;
    isAccount: boolean;
  }

  interface Candidate {
    label: string;
    inputs: TrueInput[];
    outputs: TrueOutput[];
    lockTime: number;
  }

  function newTrueInput(): TrueInput {
    const kind = pick<Kind>([
      'accountWpkh',
      'accountWpkh',
      'accountTaproot',
      'accountTaproot',
      'accountLeaf',
      'accountVerifyLeaf',
      'accountWrapped',
      'shared',
      'otherWpkh',
      'otherTaproot',
      'otherWrapped',
      'otherLegacy',
    ]);
    const amount =
      random(8) === 0 ? BigInt(20_000_000 + random(200_000)) : BigInt(10_000 + random(200_000));
    const salt = state.txid;
    state.txid += 1;
    const previous = previousTransaction(scriptOf[kind], amount, salt);
    return {
      id: previous.txid,
      kind,
      amount,
      sequence: pick([0xffffffff, 0xfffffffd, 0xffffffff, 10]),
      raw: previous.raw,
      smallestWitness: random(2) === 0,
    };
  }

  const noSighash = -1;
  const sighashChoices = [noSighash, noSighash, 0x00, 0x01, 0x03, 0x81, 0x83];

  const otherClaims: Claim[] = [
    'finalized',
    'proven',
    'supplied',
    'true',
    'true',
    'true',
    'lie-amount',
    'lie-script',
    'none',
    'substitute',
  ];
  const signingClaims: Claim[] = [
    'proven',
    'proven',
    'proven',
    'proven',
    'proven',
    'proven',
    'supplied',
    'supplied',
    'supplied',
    'supplied',
    'supplied',
    'supplied',
    'true',
    'true',
    'lie-amount',
    'lie-script',
    'none',
    'substitute',
  ];

  function usesPreviousTransaction(input: TrueInput, claimed: ClaimedInput) {
    return claimed.claim === 'proven' || input.kind === 'otherLegacy';
  }

  function claimFor(input: TrueInput, choices: number[]): ClaimedInput {
    const claim = pick(signingKinds.has(input.kind) ? signingClaims : otherClaims);
    const chosen = pick(choices);
    const sighashType = signingKinds.has(input.kind) && chosen !== noSighash ? chosen : null;
    const isLegacy = input.kind === 'otherLegacy';
    const isFinalizable = claim === 'finalized' && !signingKinds.has(input.kind);
    const nonFinalClaim: Claim = claim === 'finalized' ? 'true' : claim;
    const fixedClaim: Claim = isFinalizable ? 'finalized' : nonFinalClaim;
    const effective: Claim = isLegacy && fixedClaim === 'true' ? 'proven' : fixedClaim;
    const lieScript =
      scriptOf[pick<Kind>(['otherWpkh', 'otherTaproot', 'accountWpkh', 'accountTaproot'])];
    const substitute = input.kind === 'accountWrapped' ? accountWpkh.script : scriptOf[input.kind];
    const scripts: Record<Claim, Uint8Array | null> = {
      proven: scriptOf[input.kind],
      supplied: scriptOf[input.kind],
      true: scriptOf[input.kind],
      'lie-amount': scriptOf[input.kind],
      'lie-script': lieScript,
      none: null,
      substitute,
      finalized: scriptOf[input.kind],
    };
    return {
      claim: effective,
      script: scripts[effective],
      amount: effective === 'lie-amount' ? BigInt(1_000 + random(50_000)) : input.amount,
      sighashType,
    };
  }

  function toClaimedUpdate(input: TrueInput, claimed: ClaimedInput): InputUpdate {
    const base: InputUpdate = { txid: input.id, index: 0, sequence: input.sequence };
    const sighash = claimed.sighashType === null ? {} : { sighashType: claimed.sighashType };
    if (!claimed.script) return { ...base, ...sighash };
    const isLegacy = input.kind === 'otherLegacy';
    const utxo =
      usesPreviousTransaction(input, claimed) && input.raw
        ? { nonWitnessUtxo: input.raw }
        : { witnessUtxo: { script: claimed.script, amount: claimed.amount } };
    if (claimed.claim === 'finalized')
      return isLegacy
        ? { ...base, ...utxo, finalScriptSig: new Uint8Array([0x51]) }
        : { ...base, ...utxo, finalScriptWitness: [new Uint8Array([0x51])] };
    const claimedHex = bytesToHex(claimed.script);
    const taproot =
      claimedHex === bytesToHex(accountTaproot.script)
        ? { tapInternalKey: accountTaprootXOnly }
        : {};
    const tree = [soleTree, jointTree, verifyTree].find(
      candidate => bytesToHex(candidate.script) === claimedHex
    );
    const leaves = tree ? leafFields(tree) : {};
    return { ...base, ...sighash, ...utxo, ...taproot, ...leaves };
  }

  interface PlannedSignature {
    id: string;
    key: string;
    sighashType: number;
    leafScript: Uint8Array | null;
    digest: string | null;
  }

  function digestOf(
    inputs: { id: string; script: Uint8Array; amount: bigint; sequence: number }[],
    outputs: TrueOutput[],
    lockTime: number,
    signature: Omit<PlannedSignature, 'digest'>
  ) {
    const position = inputs.findIndex(input => input.id === signature.id);
    const signed = inputs[position];
    if (!signed) return null;
    const transaction = new btc.Transaction({
      allowUnknownOutputs: true,
      allowUnknownInputs: true,
      disableScriptCheck: true,
      lockTime,
    });
    outputs.forEach(output => transaction.addOutput(payment(output.script, output.amount)));
    inputs.forEach(input =>
      transaction.addInput({
        txid: input.id,
        index: 0,
        sequence: input.sequence,
        witnessUtxo: { script: input.script, amount: input.amount },
      })
    );
    try {
      if (signature.key === 'native-segwit') {
        if (!segwitSpendable.has(bytesToHex(signed.script))) return null;
        return bytesToHex(
          transaction.preimageWitnessV0(
            position,
            accountScriptCode,
            signature.sighashType,
            signed.amount
          )
        );
      }
      const scripts = inputs.map(input => input.script);
      const amounts = inputs.map(input => input.amount);
      if (signature.leafScript)
        return bytesToHex(
          transaction.preimageWitnessV1(
            position,
            scripts,
            signature.sighashType,
            amounts,
            -1,
            signature.leafScript,
            0xc0
          )
        );
      return bytesToHex(
        transaction.preimageWitnessV1(position, scripts, signature.sighashType, amounts)
      );
    } catch {
      return null;
    }
  }

  function toTruthRows(inputs: TrueInput[]) {
    return inputs.map(input => ({
      id: input.id,
      script: scriptOf[input.kind],
      amount: input.amount,
      sequence: input.sequence,
    }));
  }

  interface View {
    approval: BitcoinPsbtApproval;
    signatures: PlannedSignature[];
    inputs: TrueInput[];
  }

  function leafScriptFor(kind: Kind, leafHashes: string[]) {
    const leaves: Partial<Record<Kind, Uint8Array>> = {
      shared: jointLeaf,
      accountVerifyLeaf: verifyLeaf,
    };
    const tree = leaves[kind] ?? soleLeaf;
    return leafHashes.includes(bytesToHex(tapLeafHash(tree))) ? tree : null;
  }

  function makeView(
    truth: TrueInput[],
    outputs: TrueOutput[],
    lockTime: number,
    choices: number[] = sighashChoices
  ): View | null {
    const claims = truth.map(input => ({ input, claimed: claimFor(input, choices) }));
    const inputs = truth;
    const walletMode = pick<WalletMode>(['complete', 'incomplete', 'empty']);
    const walletUtxos = inputs
      .filter(input => input.kind === 'accountWpkh' || input.kind === 'accountTaproot')
      .filter(() => walletMode === 'complete' || (walletMode === 'incomplete' && random(2) === 0))
      .map(input => ({
        txid: input.id,
        vout: 0,
        sats: input.amount,
        script: bytesToHex(scriptOf[input.kind]),
      }));
    const previousTransactions = claims.flatMap(({ input, claimed }) =>
      claimed.claim === 'supplied' && input.raw ? [bytesToHex(input.raw)] : []
    );
    const signAtIndex =
      random(3) === 0 ? truth.map((_, index) => index).filter(() => random(2) === 0) : [];
    const hex = makePsbt({
      inputs: claims.map(({ input, claimed }) => toClaimedUpdate(input, claimed)),
      outputs: outputs.map(output => payment(output.script, output.amount)),
      lockTime,
      psbtVersion: pick([0, 2]),
    });
    const result = createBitcoinPsbtApproval(
      {
        hex,
        allowedSighash: [0x81, 0x03, 0x83],
        ...(signAtIndex.length > 0 ? { signAtIndex } : {}),
      },
      { ...context, walletUtxos, previousTransactions }
    );
    if (!result.ok) return null;
    const { approval } = result;
    const walletIds = new Set(walletUtxos.map(utxo => utxo.txid));
    const hasUnprovenClaim = claims.some(
      ({ input, claimed }) =>
        claimed.script !== null &&
        lockedScripts.has(bytesToHex(claimed.script)) &&
        claimed.claim !== 'supplied' &&
        !usesPreviousTransaction(input, claimed) &&
        !walletIds.has(input.id)
    );
    expect(blockReasons(approval).includes('unproven-account-input')).toEqual(hasUnprovenClaim);
    if (approval.state.status === 'blocked') return null;
    const claimedRows = claims.map(({ input, claimed }) => ({
      id: input.id,
      script: claimed.script ?? new Uint8Array(),
      amount: claimed.amount,
      sequence: input.sequence,
    }));
    const signatures = approval.state.signable.inputsToSign.flatMap(signing => {
      const input = inputs[signing.index];
      if (!input) return [];
      const signature = {
        id: input.id,
        key: signing.key,
        sighashType: signing.sighashType,
        leafScript: signing.taprootKeyPath ? null : leafScriptFor(input.kind, signing.leafHashes),
      };
      return [{ ...signature, digest: digestOf(claimedRows, outputs, lockTime, signature) }];
    });
    return { approval, signatures, inputs };
  }

  function candidatesFor(truth: TrueInput[], outputs: TrueOutput[], lockTime: number) {
    const extraForeign = { ...newTrueInput(), kind: 'otherWpkh' as const };
    const extraAccount = { ...newTrueInput(), kind: 'accountWpkh' as const };
    const base: Candidate[] = [
      { label: 'truth', inputs: truth, outputs, lockTime },
      { label: 'reordered', inputs: [...truth].reverse(), outputs, lockTime },
      { label: 'add-foreign', inputs: [...truth, extraForeign], outputs, lockTime },
      { label: 'add-account', inputs: [...truth, extraAccount], outputs, lockTime },
      {
        label: 'add-output',
        inputs: truth,
        outputs: [...outputs, { script: otherWpkh.script, amount: 9_999n, isAccount: false }],
        lockTime,
      },
      {
        label: 'add-account-output',
        inputs: truth,
        outputs: [...outputs, { script: accountWpkh.script, amount: 9_999n, isAccount: true }],
        lockTime,
      },
      { label: 'lock-time', inputs: truth, outputs, lockTime: lockTime + 1 },
    ];
    const perInput = truth.flatMap((_, index) => [
      {
        label: 'drop',
        inputs: truth.filter((__, at) => at !== index),
        outputs,
        lockTime,
      },
      {
        label: 'sequence',
        inputs: truth.map((input, at) => (at === index ? { ...input, sequence: 5 } : input)),
        outputs,
        lockTime,
      },
    ]);
    const perOutput = outputs.flatMap((_, index) => [
      {
        label: 'output-amount',
        inputs: truth,
        outputs: outputs.map((output, at) =>
          at === index ? { ...output, amount: output.amount + 1_000n } : output
        ),
        lockTime,
      },
      {
        label: 'output-script',
        inputs: truth,
        outputs: outputs.map((output, at) =>
          at === index
            ? { script: otherTaproot.script, amount: output.amount, isAccount: false }
            : output
        ),
        lockTime,
      },
    ]);
    return [...base, ...perInput, ...perOutput];
  }

  function validSignatures(view: View, candidate: Candidate) {
    const rows = toTruthRows(candidate.inputs);
    return view.signatures.filter(
      signature =>
        signature.digest !== null &&
        digestOf(rows, candidate.outputs, candidate.lockTime, signature) === signature.digest
    );
  }

  function isSameTransaction(
    candidate: Candidate,
    inputs: TrueInput[],
    outputs: TrueOutput[],
    lockTime: number
  ) {
    const sameInputs =
      candidate.inputs.length === inputs.length &&
      candidate.inputs.every(
        (input, index) =>
          input.id === inputs[index]?.id && input.sequence === inputs[index]?.sequence
      );
    const sameOutputs =
      candidate.outputs.length === outputs.length &&
      candidate.outputs.every((output, index) => {
        const original = outputs[index];
        return (
          original !== undefined &&
          output.amount === original.amount &&
          bytesToHex(output.script) === bytesToHex(original.script)
        );
      });
    return sameInputs && sameOutputs && candidate.lockTime === lockTime;
  }

  function violations(
    view: View,
    candidate: Candidate,
    truthOutputs: TrueOutput[],
    lockTime: number
  ) {
    const valid = validSignatures(view, candidate);
    if (valid.length === 0) return [];
    const found: string[] = [];
    const { approval } = view;
    approval.inputs.forEach((shown, index) => {
      const amount = shown.prevout?.amount;
      const input = view.inputs[index];
      if (amount?.status !== 'known' || !input) return;
      const actual = candidate.inputs.find(candidateInput => candidateInput.id === input.id);
      if (actual && actual.amount !== amount.sats) found.push(`input-amount:${amount.source}`);
    });
    approval.inputs.forEach((shown, index) => {
      const input = view.inputs[index];
      const actual = candidate.inputs.find(candidateInput => candidateInput.id === input?.id);
      if (!actual) return;
      const isAccount = accountKinds.has(actual.kind);
      const isShared = actual.kind === 'shared' || actual.kind === 'accountVerifyLeaf';
      const labels: Record<BitcoinApprovalOwner, boolean> = {
        account: isAccount,
        shared: isShared,
        other: !isAccount && !isShared,
        unknown: true,
      };
      if (!labels[shown.owner]) found.push(`owner:${shown.owner}`);
    });
    const accountInputs = candidate.inputs.filter(input => accountKinds.has(input.kind));
    const spend = accountInputs.reduce((total, input) => total + input.amount, 0n);
    const returned = candidate.outputs
      .filter(output => output.isAccount)
      .reduce((total, output) => total + output.amount, 0n);
    const fee =
      candidate.inputs.reduce((total, input) => total + input.amount, 0n) -
      candidate.outputs.reduce((total, output) => total + output.amount, 0n);
    const { totals } = approval;
    if (totals.accountSpend.status === 'known' && totals.accountSpend.sats !== spend)
      found.push('spend');
    if (totals.accountReturn.status === 'known' && totals.accountReturn.sats !== returned)
      found.push('return');
    if (totals.accountOutflow.status === 'known') {
      const signed =
        totals.accountOutflow.direction === 'pays'
          ? totals.accountOutflow.sats
          : -totals.accountOutflow.sats;
      if (totals.accountOutflow.sats < 0n || signed !== spend - returned) found.push('outflow');
    }
    if (totals.fee.status === 'known' && totals.fee.sats !== fee) found.push('fee');
    if (totals.fee.status === 'known' && totals.fee.sats === fee) {
      const virtualBytes = Math.ceil(realWeight(candidate) / 4);
      const rate = Number(fee) / virtualBytes;
      const { feeRate } = totals;
      if (feeRate.status !== 'bounded') found.push('fee-rate-missing');
      if (feeRate.status === 'bounded' && feeRate.atLeastSatsPerVbyte > rate + 0.01)
        found.push('fee-rate-lower');
      if (feeRate.status === 'bounded' && feeRate.atMostSatsPerVbyte < rate - 0.01)
        found.push('fee-rate-upper');
      const isHigh = fee > 10_000_000n || rate > 10_000;
      const isWarned =
        approval.state.status === 'warned' && approval.state.reasons.includes('high-fee');
      const isReceiving =
        totals.accountOutflow.status === 'known' && totals.accountOutflow.direction === 'receives';
      if (isHigh && !isWarned && !isReceiving) found.push('high-fee');
    }
    const singleAnyoneCanPay = 0x83;
    const mayMove = view.signatures.some(signature => signature.sighashType === singleAnyoneCanPay);
    approval.outputs.forEach((output, index) => {
      const original = truthOutputs[index];
      if (output.commitment !== 'all-signatures' || !original) return;
      function isSameOutput(actual: TrueOutput | undefined) {
        return (
          actual !== undefined &&
          original !== undefined &&
          actual.amount === original.amount &&
          bytesToHex(actual.script) === bytesToHex(original.script)
        );
      }
      const isPresent = mayMove
        ? candidate.outputs.some(isSameOutput)
        : isSameOutput(candidate.outputs[index]);
      if (!isPresent) found.push('committed-output');
    });
    if (approval.transaction.transactionId !== null) {
      const isTruth = isSameTransaction(candidate, view.inputs, truthOutputs, lockTime);
      const isNative = candidate.inputs.every(input => nativeKinds.has(input.kind));
      if (!isTruth || !isNative) found.push(`transaction-id:${candidate.label}`);
    }
    const isLockActive =
      candidate.lockTime !== 0 && candidate.inputs.some(input => input.sequence !== 0xffffffff);
    if (approval.transaction.lockTime.kind === 'none' && isLockActive) found.push('lock-time');
    if (approval.transaction.lockTime.kind !== 'none' && candidate.lockTime !== lockTime)
      found.push('lock-time-value');
    return found.map(reason => `${reason}|${candidate.label}`);
  }

  const realWitnessBytes: Record<Kind, number> = {
    accountWpkh: 108,
    accountTaproot: 66,
    accountWrapped: 108,
    accountLeaf: 1 + 65 + 35 + 34,
    accountVerifyLeaf: 1 + 65 + 36 + 34,
    shared: 1 + 65 + 65 + 69 + 34,
    otherWpkh: 108,
    otherTaproot: 66,
    otherWrapped: 108,
    otherLegacy: 0,
  };
  const realScriptSigBytes: Partial<Record<Kind, number>> = {
    accountWrapped: 23,
    otherWrapped: 23,
    otherLegacy: 107,
  };

  function realWeight(candidate: Candidate) {
    const outputBytes = candidate.outputs.reduce(
      (total, output) => total + 8 + 1 + output.script.length,
      0
    );
    const inputBytes = candidate.inputs.reduce(
      (total, input) => total + 41 + (realScriptSigBytes[input.kind] ?? 0),
      0
    );
    const baseBytes = 4 + 1 + inputBytes + 1 + outputBytes + 4;
    const smallestTaprootWitness = 1 + 2 + 34;
    const witnessBytes = candidate.inputs.reduce(
      (total, input) =>
        total +
        (input.kind === 'otherTaproot' && input.smallestWitness
          ? smallestTaprootWitness
          : realWitnessBytes[input.kind]),
      0
    );
    const hasWitness = witnessBytes > 0;
    const legacyInputs = candidate.inputs.filter(input => realWitnessBytes[input.kind] === 0);
    return baseBytes * 4 + (hasWitness ? 2 + witnessBytes + legacyInputs.length : 0);
  }

  function generateTruth() {
    const inputs = Array.from({ length: 1 + random(4) }, newTrueInput);
    const outputs = Array.from({ length: 1 + random(4) }, (): TrueOutput => {
      const isAccount = random(3) === 0;
      const script = isAccount
        ? pick([accountWpkh.script, accountTaproot.script])
        : pick([otherWpkh.script, otherTaproot.script]);
      return { script, amount: BigInt(1_000 + random(100_000)), isAccount };
    });
    return { inputs, outputs, lockTime: pick([0, 0, 800_000]) };
  }

  const invariantTimeout = 30_000;

  function tally(found: Map<string, number>, reasons: string[]) {
    reasons.forEach(reason => found.set(reason, (found.get(reason) ?? 0) + 1));
  }

  test(
    'holds every exact value in every transaction a signature verifies in',
    () => {
      const found = new Map<string, number>();
      const counts = { views: 0, exactOutflows: 0 };
      Array.from({ length: 1_500 }).forEach(() => {
        const truth = generateTruth();
        const view = makeView(truth.inputs, truth.outputs, truth.lockTime);
        if (!view) return;
        counts.views += 1;
        if (view.approval.totals.accountOutflow.status === 'known') counts.exactOutflows += 1;
        candidatesFor(view.inputs, truth.outputs, truth.lockTime).forEach(candidate =>
          tally(found, violations(view, candidate, truth.outputs, truth.lockTime))
        );
      });
      expect([...found.entries()]).toEqual([]);
      expect(counts.views).toBeGreaterThan(200);
      expect(counts.exactOutflows).toBeGreaterThan(20);
    },
    invariantTimeout
  );

  test(
    'holds exact values when signatures from two requests are combined',
    () => {
      const found = new Map<string, number>();
      const counts = { combined: 0 };
      Array.from({ length: 1_000 }).forEach(() => {
        const truth = generateTruth();
        const first = makeView(truth.inputs, truth.outputs, truth.lockTime);
        const second = makeView(truth.inputs, truth.outputs, truth.lockTime);
        if (!first || !second) return;
        const realTransaction: Candidate = {
          label: 'truth',
          inputs: truth.inputs,
          outputs: truth.outputs,
          lockTime: truth.lockTime,
        };
        const views = [first, second].filter(
          view => validSignatures(view, realTransaction).length > 0
        );
        if (views.length === 2) counts.combined += 1;
        views.forEach(view =>
          tally(found, violations(view, realTransaction, truth.outputs, truth.lockTime))
        );
      });
      expect([...found.entries()]).toEqual([]);
      expect(counts.combined).toBeGreaterThan(20);
    },
    invariantTimeout
  );

  test(
    'holds exact values when anyone-can-pay signatures are merged into a third transaction',
    () => {
      const found = new Map<string, number>();
      const counts = { merged: 0, views: 0 };
      const anyoneCanPay = [0x81, 0x83];
      Array.from({ length: 1_500 }).forEach(() => {
        const left = generateTruth();
        const right = generateTruth();
        const first = makeView(left.inputs, left.outputs, 0, anyoneCanPay);
        const second = makeView(right.inputs, right.outputs, 0, anyoneCanPay);
        if (!first || !second) return;
        const merged: Candidate = {
          label: 'merged',
          inputs: [...left.inputs, ...right.inputs],
          outputs: [...left.outputs, ...right.outputs],
          lockTime: 0,
        };
        const views = [
          { view: first, outputs: left.outputs },
          { view: second, outputs: right.outputs },
        ].filter(({ view }) => validSignatures(view, merged).length > 0);
        if (views.length === 2) counts.merged += 1;
        counts.views += views.length;
        views.forEach(({ view, outputs }) => tally(found, violations(view, merged, outputs, 0)));
      });
      expect([...found.entries()]).toEqual([]);
      expect(counts.merged).toBeGreaterThan(5);
      expect(counts.views).toBeGreaterThan(100);
    },
    invariantTimeout
  );
});
