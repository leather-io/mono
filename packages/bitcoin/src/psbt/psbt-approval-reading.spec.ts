import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { readPsbtForApproval } from './psbt-approval-reading';
import {
  type CaseDraft,
  type GeneratedCase,
  accountNativeSegwitKey,
  accountTaproot,
  accountWpkh,
  allSighashTypes,
  buildCase,
  candidatesFor,
  context,
  expectedOutcome,
  expectedSigning,
  firstTxid,
  isAsked,
  makePsbt,
  nonWitnessInput,
  otherWpkh,
  otherXOnly,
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

  test('a refused psbt has no signable', () => {
    const reading = read(simplePayment, { ...context, requestedDescriptor: 'wsh(pk(x))' });
    expect(reading.refusals).toEqual(['descriptor-signing-unsupported']);
    expect(reading.signable).toBeNull();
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

  test.each([[[0]], [null]])(
    'refuses a wallet coin that the psbt gives no input data for, asked as %j',
    signAtIndex => {
      const reading = read(
        makePsbt({
          inputs: [{ txid: firstTxid, index: 0 }],
          outputs: [payment(otherWpkh.script, 9_000n)],
        }),
        {
          ...context,
          signAtIndex,
          walletUtxos: [walletUtxo(firstTxid, accountWpkh.script, 10_000n)],
        }
      );
      expect(reading.inputFacts[0]).toMatchObject({ owner: 'account' });
      expect(reading.inputs[0]).toMatchObject({ prevout: null });
      expect(reading.refusals).toEqual(['input-data-missing']);
    }
  );

  test('gives each refusal once when several inputs share it', () => {
    const reading = read(
      makePsbt({
        inputs: [
          { ...nonWitnessInput(accountWpkh.script, 50_000n), sighashType: 0x02 },
          { ...nonWitnessInput(accountWpkh.script, 50_000n, 1), sighashType: 0x02 },
        ],
        outputs: [payment(otherWpkh.script, 99_000n)],
      })
    );
    expect(reading.refusals).toEqual(['sighash-none', 'disallowed-sighash']);
  });
});

describe('totals', () => {
  test('give the fee and which way the account balance moves', () => {
    const inputs = [
      nonWitnessInput(accountWpkh.script, 10_000n),
      nonWitnessInput(otherWpkh.script, 100_000_000n, 1),
    ];
    const receiving = read(makePsbt({ inputs, outputs: [payment(accountWpkh.script, 50_000n)] }), {
      ...context,
      signAtIndex: [0],
    });
    expect(receiving.totals.fee).toEqual({ status: 'known', sats: 99_960_000n });
    expect(receiving.totals.accountOutflow).toEqual({
      status: 'known',
      direction: 'receives',
      sats: 40_000n,
    });
    expect(receiving.refusals).toEqual([]);
    const paying = read(makePsbt({ inputs, outputs: [payment(accountWpkh.script, 5_000n)] }), {
      ...context,
      signAtIndex: [0],
    });
    expect(paying.totals.accountOutflow).toMatchObject({ direction: 'pays' });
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
      forEachCase((_, result) => expectTyped(result));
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
      fc.assert(
        fc.property(fc.uint8Array({ maxLength: 200 }), fc.boolean(), (noise, hasMagic) => {
          const magic = hasMagic ? [0x70, 0x73, 0x62, 0x74, 0xff] : [];
          expectTyped(readPsbtForApproval(Uint8Array.from([...magic, ...noise]), context));
        })
      );
    },
    propertyTimeout
  );

  test('carry a signable exactly when not refused', () => {
    forEachReading(({ refusals, signable }) =>
      expect(signable !== null).toEqual(refusals.length === 0)
    );
  });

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

  test('give each refusal and each caution once', () => {
    forEachReading(
      ({ refusals, cautions }) => {
        expect(new Set(refusals).size).toEqual(refusals.length);
        expect(new Set(cautions).size).toEqual(cautions.length);
      },
      psbtDrafts(),
      300
    );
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

  test('do not depend on the psbt version', () => {
    forEachCase((generated, result) => {
      const psbt = generated.otherVersionPsbt;
      fc.pre(psbt !== null && result.ok);
      expect(readPsbtForApproval(psbt, generated.context)).toEqual(result);
    });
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
