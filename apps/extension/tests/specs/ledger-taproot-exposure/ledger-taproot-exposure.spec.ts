import { expect } from '@playwright/test';
import { TEST_ACCOUNT_1_TAPROOT_ADDRESS } from '@tests/mocks/constants';
import {
  mockLeatherBitcoinTransactions,
  mockLeatherMixedInputSendTx,
  mockLeatherTaprootOnlyReceiveTx,
  mockLeatherTaprootOnlySendTx,
} from '@tests/mocks/mock-leather-btc-txs';
import { mockMixedUtxoRequests } from '@tests/mocks/mock-utxos';
import { makeLedgerTestAccountWalletState } from '@tests/page-object-models/onboarding.page';
import { ActivitySelectors } from '@tests/selectors/activity.selectors';
import { HomePageSelectors } from '@tests/selectors/home.selectors';
import { expectToSettleAt } from '@tests/utils';

import { minusSign } from '@leather.io/utils';

import { makeLedgerTaprootExposureMessageId } from '@app/pages/home/components/ledger-taproot-exposure.utils';

import { test } from '../../fixtures/fixtures';

const twoTaprootSends = [
  mockLeatherTaprootOnlySendTx,
  mockLeatherMixedInputSendTx,
  mockLeatherTaprootOnlyReceiveTx,
];
const thirdTaprootSend = {
  ...mockLeatherTaprootOnlySendTx,
  txid: 'f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7',
};
const threeTaprootSends = [...twoTaprootSends, thirdTaprootSend];
const oneTaprootSend = [mockLeatherTaprootOnlySendTx, mockLeatherTaprootOnlyReceiveTx];
const fundedTaprootAddressUtxos = [
  {
    txid: 'b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6a7c8d9e0f1a2b3',
    vout: 0,
    value: '150000',
    height: 810600,
    address: TEST_ACCOUNT_1_TAPROOT_ADDRESS,
    path: "m/86'/0'/0'/0/0",
  },
];

const testnetTaprootAddress = 'tb1putuzj9lyfcm8fef9jpy85nmh33cxuq9u6wyuk536t9kemdk37yjqv7wqm8';
const testnetTaprootKeyOrigin = "e87a850b/86'/1'/0'";
const testnetNativeSegwitKeyOrigin = "e87a850b/84'/1'/0'";

function toTestnetTaprootTx(tx: typeof mockLeatherTaprootOnlySendTx) {
  return {
    ...tx,
    vin: tx.vin.map(input =>
      input.address === TEST_ACCOUNT_1_TAPROOT_ADDRESS
        ? { ...input, address: testnetTaprootAddress }
        : input
    ),
  };
}

function makeTestnetLedgerWalletState() {
  const state = makeLedgerTestAccountWalletState(['bitcoin', 'stacks']);
  const mainnetTaprootKeychain = state.keychains.entities["e87a850b/86'/0'/0'"];
  const mainnetNativeSegwitKeychain = state.keychains.entities["e87a850b/84'/0'/0'"];
  return {
    ...state,
    networks: { ...state.networks, currentNetworkId: 'testnet4' },
    keychains: {
      ids: [...state.keychains.ids, testnetTaprootKeyOrigin, testnetNativeSegwitKeyOrigin],
      entities: {
        ...state.keychains.entities,
        [testnetTaprootKeyOrigin]: {
          ...mainnetTaprootKeychain,
          descriptor: mainnetTaprootKeychain.descriptor.replace("86'/0'/0'", "86'/1'/0'"),
        },
        [testnetNativeSegwitKeyOrigin]: {
          ...mainnetNativeSegwitKeychain,
          descriptor: mainnetNativeSegwitKeychain.descriptor.replace("84'/0'/0'", "84'/1'/0'"),
        },
      },
    },
  };
}

const ordinalsCalloutMessageId = 'ordinals-runes-sunset';
const ordinalsCalloutTitle =
  'Leather no longer supports Ordinals, Runes, BRC-20, SRC-20, and Stamps';

test.describe('Ledger taproot exposure callout', () => {
  test.beforeEach(async ({ extensionId, globalPage }) => {
    await globalPage.setupAndUseApiCalls(extensionId);
  });

  test('warns a Ledger account whose taproot address has sent twice', async ({
    context,
    extensionId,
    onboardingPage,
    page,
  }) => {
    await mockLeatherBitcoinTransactions(context, twoTaprootSends);
    await mockMixedUtxoRequests(context, fundedTaprootAddressUtxos);
    await onboardingPage.signInWithLedgerAccount(
      extensionId,
      makeLedgerTestAccountWalletState(['bitcoin', 'stacks'])
    );

    const callout = page.getByTestId(HomePageSelectors.LedgerTaprootExposureCallout);
    await expect(callout).toBeVisible();
    await expect(callout).toContainText('Update your Ledger Bitcoin app');
    await expect(callout).toContainText("This account's Taproot address has sent 2 transactions.");
  });

  test('sits in the Tokens tab directly above the ordinals callout', async ({
    context,
    extensionId,
    onboardingPage,
    page,
  }) => {
    await mockLeatherBitcoinTransactions(context, twoTaprootSends);
    await mockMixedUtxoRequests(context, fundedTaprootAddressUtxos);
    await onboardingPage.signInWithLedgerAccount(
      extensionId,
      makeLedgerTestAccountWalletState(['bitcoin', 'stacks'])
    );

    const assetList = page.getByTestId(HomePageSelectors.AssetList);
    const callout = assetList.getByTestId(HomePageSelectors.LedgerTaprootExposureCallout);
    const ordinalsCallout = assetList.getByText(ordinalsCalloutTitle, { exact: true });
    await expect(callout).toBeVisible();
    await expect(ordinalsCallout).toBeVisible();

    await expect
      .poll(async () => {
        const calloutBox = await callout.boundingBox();
        const ordinalsBox = await ordinalsCallout.boundingBox();
        if (!calloutBox || !ordinalsBox) return null;
        return ordinalsBox.y - (calloutBox.y + calloutBox.height);
      })
      .toBeGreaterThan(0);
  });

  test('shows alone when the ordinals callout has been dismissed', async ({
    context,
    extensionId,
    onboardingPage,
    page,
  }) => {
    await mockLeatherBitcoinTransactions(context, twoTaprootSends);
    await mockMixedUtxoRequests(context, fundedTaprootAddressUtxos);
    const state = makeLedgerTestAccountWalletState(['bitcoin', 'stacks']);
    await onboardingPage.signInWithLedgerAccount(extensionId, {
      ...state,
      settings: { ...state.settings, dismissedMessages: [ordinalsCalloutMessageId] },
    });

    await expect(page.getByTestId(HomePageSelectors.LedgerTaprootExposureCallout)).toBeVisible();
    await expectToSettleAt(() => page.getByText(ordinalsCalloutTitle, { exact: true }).count(), 0);
  });

  test('is absent from the Activity tab', async ({
    context,
    extensionId,
    homePage,
    onboardingPage,
    page,
  }) => {
    await mockLeatherBitcoinTransactions(context, twoTaprootSends);
    await mockMixedUtxoRequests(context, fundedTaprootAddressUtxos);
    await onboardingPage.signInWithLedgerAccount(
      extensionId,
      makeLedgerTestAccountWalletState(['bitcoin', 'stacks'])
    );
    await expect(page.getByTestId(HomePageSelectors.LedgerTaprootExposureCallout)).toBeVisible();
    await homePage.clickActivityTab();

    await expect(page.getByTestId(HomePageSelectors.LedgerTaprootExposureCallout)).toHaveCount(0);
  });

  test('is hidden for a Ledger account with a single taproot send', async ({
    context,
    extensionId,
    homePage,
    onboardingPage,
    page,
  }) => {
    await mockLeatherBitcoinTransactions(context, oneTaprootSend);
    await mockMixedUtxoRequests(context, fundedTaprootAddressUtxos);
    await onboardingPage.signInWithLedgerAccount(
      extensionId,
      makeLedgerTestAccountWalletState(['bitcoin', 'stacks'])
    );
    await homePage.clickActivityTab();
    await expect(
      page
        .getByTestId(ActivitySelectors.ActivityList)
        .getByText(`${minusSign} 0.00198`, { exact: true })
    ).toBeVisible();
    await homePage.clickTokensTab();
    await expect(page.getByText(ordinalsCalloutTitle, { exact: true })).toBeVisible();

    await expectToSettleAt(
      () => page.getByTestId(HomePageSelectors.LedgerTaprootExposureCallout).count(),
      0
    );
  });

  test('is hidden once the taproot address holds no unspent outputs', async ({
    context,
    extensionId,
    homePage,
    onboardingPage,
    page,
  }) => {
    await mockLeatherBitcoinTransactions(context, twoTaprootSends);
    await mockMixedUtxoRequests(context, []);
    await onboardingPage.signInWithLedgerAccount(
      extensionId,
      makeLedgerTestAccountWalletState(['bitcoin', 'stacks'])
    );
    await homePage.clickActivityTab();
    await expect(
      page
        .getByTestId(ActivitySelectors.ActivityList)
        .getByText(`${minusSign} 0.00198`, { exact: true })
    ).toBeVisible();
    await homePage.clickTokensTab();

    await expectToSettleAt(
      () => page.getByTestId(HomePageSelectors.LedgerTaprootExposureCallout).count(),
      0
    );
  });

  test('is hidden for a software wallet with the same transactions', async ({
    context,
    extensionId,
    onboardingPage,
    page,
  }) => {
    await mockLeatherBitcoinTransactions(context, twoTaprootSends);
    await mockMixedUtxoRequests(context, fundedTaprootAddressUtxos);
    await onboardingPage.signInWithTestAccount(extensionId);
    await expect(page.getByText(ordinalsCalloutTitle, { exact: true })).toBeVisible();

    await expectToSettleAt(
      () => page.getByTestId(HomePageSelectors.LedgerTaprootExposureCallout).count(),
      0
    );
  });

  test('stays dismissed after a reload and returns when the send count grows', async ({
    context,
    extensionId,
    onboardingPage,
    page,
  }) => {
    await mockLeatherBitcoinTransactions(context, twoTaprootSends);
    await mockMixedUtxoRequests(context, fundedTaprootAddressUtxos);
    await onboardingPage.signInWithLedgerAccount(
      extensionId,
      makeLedgerTestAccountWalletState(['bitcoin', 'stacks'])
    );

    const callout = page.getByTestId(HomePageSelectors.LedgerTaprootExposureCallout);
    await expect(callout).toBeVisible();

    await page.getByRole('button', { name: 'Dismiss', exact: true }).first().click();
    await expect(callout).toHaveCount(0);

    await expect
      .poll(async () =>
        page.evaluate(
          async messageId => {
            const stored = await chrome.storage.local.get('persist:root');
            const persistedRoot: unknown = stored['persist:root'];
            if (persistedRoot === undefined) return false;
            return JSON.stringify(persistedRoot).includes(messageId);
          },
          makeLedgerTaprootExposureMessageId({
            address: TEST_ACCOUNT_1_TAPROOT_ADDRESS,
            sendCount: 2,
          })
        )
      )
      .toBe(true);

    await page.goto(`chrome-extension://${extensionId}/index.html`);
    await expect(page.getByTestId(HomePageSelectors.TokensTabBtn)).toBeVisible();
    await expectToSettleAt(() => callout.count(), 0);

    await mockLeatherBitcoinTransactions(context, threeTaprootSends);
    await page.goto(`chrome-extension://${extensionId}/index.html`);

    await expect(callout).toBeVisible();
    await expect(callout).toContainText("This account's Taproot address has sent 3 transactions.");
  });

  test('is hidden on testnet for a Ledger account with two taproot sends', async ({
    context,
    extensionId,
    homePage,
    onboardingPage,
    page,
  }) => {
    await mockLeatherBitcoinTransactions(context, [
      toTestnetTaprootTx(mockLeatherTaprootOnlySendTx),
      toTestnetTaprootTx(mockLeatherMixedInputSendTx),
    ]);
    await mockMixedUtxoRequests(context, [
      {
        ...fundedTaprootAddressUtxos[0],
        address: testnetTaprootAddress,
        path: "m/86'/1'/0'/0/0",
      },
    ]);
    await onboardingPage.signInWithLedgerAccount(extensionId, makeTestnetLedgerWalletState());
    await homePage.clickActivityTab();
    await expect(
      page
        .getByTestId(ActivitySelectors.ActivityList)
        .getByText(`${minusSign} 0.00198`, { exact: true })
    ).toBeVisible();
    await homePage.clickTokensTab();

    await expectToSettleAt(
      () => page.getByTestId(HomePageSelectors.LedgerTaprootExposureCallout).count(),
      0
    );
  });
});
