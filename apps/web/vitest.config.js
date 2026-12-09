import path from 'node:path';
import { defineProject } from 'vitest/config';

import { defaultVitestUnitTestingConfig } from '@leather.io/test-config';

export default defineProject({
  ...defaultVitestUnitTestingConfig,
  resolve: {
    alias: {
      '~': path.resolve(__dirname, 'app'),
      'leather-styles': path.resolve(__dirname, 'leather-styles'),
      axios: path.resolve(__dirname, 'node_modules/axios/dist/esm/axios.js'),
    },
  },
  test: {
    ...defaultVitestUnitTestingConfig.test,
    include: ['app/**/*.spec.{ts,tsx}', 'app/**/*.test.{ts,tsx}', 'workers/**/*.spec.ts'],
    environmentMatchGlobs: [
      ['app/pages/playground/shared/recipes/**/*.spec.tsx', 'jsdom'],
      ['app/features/bitcoin-staking/**/*.spec.tsx', 'jsdom'],
      ['app/pages/multisig/components/vault-activity-row.spec.tsx', 'jsdom'],
      ['app/pages/multisig/tx/components/signer-rollcall.spec.tsx', 'jsdom'],
      ['app/queries/activity/use-fetch-past-empty-activity-pages.spec.ts', 'jsdom'],
      ['app/features/multisig/vaults/use-add-account-to-wallet.spec.tsx', 'jsdom'],
      ['app/pages/multisig/account/components/account-wallet-offer.spec.tsx', 'jsdom'],
      ['app/pages/multisig/account/components/propose-transaction-modal.spec.tsx', 'jsdom'],
      ['app/pages/playground/areas/approval-flows/canvas/canvas-settings.spec.tsx', 'jsdom'],
      ['app/pages/playground/areas/approval-flows/pattern/approval-confirm.spec.tsx', 'jsdom'],
      ['app/pages/playground/areas/approval-flows/pattern/approval-ledger-sheet.spec.tsx', 'jsdom'],
      [
        'app/pages/playground/areas/approval-flows/pattern/approval-ledger-animation.spec.tsx',
        'jsdom',
      ],
      ['app/pages/multisig/vault/components/accounts-section.spec.tsx', 'jsdom'],
      ['app/pages/multisig/vault/components/share-invitations-modal.spec.tsx', 'jsdom'],
      ['app/pages/multisig/vault/vault.page.spec.tsx', 'jsdom'],
    ],
  },
});
