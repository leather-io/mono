import { bytesToHex } from '@noble/hashes/utils';
import { type BrowserContext, type Page, expect } from '@playwright/test';
import { privateKeyToAddress } from '@stacks/transactions';
import { requestLeatherProvider } from '@tests/leather-provider';
import {
  TEST_ACCOUNT_SECRET_KEY,
  getConnectedTestAppPermissionsState,
  testFingerprint,
} from '@tests/page-object-models/onboarding.page';
import { PqVaultActionSelectors } from '@tests/selectors/requests.selectors';
import { expectToSettleAt } from '@tests/utils';

import { deriveRootKeychainFromMnemonicSync } from '@leather.io/crypto';
import {
  derivePqVaultPublicKey,
  deriveStxPrivateKey,
  makePqVaultDerivationPath,
  signPqVaultSeedMessage,
} from '@leather.io/stacks';

import { test } from '../../fixtures/fixtures';

const whitelistedOrigin = 'https://app.leather.io';
const vaultContractAddress = 'ST22AD155SXP2B6GKCVAXKXW0RC6MVE6YWFRSQV80';
const vaultContractName = 'pqstx';
const primaryTestnetChainId = 2147483648;
const permissionDeniedCode = 7;
const userRejectionCode = 4001;
const serializedNone = '0x09';

function deriveExpectedVaultKey() {
  const rootKeychain = deriveRootKeychainFromMnemonicSync(TEST_ACCOUNT_SECRET_KEY);
  const owner = privateKeyToAddress(
    deriveStxPrivateKey({ keychain: rootKeychain, index: 0 }),
    'testnet'
  );
  const { privateKey } = rootKeychain.derive(makePqVaultDerivationPath(0, 0));
  if (!privateKey) throw new Error('Expected a vault private key');
  const key = derivePqVaultPublicKey({
    seedSignature: signPqVaultSeedMessage(bytesToHex(privateKey)),
    chainId: primaryTestnetChainId,
    vault: `${vaultContractAddress}.${vaultContractName}`,
    owner,
  });
  return bytesToHex(key);
}

function getPrimaryTestnetState() {
  return {
    networks: { ids: [], entities: {}, currentNetworkId: 'primaryTestnet' },
    appPermissions: {
      ids: ['app.leather.io'],
      entities: {
        'app.leather.io': {
          origin: 'app.leather.io',
          fingerprint: testFingerprint,
          accountIndex: 0,
          requestedAccounts: '2024-01-01T00:00:00.000Z',
          networkMode: 'testnet',
        },
      },
    },
  };
}

async function stubWhitelistedOriginPage(context: BrowserContext) {
  await context.route(
    url => url.hostname === 'app.leather.io',
    route =>
      route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><html><head><title>Leather</title></head><body></body></html>',
      })
  );
}

async function mockNoVault(context: BrowserContext) {
  await context.route(
    `**/v2/contracts/call-read/${vaultContractAddress}/${vaultContractName}/get-vault**`,
    route => route.fulfill({ json: { okay: true, result: serializedNone } })
  );
}

async function openWhitelistedDappPage(context: BrowserContext) {
  const dappPage = await context.newPage();
  await dappPage.goto(whitelistedOrigin);
  await dappPage.waitForFunction(() => Boolean(window.LeatherProvider));
  return dappPage;
}

async function clickInApprover(context: BrowserContext, testId: PqVaultActionSelectors) {
  const popup = await context.waitForEvent('page');
  const button = popup.getByTestId(testId);
  await expect(button).toBeEnabled();
  await button.click({ noWaitAfter: true });
}

function requestVaultAction(page: Page, params: unknown) {
  return page.evaluate(requestLeatherProvider, { method: 'stx_signPqVaultAction', params });
}

test.describe('stx_signPqVaultAction', () => {
  test.describe('from an allowlisted origin', () => {
    test.beforeEach(async ({ extensionId, globalPage, onboardingPage, context }) => {
      await globalPage.setupAndUseApiCalls(extensionId);
      await stubWhitelistedOriginPage(context);
      await mockNoVault(context);
      await onboardingPage.signInWithTestAccount(extensionId, getPrimaryTestnetState());
    });

    test('register returns the vault key the package derives for the account', async ({
      context,
    }) => {
      const dappPage = await openWhitelistedDappPage(context);

      const [result] = await Promise.all([
        requestVaultAction(dappPage, { action: 'register' }),
        clickInApprover(context, PqVaultActionSelectors.ApproveBtn),
      ]);

      expect(result).toMatchObject({ result: { key: deriveExpectedVaultKey() } });
    });

    test('Cancel returns 4001', async ({ context }) => {
      const dappPage = await openWhitelistedDappPage(context);

      const [result] = await Promise.all([
        requestVaultAction(dappPage, { action: 'register' }),
        clickInApprover(context, PqVaultActionSelectors.CancelBtn),
      ]);

      expect(result).toMatchObject({ error: { code: userRejectionCode } });
    });
  });

  test.describe('from an origin outside the allowlist', () => {
    test.beforeEach(async ({ extensionId, globalPage, onboardingPage, page }) => {
      await globalPage.setupAndUseApiCalls(extensionId);
      await onboardingPage.signInWithTestAccount(extensionId, {
        ...getPrimaryTestnetState(),
        ...getConnectedTestAppPermissionsState(),
      });
      await page.goto('localhost:3000');
    });

    test('answers error 7 and opens no popup', async ({ page, context }) => {
      const pageCount = context.pages().length;

      const result = await requestVaultAction(page, { action: 'register' });

      expect(result).toMatchObject({ error: { code: permissionDeniedCode } });
      await expectToSettleAt(() => Promise.resolve(context.pages().length), pageCount);
    });
  });
});
