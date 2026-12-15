import * as btc from '@scure/btc-signer';
import { bytesToHex, hexToBytes } from '@stacks/common';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { describeApprovalContract } from './approval-contract.test-utils';
import { createBitcoinPsbtApproval } from './bitcoin-psbt-approval';
import {
  type CaseDraft,
  type GeneratedCase,
  accountNativeSegwitKey,
  accountTaproot,
  accountWpkh,
  allSighashTypes,
  blockReasons,
  buildCase,
  candidatesFor,
  context,
  expectedOutcome,
  expectedSigning,
  firstTxid,
  generousReferenceFeeRate,
  isAsked,
  makePsbt,
  nonWitnessInput,
  otherWpkh,
  otherXOnly,
  payment,
  plainSetting,
  psbtDrafts,
  shownOutputScripts,
  toSignatureView,
  validSignatures,
  violations,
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
    expect(approval.inputs[0]?.prevout?.script).toMatchObject({ address: mainnetAddress });
    expect(approval.accountAddresses.nativeSegwit).toEqual(mainnetAddress);
    expect(approval.state.status).toEqual('ready');
  });

  test.each([0, 2])('a message signing transaction of version %d is blocked', version => {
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
});

describe('hand-built psbts', () => {
  test('blocks a duplicate outpoint', () => {
    const input = nonWitnessInput(accountWpkh.script, 100_000n);
    const approval = approve({
      hex: makePsbt({ inputs: [input, input], outputs: [payment(otherWpkh.script, 150_000n)] }),
    });
    expect(blockReasons(approval)).toEqual(['duplicate-input']);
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
    'invalid-saved-policy': true,
    'missing-account-extended-key': true,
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

  function plannedIndexes(approval: BitcoinPsbtApproval) {
    return approval.inputs
      .filter(input => input.signing.status === 'will-sign')
      .map(input => input.index);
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
          const bytes = hexToBytes(generated.psbtHex);
          changed.forEach(([position, value]) => {
            bytes[position % bytes.length] = value;
          });
          const hex = bytesToHex(bytes.slice(0, bytes.length - cut));
          expectTyped(createBitcoinPsbtApproval({ ...generated.request, hex }, generated.context));
        })
      );
      fc.assert(
        fc.property(fc.uint8Array({ maxLength: 200 }), fc.boolean(), (noise, hasMagic) => {
          const magic = hasMagic ? '70736274ff' : '';
          expectTyped(createBitcoinPsbtApproval({ hex: `${magic}${bytesToHex(noise)}` }, context));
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

  test('fail with a descriptor when the wallet gives no extended key', () => {
    forEachCase(generated => {
      const request = { ...generated.request, descriptor: 'wsh(pk(x))' };
      expect(failure(request, generated.context)).toEqual('missing-account-extended-key');
    });
  });

  test('carry a signable exactly when not blocked', () => {
    forEachApproval(({ state }) => expect('signable' in state).toEqual(state.status !== 'blocked'));
  });

  test('sign only unfinalized inputs of the account with the key of their script', () => {
    forEachApproval(({ state }, generated) => {
      fc.pre(state.status !== 'blocked');
      state.signable.inputsToSign.forEach(signing => {
        const input = generated.inputs[signing.index];
        expect(input?.status).not.toEqual('finalized');
        expect(signing).toEqual({ index: signing.index, ...(input && expectedSigning(input)) });
      });
    });
  });

  function plainSpends(
    signAtIndex: CaseDraft['signAtIndex'],
    firstClaim: CaseDraft['inputs'][number]['claim'],
    outputs: CaseDraft['outputs'] = [{ kind: 'otherWpkh', amount: 1n }]
  ) {
    return psbtDrafts().map(
      (draft): CaseDraft => ({
        ...draft,
        setting: plainSetting,
        signAtIndex,
        allowedSighash: undefined,
        outputs,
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

  test('bind the psbt of the request and list the planned inputs in order', () => {
    function expectBinding(approval: BitcoinPsbtApproval, generated: GeneratedCase) {
      expect(approval.broadcast).toEqual(generated.broadcast);
      if (approval.state.status === 'blocked') return;
      const { signable } = approval.state;
      expect(signable.psbtHex).toEqual(generated.psbtHex);
      expect(signable.broadcast).toEqual(generated.broadcast);
      const indexes = signable.inputsToSign.map(signing => signing.index);
      expect(indexes).toEqual(plannedIndexes(approval));
      expect(indexes).toEqual([...new Set(indexes)].sort((left, right) => left - right));
      expect(indexes.every(index => isAsked(generated, index))).toEqual(true);
    }
    forEachApproval(expectBinding, psbtDrafts(), 300);
    forEachApproval(expectBinding, plainSpends('reversed', 'proven'), 30);
    const broadcasts = plainSpends('omitted', 'proven').map(
      (draft): CaseDraft => ({ ...draft, setting: { ...plainSetting, broadcast: true } })
    );
    forEachApproval(expectBinding, broadcasts, 10);
  });

  test('show the inputs and outputs of the psbt as they are', () => {
    forEachApproval((approval, generated) => {
      expect(
        approval.inputs.map(input => [input.txid, input.vout, input.sequence, input.psbtStatus])
      ).toEqual(generated.inputs.map(input => [input.id, 0, input.sequence, input.status]));
      expect(approval.outputs.map(output => [output.amount, output.owner])).toEqual(
        generated.outputs.map(output => [output.amount, output.isAccount ? 'account' : 'other'])
      );
      generated.outputs.forEach((output, index) => {
        const shown = shownOutputScripts.get(output.script);
        if (shown) expect(approval.outputs[index]?.script).toEqual(shown);
      });
    });
  });

  test(
    'give exactly the reasons, plan, owners, amounts and totals the case was built for',
    () => {
      function expectOutcome(approval: BitcoinPsbtApproval, generated: GeneratedCase) {
        const expected = expectedOutcome(generated);
        const { state, totals, transaction } = approval;
        expect(state.status === 'blocked').toEqual(expected.isBlocked);
        expect([...blockReasons(approval)].sort()).toEqual(expected.blockReasons);
        const warnings = warningReasons(approval).filter(reason => reason !== 'high-fee');
        if (!expected.isBlocked) expect(warnings.sort()).toEqual(expected.warningReasons);
        if (!expected.isFeeKnown) expect(warningReasons(approval)).not.toContain('high-fee');
        expect(
          approval.inputs.map(input => ({
            owner: input.owner,
            amount: input.prevout?.amount ?? null,
            willSign: input.signing.status === 'will-sign',
            relativeLock: input.relativeLock,
          }))
        ).toEqual(expected.inputs);
        expect(approval.outputs.map(output => output.commitment)).toEqual(expected.commitments);
        expect({
          accountSpend: totals.accountSpend,
          accountReturn: totals.accountReturn,
          accountOutflow: totals.accountOutflow,
          fee: totals.fee,
        }).toEqual(expected.totals);
        expect({
          version: transaction.version,
          lockTime: transaction.lockTime.kind,
          replacementSignal: transaction.replacementSignal,
          hasTransactionId: transaction.transactionId !== null,
        }).toEqual(expected.transaction);
      }
      forEachApproval(expectOutcome, psbtDrafts(), 400);
      forEachApproval(expectOutcome, plainSpends('omitted', 'none'), 30);
      const longDataFirst: CaseDraft['outputs'] = [
        { kind: 'longData', amount: 0n },
        { kind: 'otherWpkh', amount: 1n },
      ];
      forEachApproval(expectOutcome, plainSpends('omitted', 'proven', longDataFirst), 10);
      forEachApproval(expectOutcome, psbtDrafts(fc.constantFrom(null, ...allSighashTypes)), 200);
    },
    propertyTimeout
  );

  test('give each reason once and in one order', () => {
    const before = new Set<string>();
    function expectOrdered(reasons: string[]) {
      expect(new Set(reasons).size).toEqual(reasons.length);
      reasons.forEach((reason, index) =>
        reasons.slice(index + 1).forEach(later => {
          expect(before.has(`${later}<${reason}`)).toEqual(false);
          before.add(`${reason}<${later}`);
        })
      );
    }
    forEachApproval(
      approval => {
        expectOrdered(blockReasons(approval));
        expectOrdered(warningReasons(approval));
      },
      psbtDrafts(),
      300
    );
  });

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

  test('do not depend on the psbt version', () => {
    forEachCase((generated, result) => {
      const hex = generated.otherVersionHex;
      fc.pre(hex !== null && result.ok);
      const other = createBitcoinPsbtApproval({ ...generated.request, hex }, generated.context);
      if (!other.ok) throw new Error(`expected an approval, got ${other.reason}`);
      const { state, ...shown } = result.approval;
      const { state: otherState, ...otherShown } = other.approval;
      expect(otherShown).toEqual(shown);
      expect([otherState.status, blockReasons(other.approval)]).toEqual([
        state.status,
        blockReasons(result.approval),
      ]);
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
