import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import {
  accountTaproot,
  accountWpkh,
  otherWpkh,
  otherXOnly,
} from './psbt-approval-facts.test-utils';
import { readPsbtForApproval } from './psbt-approval-reading';
import {
  type CaseDraft,
  type GeneratedCase,
  accountNativeSegwitKey,
  allSighashTypes,
  buildCase,
  candidatesFor,
  committedReturn,
  context,
  expectedOutcome,
  expectedSigning,
  firstTxid,
  isAsked,
  makePsbt,
  nonWitnessInput,
  payment,
  plainSetting,
  psbtDrafts,
  toSignatureView,
  validSignatures,
  violations,
  walletUtxo,
  witnessInput,
} from './psbt-approval-reading.test-utils';
import type {
  PsbtApprovalReading,
  PsbtApprovalReadingContext,
  PsbtApprovalReadingFailure,
  PsbtApprovalReadingResult,
} from './psbt-approval-reading.types';

function read(psbt: Uint8Array, readingContext = context) {
  const result = readPsbtForApproval(psbt, readingContext);
  if (!result.ok) throw new Error(`expected a reading, got ${result.reason}`);
  return result.reading;
}

function failure(psbt: Uint8Array, readingContext = context) {
  const result = readPsbtForApproval(psbt, readingContext);
  return result.ok ? null : result.reason;
}

const simplePayment = makePsbt({
  inputs: [nonWitnessInput(accountWpkh.script, 100_000n)],
  outputs: [payment(otherWpkh.script, 60_000n), payment(accountWpkh.script, 39_000n)],
});

describe('main flows', () => {
  test('a verified payment has no refusals and lists the inputs to sign', () => {
    const reading = read(simplePayment);
    expect(reading.refusals).toEqual([]);
    expect(reading.cautions).toEqual([]);
    expect(reading.signable).toEqual({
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
    });
  });

  test.each([0, 2])('a message signing transaction of version %d is refused', version => {
    const reading = read(
      makePsbt({
        version,
        inputs: [witnessInput(firstTxid, accountWpkh.script, 0n)],
        outputs: [payment(new Uint8Array([0x6a]), 0n)],
      }),
      { ...context, walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 0n)] }
    );
    expect(reading.refusals).toEqual(['message-signing-transaction']);
  });
});

describe('hand-built psbts', () => {
  test('refuses a duplicate outpoint', () => {
    const input = nonWitnessInput(accountWpkh.script, 100_000n);
    const reading = read(
      makePsbt({ inputs: [input, input], outputs: [payment(otherWpkh.script, 150_000n)] })
    );
    expect(reading.refusals).toEqual(['duplicate-input']);
  });

  test('refuses a redeem script on a native segwit input', () => {
    const reading = read(
      makePsbt({
        inputs: [
          {
            ...witnessInput(firstTxid, accountWpkh.script, 10_000n),
            redeemScript: otherWpkh.script,
          },
        ],
        outputs: [payment(otherWpkh.script, 9_000n)],
      }),
      { ...context, walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 10_000n)] }
    );
    expect(reading.refusals).toEqual(['inconsistent-input-scripts']);
  });

  test('shows what a single anyone-can-pay signature gives and is sure to get back', () => {
    const singleAnyoneCanPay = 0x83;
    const reading = read(
      makePsbt({
        inputs: [
          {
            ...witnessInput(firstTxid, accountWpkh.script, 100_000n),
            sighashType: singleAnyoneCanPay,
          },
        ],
        outputs: [payment(accountWpkh.script, 546n), payment(accountWpkh.script, 99_000n)],
      }),
      {
        ...context,
        walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 100_000n)],
        allowedSighash: [singleAnyoneCanPay],
      }
    );
    expect(reading.refusals).toEqual([]);
    expect(reading.cautions).toEqual(['sighash-single', 'sighash-anyone-can-pay']);
    expect(reading.totals).toMatchObject({
      accountSpend: { status: 'unknown' },
      accountReturn: { status: 'unknown' },
      accountOutflow: { status: 'unknown' },
      signedSpend: { status: 'known', sats: 100_000n },
      guaranteedReturn: { status: 'known', sats: 546n },
    });
  });

  test('counts every account output as sure once a signature commits to all outputs', () => {
    const reading = read(simplePayment);
    expect(reading.totals).toMatchObject({
      signedSpend: { status: 'known', sats: 100_000n },
      guaranteedReturn: { status: 'known', sats: 39_000n },
    });
  });

  test.each([
    {
      name: 'all outputs when every signature commits to all',
      sighashTypes: [0x01, 0x01],
      sats: 60_546n,
    },
    {
      name: 'the same-index output of a single anyone-can-pay signature beside an all signature',
      sighashTypes: [0x01, 0x83],
      sats: 546n,
    },
    {
      name: 'the same-index output of a single signature beside an all signature',
      sighashTypes: [0x01, 0x03],
      sats: 546n,
    },
    {
      name: 'the same-index output of a single signature before an all signature',
      sighashTypes: [0x83, 0x01],
      sats: 60_000n,
    },
    {
      name: 'the same-index output of a lone single signature',
      sighashTypes: [0x03],
      sats: 60_000n,
    },
    {
      name: 'the same-index output of a lone single anyone-can-pay signature',
      sighashTypes: [0x83],
      sats: 60_000n,
    },
    {
      name: 'nothing when single signatures commit to different outputs',
      sighashTypes: [0x03, 0x03],
      sats: 0n,
    },
    {
      name: 'nothing when single anyone-can-pay signatures commit to different outputs',
      sighashTypes: [0x83, 0x83],
      sats: 0n,
    },
    {
      name: 'nothing when the single output belongs to someone else',
      sighashTypes: [0x01, 0x01, 0x83],
      sats: 0n,
    },
    {
      name: 'nothing when a signature commits to no outputs',
      sighashTypes: [0x01, 0x02],
      sats: 0n,
    },
    {
      name: 'nothing when an anyone-can-pay signature commits to no outputs',
      sighashTypes: [0x82, 0x01],
      sats: 0n,
    },
  ])('counts as sure to return $name', ({ sighashTypes, sats }) => {
    const amount = 100_000n;
    const txids = [firstTxid, 'bb'.repeat(32), 'cc'.repeat(32)].slice(0, sighashTypes.length);
    const reading = read(
      makePsbt({
        inputs: txids.map((txid, index) => ({
          ...witnessInput(txid, accountWpkh.script, amount),
          sighashType: sighashTypes[index],
        })),
        outputs: [
          payment(accountWpkh.script, 60_000n),
          payment(accountTaproot.script, 546n),
          payment(otherWpkh.script, 1_000n),
        ],
      }),
      {
        ...context,
        walletUtxos: txids.map(txid => walletUtxo(txid, accountWpkh.script, amount)),
        allowedSighash: allSighashTypes,
      }
    );
    expect(reading.totals).toMatchObject({
      signedSpend: { status: 'known', sats: amount * BigInt(txids.length) },
      guaranteedReturn: { status: 'known', sats },
    });
  });

  test('gives no sign index refusal for an input with inconsistent taproot data', () => {
    const reading = read(
      makePsbt({
        inputs: [
          nonWitnessInput(accountWpkh.script, 50_000n),
          {
            ...witnessInput(firstTxid, accountTaproot.script, 20_000n),
            tapInternalKey: otherXOnly,
          },
        ],
        outputs: [payment(otherWpkh.script, 69_000n)],
      }),
      { ...context, signAtIndex: [0, 1] }
    );
    expect(reading.refusals).toEqual(['inconsistent-taproot-data']);
  });
});

describe('failures', () => {
  test('rejects an impossible amount', () => {
    const psbt = makePsbt({
      inputs: [witnessInput(firstTxid, accountWpkh.script, 2_100_000_000_000_001n)],
      outputs: [payment(otherWpkh.script, 1n)],
    });
    expect(failure(psbt)).toEqual('invalid-amount');
  });

  test('rejects a transaction without inputs or without outputs', () => {
    const input = nonWitnessInput(accountWpkh.script, 100_000n);
    expect(failure(makePsbt({ inputs: [input], outputs: [] }))).toEqual('empty-transaction');
    expect(failure(makePsbt({ inputs: [], outputs: [payment(otherWpkh.script, 1n)] }))).toEqual(
      'empty-transaction'
    );
  });

  test('rejects an invalid account key', () => {
    const invalidKey = new Uint8Array(33).fill(0xff);
    invalidKey[0] = 0x02;
    expect(
      failure(simplePayment, {
        ...context,
        accountKeys: { nativeSegwit: invalidKey, taproot: null },
      })
    ).toEqual('invalid-account-key');
  });

  test('fails without throwing when the context cannot be read', () => {
    const unreadable: PsbtApprovalReadingContext = {
      ...context,
      get walletUtxos(): PsbtApprovalReadingContext['walletUtxos'] {
        throw new Error('read');
      },
    };
    expect(failure(simplePayment, unreadable)).toEqual('internal-error');
  });
});

describe('generated psbts', () => {
  const propertyTimeout = 30_000;
  const typedFailures: Record<PsbtApprovalReadingFailure, boolean> = {
    'undecodable-psbt': true,
    'psbt-too-large': true,
    'invalid-account-key': true,
    'psbt-too-complex': true,
    'conflicting-lock-time': true,
    'invalid-previous-transactions': true,
    'empty-transaction': true,
    'invalid-amount': true,
    'internal-error': false,
  };

  function forEachCase(
    check: (generated: GeneratedCase, result: PsbtApprovalReadingResult) => void,
    drafts = psbtDrafts(),
    numRuns = 100
  ) {
    fc.assert(
      fc.property(drafts, draft => {
        const generated = buildCase(draft);
        check(generated, readPsbtForApproval(generated.psbt, generated.context));
      }),
      { numRuns }
    );
  }

  function forEachReading(
    check: (reading: PsbtApprovalReading, generated: GeneratedCase) => void,
    drafts = psbtDrafts(),
    numRuns = 100
  ) {
    function checkReading(generated: GeneratedCase, result: PsbtApprovalReadingResult) {
      if (!result.ok) throw new Error(`expected a reading, got ${result.reason}`);
      check(result.reading, generated);
    }
    forEachCase(checkReading, drafts, numRuns);
  }

  function expectTyped(result: PsbtApprovalReadingResult) {
    if (result.ok)
      expect(result.reading.signable === null).toEqual(result.reading.refusals.length > 0);
    else expect(typedFailures[result.reason]).toEqual(true);
  }

  function plannedIndexes(reading: PsbtApprovalReading) {
    return reading.binding.planned.map(input => input.index);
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
          const bytes = Uint8Array.from(generated.psbt);
          changed.forEach(([position, value]) => {
            bytes[position % bytes.length] = value;
          });
          const psbt = bytes.slice(0, bytes.length - cut);
          expectTyped(readPsbtForApproval(psbt, generated.context));
        })
      );
    },
    propertyTimeout
  );

  test('sign only unfinalized inputs of the account with the key of their script', () => {
    forEachReading(({ signable }, generated) => {
      fc.pre(signable !== null);
      signable.inputsToSign.forEach(signing => {
        const input = generated.inputs[signing.index];
        expect(input?.status).not.toEqual('finalized');
        expect(signing).toEqual({ index: signing.index, ...(input && expectedSigning(input)) });
      });
    });
  });

  function plainSpends(
    signAtIndex: CaseDraft['signAtIndex'],
    firstClaim: CaseDraft['inputs'][number]['claim'],
    setting = plainSetting
  ) {
    return psbtDrafts().map(
      (draft): CaseDraft => ({
        ...draft,
        setting,
        signAtIndex,
        allowedSighash: undefined,
        outputs: [{ kind: 'otherWpkh', amount: 1n }],
        inputs: draft.inputs.map((input, index) => ({
          ...input,
          kind: 'accountWpkh',
          claim: index === 0 ? firstClaim : 'proven',
          status: 'unsigned',
          sighashType: null,
          inWallet: true,
          asked: true,
        })),
      })
    );
  }

  test('list the planned inputs in order', () => {
    function expectPlan(reading: PsbtApprovalReading, generated: GeneratedCase) {
      if (reading.signable === null) return;
      const indexes = reading.signable.inputsToSign.map(signing => signing.index);
      expect(indexes).toEqual(plannedIndexes(reading));
      expect(indexes).toEqual([...new Set(indexes)].sort((left, right) => left - right));
      expect(indexes.every(index => isAsked(generated, index))).toEqual(true);
    }
    forEachReading(expectPlan, psbtDrafts(), 300);
    forEachReading(expectPlan, plainSpends('reversed', 'proven'), 30);
    forEachReading(
      expectPlan,
      plainSpends('omitted', 'proven', { ...plainSetting, broadcast: true }),
      10
    );
  });

  test(
    'give exactly the refusals, cautions, plan, owners, amounts and totals the case was built for',
    () => {
      function expectOutcome(reading: PsbtApprovalReading, generated: GeneratedCase) {
        const expected = expectedOutcome(generated);
        const { totals } = reading;
        const planned = new Set(plannedIndexes(reading));
        expect(reading.signable === null).toEqual(expected.isRefused);
        expect([...reading.refusals].sort()).toEqual(expected.refusals);
        expect([...reading.cautions].sort()).toEqual(expected.cautions);
        expect(reading.binding).toMatchObject(expected.binding);
        expect(
          reading.inputFacts.map((fact, index) => ({
            owner: fact.owner,
            amount: fact.reading.prevout ? fact.amount : null,
            willSign: planned.has(index),
          }))
        ).toEqual(expected.inputs);
        expect({
          accountSpend: totals.accountSpend,
          accountReturn: totals.accountReturn,
          accountOutflow: totals.accountOutflow,
          fee: totals.fee,
        }).toEqual(expected.totals);
      }
      forEachReading(expectOutcome, psbtDrafts(), 400);
      forEachReading(expectOutcome, plainSpends('omitted', 'none'), 30);
      forEachReading(expectOutcome, psbtDrafts(fc.constantFrom(null, ...allSighashTypes)), 200);
    },
    propertyTimeout
  );

  test('never show a sure return above what any one planned signature commits to', () => {
    function expectSureReturn(reading: PsbtApprovalReading, generated: GeneratedCase) {
      const { guaranteedReturn } = reading.totals;
      const planned = plannedIndexes(reading);
      expect(guaranteedReturn.status === 'known').toEqual(planned.length > 0);
      if (guaranteedReturn.status !== 'known') return;
      const committed = planned.map(index => committedReturn(generated, index));
      expect(committed.filter(sats => sats < guaranteedReturn.sats)).toEqual([]);
    }
    forEachReading(expectSureReturn, psbtDrafts(), 300);
    forEachReading(expectSureReturn, psbtDrafts(fc.constantFrom(null, ...allSighashTypes)), 300);
  });

  test('do not depend on the order or repetition of the wallet data', () => {
    fc.assert(
      fc.property(psbtDrafts(), fc.gen(), (draft, gen) => {
        const generated = buildCase(draft);
        const { walletUtxos, previousTransactions = [] } = generated.context;
        const utxos = [...walletUtxos, ...walletUtxos];
        const transactions = [...previousTransactions, ...previousTransactions];
        const varied: PsbtApprovalReadingContext = {
          ...generated.context,
          walletUtxos: gen(fc.shuffledSubarray, utxos, { minLength: utxos.length }),
          previousTransactions: gen(fc.shuffledSubarray, transactions, {
            minLength: transactions.length,
          }),
        };
        expect(readPsbtForApproval(generated.psbt, varied)).toEqual(
          readPsbtForApproval(generated.psbt, generated.context)
        );
      })
    );
  });
});

describe('signature invariant', () => {
  const invariantTimeout = 30_000;
  const usualSighashTypes = fc.constantFrom(null, 0x00, 0x01, 0x03, 0x81, 0x83);

  function signingDrafts(sighashTypes: fc.Arbitrary<number | null> = usualSighashTypes) {
    return psbtDrafts(sighashTypes).map(
      (draft): CaseDraft => ({ ...draft, allowedSighash: allSighashTypes, setting: plainSetting })
    );
  }

  function withCoinsOf(draft: CaseDraft, { inputs, outputs, lockTime }: CaseDraft): CaseDraft {
    return {
      ...draft,
      outputs,
      lockTime,
      inputs: inputs.map(({ kind, amount, sequence, smallestWitness }, index) => ({
        ...(draft.inputs[index % draft.inputs.length] ?? inputs[index]),
        kind,
        amount,
        sequence,
        smallestWitness,
      })),
    };
  }

  test(
    'holds every exact value in every transaction a signature verifies in',
    () => {
      fc.assert(
        fc.property(signingDrafts(), draft => {
          const view = toSignatureView(buildCase(draft));
          fc.pre(view !== null);
          candidatesFor(view.generated).forEach(candidate =>
            expect(violations(view, candidate)).toEqual([])
          );
        }),
        { numRuns: 250 }
      );
    },
    invariantTimeout
  );

  test(
    'holds exact values when signatures from two requests are combined',
    () => {
      fc.assert(
        fc.property(signingDrafts(), signingDrafts(), (firstDraft, secondDraft) => {
          const first = toSignatureView(buildCase(firstDraft));
          fc.pre(first !== null);
          const second = toSignatureView(buildCase(withCoinsOf(secondDraft, firstDraft)));
          fc.pre(second !== null);
          const realTransaction = { label: 'truth', ...first.generated };
          const views = [first, second];
          fc.pre(views.every(view => validSignatures(view, realTransaction).length > 0));
          views.forEach(view => expect(violations(view, realTransaction)).toEqual([]));
        }),
        { numRuns: 40 }
      );
    },
    invariantTimeout
  );

  test(
    'holds exact values when anyone-can-pay signatures are merged into a third transaction',
    () => {
      const listings = signingDrafts(fc.constantFrom(0x81, 0x83)).map(draft => ({
        ...draft,
        lockTime: 0,
      }));
      const rightSalt = 10;
      fc.assert(
        fc.property(listings, listings, (leftDraft, rightDraft) => {
          const left = toSignatureView(buildCase(leftDraft));
          fc.pre(left !== null);
          const right = toSignatureView(buildCase(rightDraft, rightSalt));
          fc.pre(right !== null);
          const merged = {
            label: 'merged',
            inputs: [...left.generated.inputs, ...right.generated.inputs],
            outputs: [...left.generated.outputs, ...right.generated.outputs],
            lockTime: 0,
          };
          const views = [left, right].filter(view => validSignatures(view, merged).length > 0);
          fc.pre(views.length > 0);
          views.forEach(view => expect(violations(view, merged)).toEqual([]));
        }),
        { numRuns: 35 }
      );
    },
    invariantTimeout
  );
});
