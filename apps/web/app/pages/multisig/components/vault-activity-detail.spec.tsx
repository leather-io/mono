// @vitest-environment jsdom
import { MemoryRouter } from 'react-router';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { harmonizeVaultActivity } from '~/features/multisig/activity/harmonize-vault-activity';

import { type MultisigTransactionSummary, defaultNetworksKeyedById } from '@leather.io/models';

import { VaultActivityDetail } from './vault-activity-detail';

vi.mock('@leather.io/bitcoin', () => ({}));
vi.mock('@leather.io/services', () => ({}));

const txId = '0x27f74baf15bcc43d0bcf039922657cfc7ad17615ab5400bda97e3813d00db2b0';

function broadcastItem() {
  const transaction: MultisigTransactionSummary = {
    id: 'tx-1',
    status: 'broadcast',
    vaultAccountId: 'account-1',
    network: 'stx:mainnet',
    proposerUserId: 'user-1',
    proposalTimestamp: 1751000000,
    nonce: 4,
    txId,
    broadcastAt: '2026-06-27T00:00:00Z',
    createdAt: '2026-06-27T00:00:00Z',
    updatedAt: '2026-06-27T00:00:00Z',
    approvalCount: 2,
    signedByMe: true,
  };
  const [item] = harmonizeVaultActivity({
    onchain: [],
    multisigTransactions: [
      {
        transaction,
        vaultId: 'vault-1',
        payloadContext: { network: transaction.network, multisigAddress: 'account-address' },
      },
    ],
  });
  return item;
}

afterEach(cleanup);

describe(VaultActivityDetail.name, () => {
  test('shows the whole transaction ID', () => {
    const item = broadcastItem();
    render(
      <MemoryRouter>
        <VaultActivityDetail
          item={{ view: item.view }}
          themeId={0}
          network={defaultNetworksKeyedById.mainnet}
          proposal={{
            status: 'broadcast',
            txId,
            proposerLabel: 'Amber',
            initiationDate: '2h ago',
          }}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(txId)).toBeTruthy();
  });
});
