import {
  compressPublicKey,
  makeUnsignedSTXTokenTransfer,
  privateKeyToAddress,
  privateKeyToPublic,
} from '@stacks/transactions';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { ChainId } from '@leather.io/models';
import type * as stacks from '@leather.io/stacks';

import { createStacksTransactionApproval } from './stacks-transaction-approval';
import type { StacksTransactionApprovalContext } from './stacks-transaction-approval.types';

const fault = vi.hoisted<{ change: Record<string, unknown> | null }>(() => ({ change: null }));

vi.mock('@leather.io/stacks', async () => {
  const actual = await vi.importActual<typeof stacks>('@leather.io/stacks');
  return {
    readStacksTransaction(...args: Parameters<typeof actual.readStacksTransaction>) {
      const result = actual.readStacksTransaction(...args);
      if (!result.ok || !fault.change) return result;
      return { ok: true, reading: { ...result.reading, ...fault.change } };
    },
  };
});

const privateKey = `${'0123456789abcdef'.repeat(4)}01`;
const sender = privateKeyToAddress(privateKey, 'testnet');
const context: StacksTransactionApprovalContext = {
  requester: { source: 'internal' },
  signingAccount: { address: sender, index: 0, signer: 'software' },
  expectedSender: { kind: 'single-sig' },
  network: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
  chainId: ChainId.Testnet,
};

async function approveWithFault(change: Record<string, unknown> | null) {
  const transaction = await makeUnsignedSTXTokenTransfer({
    publicKey: compressPublicKey(privateKeyToPublic(privateKey)),
    recipient: 'ST3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SK5QGMWP',
    amount: 1000n,
    fee: 200n,
    nonce: 7n,
    network: 'testnet',
  });
  fault.change = change;
  return createStacksTransactionApproval(transaction.serialize(), context);
}

describe('createStacksTransactionApproval with a reading that breaks its contract', () => {
  afterEach(() => {
    fault.change = null;
  });

  test('is ready when the reading is sound', async () => {
    const result = await approveWithFault(null);
    expect(result.ok && result.approval.state.status).toBe('ready');
  });

  test.each([
    ['a missing signable', { signable: undefined }],
    ['no signable and no refusal', { signable: null }],
    ['an unknown refusal', { refusals: ['made-up'], signable: null }],
    ['an unknown refusal next to a signable', { refusals: ['made-up'] }],
    ['an inherited name as a refusal', { refusals: ['toString'], signable: null }],
    ['an unknown caution', { cautions: ['made-up'] }],
    ['an inherited name as a caution', { cautions: ['constructor'] }],
    ['high-fee listed as a caution', { cautions: ['high-fee'] }],
    ['a refusal listed as a caution', { cautions: ['self-transfer'] }],
    ['a caution listed as a refusal', { refusals: ['unprotected-staking'], signable: null }],
  ])('fails on %s', async (_name, change) => {
    expect(await approveWithFault(change)).toEqual({ ok: false, reason: 'internal-error' });
  });

  test('blocks on a known refusal even when the reading still carries a signable', async () => {
    const result = await approveWithFault({ refusals: ['self-transfer'] });
    expect(result.ok && result.approval.state).toEqual({
      status: 'blocked',
      reasons: ['self-transfer'],
    });
  });

  test('lists each warning once, in a fixed order, whatever order the reading gives', async () => {
    const result = await approveWithFault({
      cautions: [
        'vault-signer-unverified',
        'vault-repeated-key',
        'unreadable-pox-address',
        'unreadable-payout-settings',
        'argument-network-mismatch',
        'unspecified-pox-action',
        'unbounded-sender-outflow',
        'unprotected-staking',
        'unrestricted-post-condition-mode',
        'unprotected-staking',
      ],
      fee: { payer: 'sender', senderFee: 10n ** 15n, sponsorFee: null },
    });
    expect(result.ok && result.approval.state).toMatchObject({
      status: 'warned',
      reasons: [
        'unrestricted-post-condition-mode',
        'unprotected-staking',
        'unbounded-sender-outflow',
        'unspecified-pox-action',
        'argument-network-mismatch',
        'unreadable-payout-settings',
        'unreadable-pox-address',
        'high-fee',
        'vault-repeated-key',
        'vault-signer-unverified',
      ],
    });
  });
});
