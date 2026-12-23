import { describe, expect, test } from 'vitest';

import { type ApprovalFindings, type ApprovalShownContext, createApproval } from './approval-model';
import type {
  ApprovalBase,
  ApprovalBlockReason,
  ApprovalContextBase,
  ApprovalRequester,
  ApprovalSigningAccount,
  ApprovalWarningReason,
} from './approval.types';

interface FakeSignable {
  payload: string;
}

interface FakeApproval extends ApprovalBase<FakeSignable> {
  detail: string;
}

interface FakeContext extends ApprovalContextBase {
  label: string;
}

interface FakeExtras {
  label: string;
}

interface FakeModel {
  context: FakeContext;
  extras: FakeExtras;
  signable: FakeSignable;
  approval: FakeApproval;
  failure: 'fake-failure';
  blockReason: ApprovalBlockReason;
  warningReason: ApprovalWarningReason;
}

type FakeFindings = ApprovalFindings<FakeModel>;
type FakeShown = ApprovalShownContext<FakeModel>;

const signable: FakeSignable = { payload: 'ab' };

const connected: ApprovalRequester = {
  source: 'external',
  origin: 'https://app.example',
  connection: 'connected',
};

const context: FakeContext = {
  requester: connected,
  signingAccount: { address: 'address', index: 0, signer: 'software' },
  network: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
  label: 'label',
};

function copyExtras({ label }: FakeContext): FakeExtras {
  return { label };
}

function findingsWith(change: Partial<FakeFindings> = {}): FakeFindings {
  return {
    blockReasons: [],
    warningReasons: [],
    signable,
    toApproval(base) {
      return { ...base, detail: 'shown' };
    },
    ...change,
  };
}

function create(approvalContext: FakeContext, change: Partial<FakeFindings> = {}) {
  return createApproval<FakeModel>(approvalContext, copyExtras, () => ({
    ok: true,
    findings: findingsWith(change),
  }));
}

function createSeeing(approvalContext: FakeContext) {
  const seen: FakeShown[] = [];
  const result = createApproval<FakeModel>(approvalContext, copyExtras, shown => {
    seen.push(shown);
    return { ok: true, findings: findingsWith() };
  });
  const [shown] = seen;
  if (!result.ok || !shown) throw new Error('expected an approval');
  return { approval: result.approval, shown };
}

function approve(approvalContext: FakeContext, change: Partial<FakeFindings> = {}) {
  const result = create(approvalContext, change);
  if (!result.ok) throw new Error(`expected an approval, got ${result.reason}`);
  return result.approval;
}

function withRequester(requester: ApprovalRequester): FakeContext {
  return { ...context, requester };
}

describe(createApproval.name, () => {
  test('is ready with the signable and what the chain adds', () => {
    expect(approve(context)).toEqual({
      requester: {
        source: 'external',
        origin: { ok: true, origin: 'app.example', webOrigin: 'https://app.example' },
        connection: 'connected',
      },
      signingAccount: context.signingAccount,
      network: context.network,
      state: { status: 'ready', notes: [], signable },
      detail: 'shown',
    });
  });

  test('fails without throwing when the derivation throws', () => {
    const result = createApproval<FakeModel>(context, copyExtras, () => {
      throw new Error('derive');
    });
    expect(result).toEqual({ ok: false, reason: 'internal-error' });
  });

  test('fails without throwing when the context cannot be read', () => {
    const broken: FakeContext = {
      ...context,
      get signingAccount(): ApprovalSigningAccount {
        throw new Error('read');
      },
    };
    expect(create(broken)).toEqual({ ok: false, reason: 'internal-error' });
    const brokenExtras: FakeContext = {
      ...context,
      get label(): string {
        throw new Error('read');
      },
    };
    expect(create(brokenExtras)).toEqual({ ok: false, reason: 'internal-error' });
  });

  test('passes the reason of a failed derivation through', () => {
    const result = createApproval<FakeModel>(context, copyExtras, () => ({
      ok: false,
      reason: 'fake-failure',
    }));
    expect(result).toEqual({ ok: false, reason: 'fake-failure' });
  });

  test('fails when nothing blocks and there is nothing to sign', () => {
    expect(create(context, { signable: null })).toEqual({ ok: false, reason: 'internal-error' });
    expect(create(context, { signable: null, warningReasons: ['high-fee'] })).toEqual({
      ok: false,
      reason: 'internal-error',
    });
  });

  test('is blocked without the signable, whether the chain gave one or not', () => {
    const blocked = { status: 'blocked', reasons: ['network-mismatch'] };
    const withSignable = approve(context, { blockReasons: ['network-mismatch'] });
    expect(withSignable.state).toEqual(blocked);
    expect('signable' in withSignable.state).toEqual(false);
    expect(approve(context, { blockReasons: ['network-mismatch'], signable: null }).state).toEqual(
      blocked
    );
  });

  test('keeps its own state, requester, account and network over what the chain returns', () => {
    const notConnected = withRequester({ ...connected, connection: 'not-connected' });
    const approval = approve(notConnected, {
      blockReasons: ['network-mismatch'],
      toApproval(base) {
        return {
          ...base,
          detail: 'shown',
          requester: { source: 'internal' },
          signingAccount: { address: 'other', index: 1, signer: 'ledger' },
          network: { id: 'mainnet', name: 'Mainnet', mode: 'mainnet' },
          state: { status: 'ready', notes: [], signable },
        };
      },
    });
    expect(approval).toEqual({
      requester: {
        source: 'external',
        origin: { ok: true, origin: 'app.example', webOrigin: 'https://app.example' },
        connection: 'not-connected',
      },
      signingAccount: context.signingAccount,
      network: context.network,
      state: { status: 'blocked', reasons: ['requester-not-connected', 'network-mismatch'] },
      detail: 'shown',
    });
  });

  test('does not block an in-app request', () => {
    const approval = approve(withRequester({ source: 'internal' }));
    expect(approval.requester).toEqual({ source: 'internal' });
    expect(approval.state.status).toEqual('ready');
  });

  test.each<[string, ApprovalRequester, string]>([
    [
      'an origin that is not a web origin',
      { source: 'external', origin: 'file:///etc', connection: 'connected' },
      'invalid-requester-origin',
    ],
    [
      'a frame origin that is not a web origin',
      { ...connected, frameOrigin: 'javascript:alert(1)' },
      'invalid-requester-origin',
    ],
    [
      'a requester that is not connected',
      { ...connected, connection: 'not-connected' },
      'requester-not-connected',
    ],
  ])('blocks %s', (_, requester, reason) => {
    expect(approve(withRequester(requester)).state).toEqual({
      status: 'blocked',
      reasons: [reason],
    });
  });

  test('lists requester and chain block reasons together, in rank order', () => {
    const approval = approve(
      withRequester({
        source: 'external',
        origin: 'https://app.example/path',
        connection: 'not-connected',
      }),
      { blockReasons: ['nothing-to-sign', 'network-mismatch'] }
    );
    expect(approval.state).toEqual({
      status: 'blocked',
      reasons: [
        'invalid-requester-origin',
        'requester-not-connected',
        'network-mismatch',
        'nothing-to-sign',
      ],
    });
  });

  test('carries the display result of the origins and warns about a frame on another one', () => {
    const approval = approve(
      withRequester({ ...connected, frameOrigin: 'http://embed.example:8080' }),
      { warningReasons: ['high-fee'] }
    );
    expect(approval.requester).toEqual({
      source: 'external',
      origin: { ok: true, origin: 'app.example', webOrigin: 'https://app.example' },
      frameOrigin: {
        ok: true,
        origin: 'http://embed.example:8080',
        webOrigin: 'http://embed.example:8080',
      },
      connection: 'connected',
    });
    expect(approval.state).toEqual({
      status: 'warned',
      reasons: ['embedded-requester', 'high-fee'],
      notes: [],
      signable,
    });
  });

  test('shows copies of the account and network, the same ones the chain checks', () => {
    const { approval, shown } = createSeeing(context);
    expect(approval.signingAccount).toEqual(context.signingAccount);
    expect(approval.signingAccount).not.toBe(context.signingAccount);
    expect(approval.network).not.toBe(context.network);
    expect(approval.signingAccount).toBe(shown.signingAccount);
    expect(approval.network).toBe(shown.network);
  });

  test.each<[string, ApprovalRequester]>([
    ['an in-app requester', { source: 'internal' }],
    ['a connected requester', connected],
    ['a requester in a frame', { ...connected, frameOrigin: 'https://embed.example' }],
  ])('hands the chain a copy of %s', (_, requester) => {
    const { shown } = createSeeing(withRequester(requester));
    expect(shown.requester).toEqual(requester);
    expect(shown.requester).not.toBe(requester);
  });

  test('reads what the chain adds once and hands the chain that copy', () => {
    const reads = { count: 0 };
    const changing: FakeContext = {
      ...context,
      get label(): string {
        reads.count += 1;
        return `label-${reads.count}`;
      },
    };
    expect(createSeeing(changing).shown.label).toEqual('label-1');
    expect(reads.count).toEqual(1);
  });

  test('reads the account once, so the one it checks is the one it shows', () => {
    const reads = { count: 0 };
    const changing: FakeContext = {
      ...context,
      get signingAccount(): ApprovalSigningAccount {
        reads.count += 1;
        return { address: `address-${reads.count}`, index: 0, signer: 'software' };
      },
    };
    expect(approve(changing).signingAccount.address).toEqual('address-1');
    expect(reads.count).toEqual(1);
  });
});
