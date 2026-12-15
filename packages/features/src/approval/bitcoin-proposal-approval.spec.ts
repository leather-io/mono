import * as btc from '@scure/btc-signer';
import { concatBytes, sha256, signECDSA } from '@scure/btc-signer/utils';
import { bytesToHex, hexToBytes } from '@stacks/common';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import {
  compileWshDescriptor,
  instantiateBondDescriptor,
  makeNativeSegwitAccountKeychain,
  makeNativeSegwitAccountXpub as xpubOf,
} from '@leather.io/bitcoin';
import type { NetworkModes } from '@leather.io/models';

import {
  type RequesterTruth,
  anyInput,
  badOrigin,
  expectedRequesterBlocks,
  expectedRequesterWarnings,
  requesterTruth,
  snapshotOf,
  toRequester,
  trustedRequester,
  withMutatedField,
} from './approval-arbitraries.test-utils';
import { describeApprovalContract } from './approval-contract.test-utils';
import { createBitcoinProposalApproval } from './bitcoin-proposal-approval';
import type {
  BitcoinProposalApprovalContext,
  BitcoinProposalBlockReason,
  BitcoinProposalOutputOwner,
} from './bitcoin-proposal-approval.types';

const accountSeed = 1;
const secondSeed = 2;
const thirdSeed = 3;
const outsiderSeed = 7;
const counterpartySeed = 9;
const accountIndex = 4;
const bondUnlockHeight = 1_000;
const bondHash = bytesToHex(sha256(new Uint8Array(32).fill(5)));
const unknownScript = hexToBytes('5151');

function addressKey(seed: number) {
  const { publicKey, privateKey } = makeNativeSegwitAccountKeychain(seed)
    .deriveChild(0)
    .deriveChild(0);
  if (!publicKey || !privateKey) throw new Error('Expected a key pair');
  return { publicKey, privateKey };
}

function keyExpressions(seeds: number[]) {
  return seeds.map(seed => `${xpubOf(seed)}/0/0`);
}

function bondOf(seeds: number[], threshold: number) {
  return instantiateBondDescriptor({
    unlockHeight: bondUnlockHeight,
    hash: bondHash,
    counterpartyKey: bytesToHex(addressKey(counterpartySeed).publicKey),
    threshold,
    keyExpressions: keyExpressions(seeds),
  });
}

const policySeeds = [accountSeed, secondSeed, thirdSeed];
const policyDescriptor = `wsh(sortedmulti(2,${keyExpressions(policySeeds).join(',')}))`;

type DescriptorTruth =
  | 'bond-of-policy'
  | 'bond-of-other-keys'
  | 'bond-of-other-threshold'
  | 'policy-itself'
  | 'bond-without-account'
  | 'broken';

const descriptors: Record<DescriptorTruth, string> = {
  'bond-of-policy': bondOf(policySeeds, 2),
  'bond-of-other-keys': bondOf([accountSeed, secondSeed, outsiderSeed], 2),
  'bond-of-other-threshold': bondOf(policySeeds, 1),
  'policy-itself': policyDescriptor,
  'bond-without-account': bondOf([secondSeed, thirdSeed, outsiderSeed], 2),
  broken: 'wsh(sortedmulti(2,nothing',
};

const compiledDescriptors = new Map<string, ReturnType<typeof compileWshDescriptor>>();

function compiledOf(descriptor: string) {
  const compiled = compiledDescriptors.get(descriptor) ?? compileWshDescriptor(descriptor);
  compiledDescriptors.set(descriptor, compiled);
  return compiled;
}

function scriptOf(descriptor: string) {
  return compiledOf(descriptor).scriptPubKey;
}

function addressOf(script: Uint8Array) {
  return btc.Address(btc.NETWORK).encode(btc.OutScript.decode(script));
}

const policyScript = scriptOf(policyDescriptor);
const policyAddress = addressOf(policyScript);
const outsiderWpkh = btc.p2wpkh(addressKey(outsiderSeed).publicKey, btc.NETWORK);

function descriptorScriptOf(descriptor: DescriptorTruth) {
  return descriptor === 'broken' ? null : scriptOf(descriptors[descriptor]);
}

const readDescriptors: DescriptorTruth[] = [
  'bond-of-policy',
  'bond-of-other-keys',
  'bond-of-other-threshold',
  'policy-itself',
];

type LockTruth = 'descriptor' | 'policy' | 'wallet';

interface InputTruth {
  lock: LockTruth;
  proof: 'previous-transaction' | 'witness-utxo';
  sighash: 'unset' | 'all' | 'single' | 'all-anyone-can-pay';
  amount: bigint;
  isSignedByCosigner: boolean;
}

interface OutputTruth {
  to: 'descriptor' | 'policy' | 'other' | 'unknown-script';
}

interface ProposalTruth {
  descriptor: DescriptorTruth;
  inputs: InputTruth[];
  outputs: OutputTruth[];
  fee: bigint;
  networkParam: 'none' | 'same' | 'other';
  accountParam: 'none' | 'same' | 'other';
  shownAccount: 'policy' | 'other';
  walletMode: 'matching' | 'other';
  requester: RequesterTruth;
}

const inputTruth: fc.Arbitrary<InputTruth> = fc.record({
  lock: fc.constantFrom<LockTruth>(
    'descriptor',
    'descriptor',
    'descriptor',
    'descriptor',
    'policy',
    'wallet'
  ),
  proof: fc.constantFrom<InputTruth['proof']>(
    'previous-transaction',
    'previous-transaction',
    'previous-transaction',
    'witness-utxo'
  ),
  sighash: fc.constantFrom<InputTruth['sighash']>(
    'unset',
    'unset',
    'all',
    'all',
    'single',
    'all-anyone-can-pay'
  ),
  amount: fc.bigInt({ min: 50_000n, max: 200_000n }),
  isSignedByCosigner: fc.boolean(),
});

const proposalTruth: fc.Arbitrary<ProposalTruth> = fc.record({
  descriptor: fc.constantFrom<DescriptorTruth>(
    'bond-of-policy',
    'bond-of-policy',
    'bond-of-policy',
    'bond-of-other-keys',
    'bond-of-other-threshold',
    'policy-itself',
    'bond-without-account',
    'broken'
  ),
  inputs: fc.array(inputTruth, { minLength: 1, maxLength: 3 }),
  outputs: fc.array(
    fc.record({
      to: fc.constantFrom<OutputTruth['to']>(
        'descriptor',
        'policy',
        'other',
        'other',
        'unknown-script'
      ),
    }),
    { minLength: 1, maxLength: 3 }
  ),
  fee: fc.bigInt({ min: 300n, max: 1_500n }),
  networkParam: fc.constantFrom<ProposalTruth['networkParam']>('none', 'same', 'same', 'other'),
  accountParam: fc.constantFrom<ProposalTruth['accountParam']>('none', 'same', 'same', 'other'),
  shownAccount: fc.constantFrom<ProposalTruth['shownAccount']>(
    'policy',
    'policy',
    'policy',
    'other'
  ),
  walletMode: fc.constantFrom<ProposalTruth['walletMode']>(
    'matching',
    'matching',
    'matching',
    'other'
  ),
  requester: requesterTruth,
});

const sighashTypes: Record<InputTruth['sighash'], number | undefined> = {
  unset: undefined,
  all: btc.SigHash.ALL,
  single: btc.SigHash.SINGLE,
  'all-anyone-can-pay': btc.SigHash.ALL_ANYONECANPAY,
};

function lockOf(truth: ProposalTruth, lock: LockTruth) {
  const descriptorScript = descriptorScriptOf(truth.descriptor);
  if (lock === 'wallet') return { script: outsiderWpkh.script, witnessScript: undefined };
  if (lock === 'descriptor' && descriptorScript)
    return {
      script: descriptorScript,
      witnessScript: compiledOf(descriptors[truth.descriptor]).witnessScript,
    };
  return {
    script: policyScript,
    witnessScript: compiledOf(policyDescriptor).witnessScript,
  };
}

function previousTransaction(script: Uint8Array, amount: bigint, salt: number) {
  const raw = btc.RawTx.encode({
    version: 2,
    segwitFlag: false,
    inputs: [
      {
        txid: hexToBytes('cc'.repeat(32)),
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

function outputScriptOf(truth: ProposalTruth, to: OutputTruth['to']) {
  if (to === 'unknown-script') return unknownScript;
  if (to === 'other') return outsiderWpkh.script;
  return lockOf(truth, to).script;
}

function outputAmountsOf(truth: ProposalTruth) {
  const total = truth.inputs.reduce((sum, input) => sum + input.amount, 0n) - truth.fee;
  const count = BigInt(truth.outputs.length);
  const share = total / count;
  return truth.outputs.map((_, index) => (index === 0 ? total - share * (count - 1n) : share));
}

function signAsCosigner(transaction: btc.Transaction, index: number) {
  const { witnessScript, witnessUtxo } = transaction.getInput(index);
  if (!witnessScript || !witnessUtxo) return;
  const { publicKey, privateKey } = addressKey(secondSeed);
  const hash = transaction.preimageWitnessV0(
    index,
    witnessScript,
    btc.SigHash.ALL,
    witnessUtxo.amount
  );
  const signature = concatBytes(signECDSA(hash, privateKey), new Uint8Array([btc.SigHash.ALL]));
  transaction.updateInput(index, { partialSig: [[publicKey, signature]] }, true);
}

function transactionOf(truth: ProposalTruth) {
  const transaction = new btc.Transaction({
    allowUnknownOutputs: true,
    allowUnknownInputs: true,
    disableScriptCheck: true,
  });
  truth.inputs.forEach((input, index) => {
    const { script, witnessScript } = lockOf(truth, input.lock);
    const previous = previousTransaction(script, input.amount, index + 1);
    transaction.addInput({
      txid: previous.txid,
      index: 0,
      witnessUtxo: { script, amount: input.amount },
      nonWitnessUtxo: input.proof === 'previous-transaction' ? previous.raw : undefined,
      witnessScript,
      sighashType: sighashTypes[input.sighash],
    });
  });
  const amounts = outputAmountsOf(truth);
  truth.outputs.forEach((output, index) =>
    transaction.addOutput({
      script: outputScriptOf(truth, output.to),
      amount: amounts[index] ?? 0n,
    })
  );
  truth.inputs.forEach((input, index) => {
    if (input.isSignedByCosigner && input.lock === 'descriptor') signAsCosigner(transaction, index);
  });
  return transaction;
}

function psbtHexOf(truth: ProposalTruth) {
  return bytesToHex(transactionOf(truth).toPSBT());
}

function requestOf(truth: ProposalTruth) {
  const request: Record<string, unknown> = {
    hex: psbtHexOf(truth),
    descriptor: descriptors[truth.descriptor],
  };
  if (truth.networkParam !== 'none')
    request.network = truth.networkParam === 'same' ? 'mainnet' : 'another-network';
  if (truth.accountParam !== 'none')
    request.account = truth.accountParam === 'same' ? accountIndex : accountIndex + 1;
  return request;
}

function walletModeOf(truth: ProposalTruth): NetworkModes {
  return truth.walletMode === 'matching' ? 'mainnet' : 'testnet';
}

function contextOf(truth: ProposalTruth): BitcoinProposalApprovalContext {
  return {
    requester: toRequester(truth.requester),
    signingAccount: {
      address: truth.shownAccount === 'policy' ? policyAddress : (outsiderWpkh.address ?? ''),
      index: accountIndex,
      signer: 'software',
    },
    network: { id: 'mainnet', name: 'Mainnet', mode: walletModeOf(truth) },
    bitcoinNetwork: 'mainnet',
    accountExtendedKey: xpubOf(accountSeed),
    activePolicy: { address: policyAddress, descriptor: policyDescriptor },
    referenceFeeRate: 1_000,
  };
}

const blockOrder: BitcoinProposalBlockReason[] = [
  'invalid-requester-origin',
  'flagged-requester',
  'requester-not-connected',
  'network-mismatch',
  'account-mismatch',
  'descriptor-signing-unsupported',
  'duplicate-input',
  'invalid-previous-transaction',
  'unproven-account-input',
  'inconsistent-input-scripts',
  'disallowed-sighash',
  'outputs-exceed-inputs',
  'vault-keys-mismatch',
  'signer-not-in-vault',
  'input-outside-vault',
  'signature-outside-vault',
];

function isRead(truth: ProposalTruth) {
  return readDescriptors.includes(truth.descriptor);
}

function isLockedByDescriptor(truth: ProposalTruth, input: InputTruth) {
  const descriptorScript = descriptorScriptOf(truth.descriptor);
  if (!descriptorScript) return false;
  return bytesToHex(lockOf(truth, input.lock).script) === bytesToHex(descriptorScript);
}

function expectedBlocks(truth: ProposalTruth) {
  const blocks = new Set<BitcoinProposalBlockReason>(expectedRequesterBlocks(truth.requester));
  if (truth.walletMode === 'other' || truth.networkParam === 'other')
    blocks.add('network-mismatch');
  if (truth.shownAccount === 'other' || truth.accountParam === 'other')
    blocks.add('account-mismatch');
  if (truth.descriptor === 'broken') blocks.add('descriptor-signing-unsupported');
  if (truth.descriptor === 'bond-without-account') blocks.add('signer-not-in-vault');
  if (!isRead(truth)) return blockOrder.filter(reason => blocks.has(reason));
  if (truth.descriptor === 'policy-itself') blocks.add('descriptor-signing-unsupported');
  const isOtherBond =
    truth.descriptor === 'bond-of-other-keys' || truth.descriptor === 'bond-of-other-threshold';
  if (isOtherBond) blocks.add('vault-keys-mismatch');
  if (!truth.inputs.every(input => isLockedByDescriptor(truth, input)))
    blocks.add('input-outside-vault');
  if (truth.inputs.some(input => input.proof === 'witness-utxo'))
    blocks.add('unproven-account-input');
  if (
    truth.inputs.some(input => input.sighash === 'single' || input.sighash === 'all-anyone-can-pay')
  )
    blocks.add('disallowed-sighash');
  return blockOrder.filter(reason => blocks.has(reason));
}

function expectedOwner(truth: ProposalTruth, to: OutputTruth['to']): BitcoinProposalOutputOwner {
  const script = bytesToHex(outputScriptOf(truth, to));
  const descriptorScript = descriptorScriptOf(truth.descriptor);
  if (isRead(truth) && descriptorScript && script === bytesToHex(descriptorScript)) return 'bond';
  return script === bytesToHex(policyScript) ? 'policy' : 'other';
}

function expectedSpend(truth: ProposalTruth) {
  const isKnown =
    isRead(truth) &&
    truth.inputs.every(
      input => isLockedByDescriptor(truth, input) && input.proof === 'previous-transaction'
    );
  return isKnown ? truth.inputs.reduce((sum, input) => sum + input.amount, 0n) : null;
}

function approveCase(truth: ProposalTruth) {
  const result = createBitcoinProposalApproval(requestOf(truth), contextOf(truth));
  if (!result.ok) throw new Error(`Expected an approval, got ${result.reason}`);
  return result.approval;
}

const bondInput: InputTruth = {
  lock: 'descriptor',
  proof: 'previous-transaction',
  sighash: 'unset',
  amount: 100_000n,
  isSignedByCosigner: false,
};

const exitCase: ProposalTruth = {
  descriptor: 'bond-of-policy',
  inputs: [bondInput],
  outputs: [{ to: 'policy' }, { to: 'other' }],
  fee: 1_000n,
  networkParam: 'none',
  accountParam: 'none',
  shownAccount: 'policy',
  walletMode: 'matching',
  requester: trustedRequester,
};

type InputUpdate = Parameters<btc.Transaction['updateInput']>[1];

function approveEdited(edit: (transaction: btc.Transaction) => void, truth = exitCase) {
  const transaction = transactionOf(truth);
  edit(transaction);
  const request = {
    hex: bytesToHex(transaction.toPSBT()),
    descriptor: descriptors[truth.descriptor],
  };
  const result = createBitcoinProposalApproval(request, contextOf(truth));
  if (!result.ok) throw new Error(`Expected an approval, got ${result.reason}`);
  return result.approval;
}

function updateFirstInput(update: InputUpdate) {
  return function applyUpdate(transaction: btc.Transaction) {
    transaction.updateInput(0, update, true);
  };
}

describe('a bond proposal', () => {
  test('shows the bond terms, where the coins go and the fee, and carries the proposal', () => {
    const approval = approveCase(exitCase);
    const bondScript = scriptOf(descriptors['bond-of-policy']);
    expect(approval).toMatchObject({
      bitcoinNetwork: 'mainnet',
      policyAddress,
      bond: {
        address: addressOf(bondScript),
        unlockHeight: bondUnlockHeight,
        hash: bondHash,
        counterpartyKey: bytesToHex(addressKey(counterpartySeed).publicKey),
        threshold: 2,
        keyCount: 3,
      },
      outputs: [
        {
          index: 0,
          script: { kind: 'address', type: 'p2wsh', address: policyAddress },
          amount: 49_500n,
          owner: 'policy',
        },
        {
          index: 1,
          script: { kind: 'address', type: 'p2wpkh', address: outsiderWpkh.address },
          amount: 49_500n,
          owner: 'other',
        },
      ],
      totals: {
        spend: { status: 'known', sats: 100_000n },
        returned: 49_500n,
        outflow: { status: 'known', direction: 'pays', sats: 50_500n },
        fee: { status: 'known', sats: 1_000n },
        feeRate: { status: 'bounded' },
      },
      state: {
        status: 'ready',
        signable: { policyAddress, psbtHex: psbtHexOf(exitCase) },
      },
    });
  });

  test('warns when the fee rate is far above the reference rate', () => {
    const truth = { ...exitCase, fee: 60_000n };
    const result = createBitcoinProposalApproval(requestOf(truth), {
      ...contextOf(truth),
      referenceFeeRate: 1,
    });
    expect(approveCase(truth).state.status).toEqual('ready');
    expect(result.ok && result.approval.state).toMatchObject({
      status: 'warned',
      reasons: ['high-fee'],
    });
  });

  test('warns about an output that is not an address', () => {
    const approval = approveCase({ ...exitCase, outputs: [{ to: 'unknown-script' }] });
    expect(approval.outputs[0]?.script.kind).toEqual('unknown');
    expect(approval.state).toMatchObject({ status: 'warned', reasons: ['non-address-output'] });
  });

  test('blocks outputs that are worth more than the inputs', () => {
    const approval = approveEdited(transaction =>
      transaction.addOutput({ script: outsiderWpkh.script, amount: 5_000n })
    );
    expect(approval.totals.fee).toEqual({ status: 'unknown' });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['outputs-exceed-inputs'] });
  });

  test('blocks the same coin listed twice', () => {
    const approval = approveEdited(transaction => {
      const { txid, index, witnessUtxo, nonWitnessUtxo, witnessScript } = transaction.getInput(0);
      transaction.addInput({ txid, index, witnessUtxo, nonWitnessUtxo, witnessScript });
    });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['duplicate-input'] });
  });

  test('blocks a previous transaction that is not the one being spent', () => {
    const { txid } = transactionOf(exitCase).getInput(0);
    if (!txid) throw new Error('Expected an input');
    const hex = psbtHexOf(exitCase).replace(
      bytesToHex(Uint8Array.from(txid).reverse()),
      'ee'.repeat(32)
    );
    const result = createBitcoinProposalApproval(
      { hex, descriptor: descriptors['bond-of-policy'] },
      contextOf(exitCase)
    );
    expect(hex).not.toEqual(psbtHexOf(exitCase));
    expect(result.ok && result.approval.totals.spend).toEqual({ status: 'unknown' });
    expect(result.ok && result.approval.state).toEqual({
      status: 'blocked',
      reasons: ['invalid-previous-transaction'],
    });
  });

  test('blocks an input that carries another witness script', () => {
    const approval = approveEdited(
      updateFirstInput({ witnessScript: compiledOf(policyDescriptor).witnessScript })
    );
    expect(approval.state.status === 'blocked' && approval.state.reasons).toContain(
      'inconsistent-input-scripts'
    );
  });

  test('blocks a signature from a key outside the bond', () => {
    const { publicKey, privateKey } = addressKey(outsiderSeed);
    const approval = approveEdited(transaction => {
      const { witnessScript, witnessUtxo } = transaction.getInput(0);
      if (!witnessScript || !witnessUtxo) throw new Error('Expected a bond input');
      const hash = transaction.preimageWitnessV0(
        0,
        witnessScript,
        btc.SigHash.ALL,
        witnessUtxo.amount
      );
      const signature = concatBytes(signECDSA(hash, privateKey), new Uint8Array([btc.SigHash.ALL]));
      transaction.updateInput(0, { partialSig: [[publicKey, signature]] }, true);
    });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['signature-outside-vault'] });
  });

  test('blocks a co-signer signature that does not commit to every output', () => {
    const { publicKey, privateKey } = addressKey(secondSeed);
    const approval = approveEdited(transaction => {
      const { witnessScript, witnessUtxo } = transaction.getInput(0);
      if (!witnessScript || !witnessUtxo) throw new Error('Expected a bond input');
      const type = btc.SigHash.NONE;
      const hash = transaction.preimageWitnessV0(0, witnessScript, type, witnessUtxo.amount);
      const signature = concatBytes(signECDSA(hash, privateKey), new Uint8Array([type]));
      transaction.updateInput(0, { partialSig: [[publicKey, signature]] }, true);
    });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['disallowed-sighash'] });
  });

  test.each([
    ['no request', undefined],
    ['no descriptor', { hex: psbtHexOf(exitCase) }],
    ['a descriptor that is not text', { hex: psbtHexOf(exitCase), descriptor: 5 }],
    ['no PSBT', { descriptor: descriptors['bond-of-policy'] }],
  ])('fails on %s', (_name, request) => {
    expect(createBitcoinProposalApproval(request, contextOf(exitCase))).toEqual({
      ok: false,
      reason: 'invalid-request',
    });
  });

  test('fails on bytes that are not a PSBT', () => {
    expect(
      createBitcoinProposalApproval(
        { hex: 'deadbeef', descriptor: descriptors['bond-of-policy'] },
        contextOf(exitCase)
      )
    ).toEqual({ ok: false, reason: 'undecodable-psbt' });
  });

  test('fails when the saved policy does not match its address', () => {
    const context = contextOf(exitCase);
    const result = createBitcoinProposalApproval(requestOf(exitCase), {
      ...context,
      activePolicy: { address: outsiderWpkh.address ?? '', descriptor: policyDescriptor },
      signingAccount: { ...context.signingAccount, address: outsiderWpkh.address ?? '' },
    });
    expect(result).toEqual({ ok: false, reason: 'invalid-saved-policy' });
  });

  test('fails when the account key is not an account public key', () => {
    const result = createBitcoinProposalApproval(requestOf(exitCase), {
      ...contextOf(exitCase),
      accountExtendedKey: 'xpub-nothing',
    });
    expect(result).toEqual({ ok: false, reason: 'invalid-account-key' });
  });
});

describe('any bond proposal', () => {
  test('gives the exact state, destinations, totals and proposal', () => {
    fc.assert(
      fc.property(proposalTruth, truth => {
        const approval = approveCase(truth);
        const blocks = expectedBlocks(truth);
        const amounts = outputAmountsOf(truth);
        const owners = truth.outputs.map(output => expectedOwner(truth, output.to));
        const spend = expectedSpend(truth);
        const returned = amounts.reduce(
          (sum, amount, index) => (owners[index] === 'other' ? sum : sum + amount),
          0n
        );
        const isBond = isRead(truth) && truth.descriptor !== 'policy-itself';
        const warnings = [
          ...expectedRequesterWarnings(truth.requester),
          ...(truth.outputs.some(output => output.to === 'unknown-script')
            ? ['non-address-output']
            : []),
        ];
        const { state, totals } = approval;
        expect(approval.policyAddress).toEqual(policyAddress);
        expect(approval.bond?.address ?? null).toEqual(
          isBond ? addressOf(scriptOf(descriptors[truth.descriptor])) : null
        );
        expect(approval.outputs.map(output => output.owner)).toEqual(owners);
        expect(approval.outputs.map(output => output.amount)).toEqual(amounts);
        expect(totals.spend).toEqual(
          spend === null ? { status: 'unknown' } : { status: 'known', sats: spend }
        );
        expect(totals.returned).toEqual(returned);
        expect(totals.outflow).toEqual(
          spend === null
            ? { status: 'unknown' }
            : { status: 'known', direction: 'pays', sats: spend - returned }
        );
        expect(totals.fee).toEqual(
          spend === null ? { status: 'unknown' } : { status: 'known', sats: truth.fee }
        );
        expect(totals.feeRate.status).toEqual(spend === null ? 'unknown' : 'bounded');
        if (state.status === 'blocked') {
          expect(state).toEqual({ status: 'blocked', reasons: blocks });
          return;
        }
        expect(blocks).toEqual([]);
        expect(state.status).toEqual(warnings.length > 0 ? 'warned' : 'ready');
        expect(state.status === 'warned' ? state.reasons : []).toEqual(warnings);
        expect(state.signable).toEqual({ policyAddress, psbtHex: psbtHexOf(truth) });
      }),
      { numRuns: 150 }
    );
  });

  test('keeps its answer when the context changes after the call', () => {
    fc.assert(
      fc.property(proposalTruth, truth => {
        const context = contextOf(truth);
        const result = createBitcoinProposalApproval(requestOf(truth), context);
        const before = snapshotOf(result);
        context.activePolicy.address = 'changed';
        context.activePolicy.descriptor = descriptors['bond-of-policy'];
        context.accountExtendedKey = xpubOf(outsiderSeed);
        context.bitcoinNetwork = 'regtest';
        context.referenceFeeRate = 0;
        context.requester = { source: 'external', origin: badOrigin, connection: 'not-connected' };
        context.signingAccount.address = 'changed';
        context.network.id = 'changed';
        expect(snapshotOf(result)).toEqual(before);
      }),
      { numRuns: 60 }
    );
  });

  test('never throws and never gives a blocked approval a proposal', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          anyInput,
          fc
            .uint8Array({ maxLength: 200 })
            .map(bytes => ({ hex: bytesToHex(bytes), descriptor: descriptors['bond-of-policy'] })),
          proposalTruth.chain(truth => withMutatedField(requestOf(truth)))
        ),
        request => {
          const result = createBitcoinProposalApproval(request, contextOf(exitCase));
          if (!result.ok) {
            expect(typeof result.reason).toEqual('string');
            return;
          }
          const { state } = result.approval;
          expect('signable' in state).toEqual(state.status !== 'blocked');
        }
      ),
      { numRuns: 300 }
    );
  });
});

describeApprovalContract({
  name: 'bitcoin proposal',
  context: contextOf(exitCase),
  approve(context) {
    return createBitcoinProposalApproval({ ...requestOf(exitCase), network: 'mainnet' }, context);
  },
  otherAccountContext: contextOf({ ...exitCase, shownAccount: 'other' }),
  otherAccountReason: 'account-mismatch',
  otherNetworkContext: {
    ...contextOf(exitCase),
    network: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
  },
});
