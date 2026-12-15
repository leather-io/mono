import { describe, expect, test } from 'vitest';

import { type ApprovalFindings, createApproval } from './approval-model';
import type {
  ApprovalBase,
  ApprovalContextBase,
  ApprovalRequester,
  ApprovalSigningAccount,
} from './approval.types';

interface FakeSignable {
  payload: string;
}

interface FakeApproval extends ApprovalBase<FakeSignable> {
  detail: string;
}

type FakeFindings = ApprovalFindings<FakeSignable, FakeApproval>;

const signable: FakeSignable = { payload: 'ab' };

const connected: ApprovalRequester = {
  source: 'external',
  origin: 'https://app.example',
  connection: 'connected',
};

const context: ApprovalContextBase = {
  requester: connected,
  signingAccount: { address: 'address', index: 0, signer: 'software' },
  network: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
};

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

function create(approvalContext: ApprovalContextBase, change: Partial<FakeFindings> = {}) {
  return createApproval<FakeSignable, FakeApproval, 'fake-failure'>(approvalContext, () => ({
    ok: true,
    findings: findingsWith(change),
  }));
}

function approve(approvalContext: ApprovalContextBase, change: Partial<FakeFindings> = {}) {
  const result = create(approvalContext, change);
  if (!result.ok) throw new Error(`expected an approval, got ${result.reason}`);
  return result.approval;
}

function withRequester(requester: ApprovalRequester): ApprovalContextBase {
  return { ...context, requester };
}

describe(createApproval.name, () => {
  test('is ready with the signable and what the chain adds', () => {
    expect(approve(context)).toEqual({
      requester: {
        source: 'external',
        origin: { ok: true, origin: 'app.example' },
        connection: 'connected',
      },
      signingAccount: context.signingAccount,
      network: context.network,
      state: { status: 'ready', notes: [], signable },
      detail: 'shown',
    });
  });

  test('fails without throwing when the derivation throws', () => {
    const result = createApproval<FakeSignable, FakeApproval, 'fake-failure'>(context, () => {
      throw new Error('derive');
    });
    expect(result).toEqual({ ok: false, reason: 'internal-error' });
  });

  test('fails without throwing when the context cannot be read', () => {
    const broken: ApprovalContextBase = {
      ...context,
      get signingAccount(): ApprovalSigningAccount {
        throw new Error('read');
      },
    };
    expect(create(broken)).toEqual({ ok: false, reason: 'internal-error' });
  });

  test('passes the reason of a failed derivation through', () => {
    const result = createApproval<FakeSignable, FakeApproval, 'fake-failure'>(context, () => ({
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
      origin: { ok: true, origin: 'app.example' },
      frameOrigin: { ok: true, origin: 'http://embed.example:8080' },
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
    const seen: ApprovalContextBase[] = [];
    const result = createApproval<FakeSignable, FakeApproval, 'fake-failure'>(context, shown => {
      seen.push(shown);
      return { ok: true, findings: findingsWith() };
    });
    const [shown] = seen;
    expect(result.ok && result.approval.signingAccount).toEqual(context.signingAccount);
    expect(result.ok && result.approval.signingAccount).not.toBe(context.signingAccount);
    expect(result.ok && result.approval.network).not.toBe(context.network);
    expect(result.ok && result.approval.signingAccount).toBe(shown?.signingAccount);
    expect(result.ok && result.approval.network).toBe(shown?.network);
  });

  test('reads the account once, so the one it checks is the one it shows', () => {
    const reads = { count: 0 };
    const changing: ApprovalContextBase = {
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
