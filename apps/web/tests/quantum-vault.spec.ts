import { type Page, expect } from '@playwright/test';

import { test } from './fixtures';

const testnetAddressFlag = 'leather-mock-quantumvault-testnet-address';
const scenarioFlag = 'leather-mock-quantumvault-scenario';
const withdrawNextKeyFlag = 'leather-mock-quantumvault-withdraw-next-key';
const mockVaultKey = `0000000c00000004${'ab'.repeat(40)}`;
const someBufferPrefix = '0a0200000030';

type Scenario = 'no-vault' | 'vault' | 'leaf-31' | 'pending';

async function setMockFlag(page: Page, key: string, value: string) {
  await page.evaluate(
    ([flagKey, flagValue]) => localStorage.setItem(flagKey, flagValue),
    [key, value]
  );
}

async function openVaultWithTestnetAccount(page: Page, scenario: Scenario) {
  await setMockFlag(page, testnetAddressFlag, 'true');
  await setMockFlag(page, scenarioFlag, scenario);
  await page.goto('/quantumvault');
  await page.getByRole('button', { name: 'Connect' }).click();
  await page.getByRole('button', { name: 'Resolve' }).click();
  await expect(page.getByTestId('quantum-vault-balances')).toBeVisible();
}

function requestList(page: Page) {
  return page.getByTestId('quantum-vault-requests');
}

async function resolveRequest(page: Page, method: string, answered: number) {
  await expect(page.getByRole('heading', { name: method })).toBeVisible();
  await page.getByRole('button', { name: 'Resolve' }).click();
  await expect(requestList(page).getByText('Answered', { exact: true })).toHaveCount(answered);
}

async function resolveLastRequest(page: Page, method: string) {
  await expect(page.getByRole('heading', { name: method })).toBeVisible();
  await page.getByRole('button', { name: 'Resolve' }).click();
  await expect(page.getByTestId('quantum-vault-activities')).toBeVisible();
}

function countVaultLinks(page: Page) {
  return page.evaluate(() => document.querySelectorAll('a[href*="quantumvault"]').length);
}

function activity(page: Page, kind: string) {
  return page.getByTestId(`quantum-vault-activity-${kind}`);
}

test.describe('Post-quantum vault', () => {
  test('creates a vault with the first deposit', async ({ page, mode }) => {
    await mode({ mode: 'mock-installed' });
    await openVaultWithTestnetAccount(page, 'no-vault');

    await expect(page.getByTestId('quantum-vault-empty-state')).toBeVisible();
    await expect(page.getByTestId('quantum-vault-choice-withdraw')).toBeDisabled();
    await page.getByTestId('quantum-vault-create').click();
    await page.getByLabel('Amount (STX)').fill('10');
    await page.getByTestId('quantum-vault-review').click();
    await page.getByRole('button', { name: 'Sign 3 requests' }).click();

    await resolveRequest(page, 'stx_signPqVaultAction', 1);
    await resolveRequest(page, 'stx_callContract', 2);
    await resolveLastRequest(page, 'stx_callContract');

    await expect(activity(page, 'vault-key')).toBeVisible();
    await expect(activity(page, 'register')).toContainText('Create vault');
    await expect(activity(page, 'register')).toContainText('Confirmed');
    await expect(activity(page, 'deposit')).toContainText('Deposit 10 STX');
    await expect(activity(page, 'deposit')).toContainText('Confirmed');
    await expect(page.getByTestId('quantum-vault-vaulted-balance')).toContainText('10.00');
    await expect(page.getByTestId('quantum-vault-available-balance')).toContainText('990.00');
  });

  test('checks the vault key before a deposit into an existing vault', async ({ page, mode }) => {
    await mode({ mode: 'mock-installed' });
    await openVaultWithTestnetAccount(page, 'vault');

    await expect(page.getByTestId('quantum-vault-choice-deposit')).toContainText(
      '2 requests in Leather'
    );
    await page.getByTestId('quantum-vault-choice-deposit').click();
    await page.getByLabel('Amount (STX)').fill('1');
    await page.getByTestId('quantum-vault-review').click();
    await expect(requestList(page)).toContainText('Vault key check');
    await page.getByRole('button', { name: 'Sign 2 requests' }).click();

    await resolveRequest(page, 'stx_signPqVaultAction', 1);
    await resolveLastRequest(page, 'stx_callContract');

    await expect(activity(page, 'vault-key-check')).toBeVisible();
    await expect(activity(page, 'deposit')).toContainText('Confirmed');
    await expect(page.getByTestId('quantum-vault-vaulted-balance')).toContainText('251.00');
  });

  test('withdraws and passes the next key on as next-key', async ({ page, mode }) => {
    await mode({ mode: 'mock-installed' });
    await setMockFlag(page, withdrawNextKeyFlag, 'true');
    await openVaultWithTestnetAccount(page, 'vault');

    await page.getByTestId('quantum-vault-choice-withdraw').click();
    await page.getByLabel('Amount (STX)').fill('5');
    await page.getByRole('button', { name: 'Use connected address' }).click();
    await page.getByTestId('quantum-vault-review').click();
    await page.getByRole('button', { name: 'Sign 2 requests' }).click();

    await resolveRequest(page, 'stx_signPqVaultAction', 1);
    await expect(page.getByRole('heading', { name: 'stx_callContract' })).toBeVisible();
    await expect(page.getByText(`${someBufferPrefix}${mockVaultKey}`)).toBeVisible();
    await resolveLastRequest(page, 'stx_callContract');

    await expect(activity(page, 'vault-signature')).toBeVisible();
    await expect(activity(page, 'withdraw')).toContainText('Withdraw 5 STX');
    await expect(activity(page, 'withdraw')).toContainText('Confirmed');
    await expect(page.getByTestId('quantum-vault-vaulted-balance')).toContainText('245.00');
  });

  test('replaces the vault key', async ({ page, mode }) => {
    await mode({ mode: 'mock-installed' });
    await openVaultWithTestnetAccount(page, 'vault');

    await expect(page.getByTestId('quantum-vault-signatures-left')).toHaveText('29 of 32');
    await page.getByTestId('quantum-vault-choice-rotate').click();
    await page.getByTestId('quantum-vault-review').click();
    await page.getByRole('button', { name: 'Sign 2 requests' }).click();

    await resolveRequest(page, 'stx_signPqVaultAction', 1);
    await resolveLastRequest(page, 'stx_callContract');

    await expect(activity(page, 'rotate')).toContainText('Replace vault key');
    await expect(activity(page, 'rotate')).toContainText('Confirmed');
    await page.getByRole('tab', { name: /Vault/ }).click();
    await expect(page.getByTestId('quantum-vault-signatures-left')).toHaveText('32 of 32');
  });

  test('turns off withdraw while a vault call is pending', async ({ page, mode }) => {
    await mode({ mode: 'mock-installed' });
    await openVaultWithTestnetAccount(page, 'pending');

    await expect(page.getByTestId('quantum-vault-pending-note')).toBeVisible();
    await expect(page.getByTestId('quantum-vault-choice-withdraw')).toBeDisabled();
    await expect(page.getByTestId('quantum-vault-choice-rotate')).toBeDisabled();
    await expect(page.getByTestId('quantum-vault-choice-deposit')).toBeEnabled();
  });

  test('turns off withdraw at the last vault signature', async ({ page, mode }) => {
    await mode({ mode: 'mock-installed' });
    await openVaultWithTestnetAccount(page, 'leaf-31');

    await expect(page.getByTestId('quantum-vault-leaf-note')).toBeVisible();
    await expect(page.getByTestId('quantum-vault-choice-withdraw')).toBeDisabled();
    await expect(page.getByTestId('quantum-vault-choice-rotate')).toBeEnabled();
  });

  test('says the vault is not available on mainnet', async ({ page, mode }) => {
    await mode({ mode: 'mock-connected' });
    await page.goto('/quantumvault');

    await expect(page.getByTestId('quantum-vault-mainnet')).toContainText(
      'The post-quantum vault is on Primary Testnet only.'
    );
    await expect(page.getByTestId('quantum-vault-balances')).toBeHidden();
  });

  test('no navigation element links to the vault page', async ({ page, mode }) => {
    await mode({ mode: 'mock-installed' });

    await expect(page.getByRole('navigation').first()).toBeVisible();
    expect(await countVaultLinks(page)).toBe(0);
  });
});
