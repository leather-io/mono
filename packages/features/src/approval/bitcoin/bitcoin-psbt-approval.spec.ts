import * as btc from '@scure/btc-signer';
import { bytesToHex, hexToBytes } from '@stacks/common';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { describeApprovalContract } from '../approval-contract.test-utils';
import { createBitcoinPsbtApproval } from './bitcoin-psbt-approval';
import {
  type CaseDraft,
  type GeneratedCase,
  accountNativeSegwitKey,
  accountWpkh,
  allSighashTypes,
  blockReasons,
  buildCase,
  context,
  expectedDisplay,
  firstTxid,
  generousReferenceFeeRate,
  hasTruncatedOutput,
  makePsbt,
  nonWitnessInput,
  otherWpkh,
  payment,
  plainSetting,
  psbtDrafts,
  readingOf,
  shownOutputScripts,
  walletUtxo,
  warningReasons,
  witnessInput,
} from './bitcoin-psbt-approval.test-utils';
import type {
  BitcoinPsbtApproval,
  BitcoinPsbtApprovalContext,
  BitcoinPsbtApprovalFailure,
  BitcoinPsbtApprovalResult,
} from './bitcoin-psbt-approval.types';

function approve(request: unknown, approvalContext = context) {
  const result = createBitcoinPsbtApproval(request, approvalContext);
  if (!result.ok) throw new Error(`expected an approval, got ${result.reason}`);
  return result.approval;
}

function failure(request: unknown, approvalContext = context) {
  const result = createBitcoinPsbtApproval(request, approvalContext);
  return result.ok ? null : result.reason;
}

const simplePayment = makePsbt({
  inputs: [nonWitnessInput(accountWpkh.script, 100_000n)],
  outputs: [payment(otherWpkh.script, 60_000n), payment(accountWpkh.script, 39_000n)],
});

describe('main flows', () => {
  test('a verified payment is ready and binds the exact psbt and the inputs to sign', () => {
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

  test('a payment on mainnet is ready', () => {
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
    expect(approval.inputs[0]?.prevout?.script).toMatchObject({
      status: 'proven',
      script: { address: mainnetAddress },
    });
    expect(approval.accountAddresses.nativeSegwit).toEqual(mainnetAddress);
    expect(approval.state.status).toEqual('ready');
  });

  test('an input known only from the request shows its script as claimed and no spend', () => {
    const psbt = makePsbt({
      inputs: [
        nonWitnessInput(accountWpkh.script, 100_000n),
        witnessInput(firstTxid, accountWpkh.script, 50_000n),
      ],
      outputs: [payment(otherWpkh.script, 149_000n)],
    });
    const [proven, claimed] = approve({ hex: psbt, signAtIndex: [0] }).inputs;
    const script = { kind: 'address', type: 'p2wpkh', address: accountWpkh.address };
    expect(proven).toMatchObject({
      owner: 'account',
      prevout: { script: { status: 'proven', script } },
      spend: { kind: 'native-segwit' },
    });
    expect(claimed).toMatchObject({
      owner: 'unknown',
      prevout: { script: { status: 'unproven', claimed: script }, amount: { status: 'unknown' } },
      spend: null,
    });
  });
});

describe('fee limits', () => {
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
    [{ hex: 5 }, 'invalid-request'],
    [{ hex: simplePayment, signAtIndex: -1 }, 'invalid-request'],
    [{ hex: simplePayment, signAtIndex: [0.5] }, 'invalid-request'],
    [{ hex: simplePayment, allowedSighash: [0x04] }, 'invalid-request'],
    [{ hex: simplePayment, broadcast: 'yes' }, 'invalid-request'],
    [{ hex: 'abc' }, 'undecodable-psbt'],
    [{ hex: '00'.repeat(4 * 1024 * 1024 + 1) }, 'psbt-too-large'],
  ])('rejects %#', (request, reason) => {
    expect(failure(request)).toEqual(reason);
  });

  test('rejects an invalid account key', () => {
    expect(
      failure(
        { hex: simplePayment },
        { ...context, accountKeys: { nativeSegwit: `02${'ff'.repeat(32)}` } }
      )
    ).toEqual('invalid-account-key');
  });

  test('accepts a wallet utxo listed twice and rejects malformed or conflicting ones', () => {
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
    const malformed = { txid: 'zz', vout: 0, sats: 1n, script: '' };
    expect(failure(request, { ...context, walletUtxos: [malformed] })).toEqual(
      'invalid-wallet-utxos'
    );
  });
});

describe('generated requests', () => {
  const propertyTimeout = 30_000;
  const typedFailures: Record<BitcoinPsbtApprovalFailure, boolean> = {
    'undecodable-psbt': true,
    'psbt-too-large': true,
    'invalid-account-key': true,
    'psbt-too-complex': true,
    'conflicting-lock-time': true,
    'invalid-previous-transactions': true,
    'invalid-request': true,
    'empty-transaction': true,
    'invalid-amount': true,
    'invalid-wallet-utxos': true,
    'internal-error': false,
  };

  function forEachCase(
    check: (generated: GeneratedCase, result: BitcoinPsbtApprovalResult) => void,
    drafts = psbtDrafts(),
    numRuns = 100
  ) {
    fc.assert(
      fc.property(drafts, draft => {
        const generated = buildCase(draft);
        check(generated, createBitcoinPsbtApproval(generated.request, generated.context));
      }),
      { numRuns }
    );
  }

  function forEachApproval(
    check: (approval: BitcoinPsbtApproval, generated: GeneratedCase) => void,
    drafts = psbtDrafts(),
    numRuns = 100
  ) {
    function checkApproval(generated: GeneratedCase, result: BitcoinPsbtApprovalResult) {
      if (!result.ok) throw new Error(`expected an approval, got ${result.reason}`);
      check(result.approval, generated);
    }
    forEachCase(checkApproval, drafts, numRuns);
  }

  function expectTyped(result: BitcoinPsbtApprovalResult) {
    if (result.ok) expect(['ready', 'warned', 'blocked']).toContain(result.approval.state.status);
    else expect(typedFailures[result.reason]).toEqual(true);
  }

  test(
    'never throw and always give a typed result',
    () => {
      const changes = fc.array(fc.tuple(fc.nat(), fc.nat({ max: 255 })), {
        minLength: 1,
        maxLength: 3,
      });
      fc.assert(
        fc.property(psbtDrafts(), changes, fc.nat({ max: 3 }), (draft, changed, cut) => {
          const generated = buildCase(draft);
          const bytes = hexToBytes(generated.psbtHex);
          changed.forEach(([position, value]) => {
            bytes[position % bytes.length] = value;
          });
          const hex = bytesToHex(bytes.slice(0, bytes.length - cut));
          expectTyped(createBitcoinPsbtApproval({ ...generated.request, hex }, generated.context));
        })
      );
      fc.assert(
        fc.property(fc.anything(), fc.anything(), (request, hex) => {
          expectTyped(createBitcoinPsbtApproval(request, context));
          expectTyped(createBitcoinPsbtApproval({ hex }, context));
        })
      );
    },
    propertyTimeout
  );

  function plainSpends(
    setting: CaseDraft['setting'],
    outputs: CaseDraft['outputs'] = [{ kind: 'otherWpkh', amount: 1n }]
  ) {
    return psbtDrafts().map(
      (draft): CaseDraft => ({
        ...draft,
        setting,
        signAtIndex: 'omitted',
        allowedSighash: undefined,
        outputs,
        inputs: draft.inputs.map(input => ({
          ...input,
          kind: 'accountWpkh',
          claim: 'proven',
          status: 'unsigned',
          sighashType: null,
          inWallet: true,
          asked: true,
        })),
      })
    );
  }

  test(
    'pass the refusals, cautions, plan and totals of the reader through unchanged',
    () => {
      function expectPassedThrough(approval: BitcoinPsbtApproval, generated: GeneratedCase) {
        const reading = readingOf(generated);
        const requesterReasons = generated.isConnected ? [] : ['requester-not-connected'];
        expect([...blockReasons(approval)].sort()).toEqual(
          [...reading.refusals, ...requesterReasons].sort()
        );
        expect(approval.totals).toEqual(reading.totals);
        expect(approval.broadcast).toEqual(generated.broadcast);
        if (approval.state.status === 'blocked') return;
        expect(approval.state.signable).toEqual({
          psbtHex: generated.psbtHex,
          inputsToSign: reading.signable?.inputsToSign,
          broadcast: generated.broadcast,
        });
        const truncationReasons = hasTruncatedOutput(generated) ? ['truncated-value'] : [];
        const warnings = warningReasons(approval).filter(reason => reason !== 'high-fee');
        expect(warnings.sort()).toEqual([...reading.cautions, ...truncationReasons].sort());
        if (reading.totals.fee.status !== 'known')
          expect(warningReasons(approval)).not.toContain('high-fee');
      }
      forEachApproval(expectPassedThrough, psbtDrafts(), 400);
      forEachApproval(expectPassedThrough, plainSpends({ ...plainSetting, broadcast: true }), 10);
      const longDataFirst: CaseDraft['outputs'] = [
        { kind: 'longData', amount: 0n },
        { kind: 'otherWpkh', amount: 1n },
      ];
      forEachApproval(expectPassedThrough, plainSpends(plainSetting, longDataFirst), 10);
    },
    propertyTimeout
  );

  test(
    'show each input, each output and the transaction as the planned signatures bind them',
    () => {
      function expectDisplay(approval: BitcoinPsbtApproval, generated: GeneratedCase) {
        const expected = expectedDisplay(generated, readingOf(generated));
        const { transaction } = approval;
        expect(
          approval.inputs.map(input => ({
            txid: input.txid,
            vout: input.vout,
            sequence: input.sequence,
            psbtStatus: input.psbtStatus,
            owner: input.owner,
            amount: input.prevout?.amount ?? null,
            scriptStatus: input.prevout?.script.status ?? null,
            hasSpend: input.spend !== null,
            willSign: input.signing.status === 'will-sign',
            relativeLock: input.relativeLock,
          }))
        ).toEqual(expected.inputs);
        expect(
          approval.outputs.map(output => ({
            amount: output.amount,
            owner: output.owner,
            commitment: output.commitment,
          }))
        ).toEqual(expected.outputs);
        generated.outputs.forEach((output, index) => {
          const shown = shownOutputScripts.get(output.script);
          if (shown) expect(approval.outputs[index]?.script).toEqual(shown);
        });
        expect({
          version: transaction.version,
          lockTime: transaction.lockTime.kind,
          replacementSignal: transaction.replacementSignal,
          hasTransactionId: transaction.transactionId !== null,
        }).toEqual(expected.transaction);
      }
      forEachApproval(expectDisplay, psbtDrafts(), 400);
      forEachApproval(expectDisplay, psbtDrafts(fc.constantFrom(null, ...allSighashTypes)), 200);
    },
    propertyTimeout
  );

  test('do not depend on the order, repetition or letter case of the wallet data', () => {
    fc.assert(
      fc.property(psbtDrafts(), fc.gen(), (draft, gen) => {
        const generated = buildCase(draft);
        const { walletUtxos, previousTransactions = [], accountKeys } = generated.context;
        const utxos = [...walletUtxos, ...walletUtxos];
        const transactions = [...previousTransactions, ...previousTransactions];
        const varied: BitcoinPsbtApprovalContext = {
          ...generated.context,
          accountKeys: {
            nativeSegwit: accountKeys.nativeSegwit?.toUpperCase(),
            taproot: accountKeys.taproot?.toUpperCase(),
          },
          walletUtxos: gen(fc.shuffledSubarray, utxos, { minLength: utxos.length }).map(utxo => ({
            ...utxo,
            txid: utxo.txid.toUpperCase(),
            script: utxo.script.toUpperCase(),
          })),
          previousTransactions: gen(fc.shuffledSubarray, transactions, {
            minLength: transactions.length,
          }).map(transaction => transaction.toUpperCase()),
        };
        expect(createBitcoinPsbtApproval(generated.request, varied)).toEqual(
          createBitcoinPsbtApproval(generated.request, generated.context)
        );
      })
    );
  });

  test('do not change when the context changes after the call', () => {
    fc.assert(
      fc.property(psbtDrafts(), draft => {
        const generated = buildCase(draft);
        const changing = structuredClone(generated.context);
        const result = createBitcoinPsbtApproval(generated.request, changing);
        const resultBeforeChange = structuredClone(result);
        changing.walletUtxos.forEach(utxo => {
          utxo.sats += 1n;
          utxo.script = '';
        });
        changing.walletUtxos.length = 0;
        changing.previousTransactions?.push('00');
        changing.accountKeys.nativeSegwit = undefined;
        changing.signingAccount.address = '';
        changing.signingAccount.signer = 'ledger';
        changing.network.id = 'mainnet';
        changing.bitcoinNetwork = 'mainnet';
        changing.requester = { source: 'internal' };
        changing.referenceFeeRate = 0.001;
        expect(result).toEqual(resultBeforeChange);
      })
    );
  });
});
