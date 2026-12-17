import { TEST_TESTNET_ACCOUNT_2_BTC_ADDRESS } from '@tests/mocks/constants';
import { mockTestAccountBtcBroadcastTransaction } from '@tests/mocks/mock-bitcoin-tx';
import { mockMainnetNsTransactionsTestAccount } from '@tests/mocks/mock-utxos';
import { SendCryptoAssetSelectors } from '@tests/selectors/send.selectors';
import { SharedComponentsSelectors } from '@tests/selectors/shared-component.selectors';
import { expectToSettleAt, getDisplayerAddress, withNbsp } from '@tests/utils';

import { BITCOIN_API_BASE_URL_TESTNET4, BtcFeeType } from '@leather.io/models';

import { RouteUrls } from '@shared/route-urls';

import { test } from '../../fixtures/fixtures';

test.describe('send btc', () => {
  test.beforeEach(
    async ({ extensionId, globalPage, homePage, onboardingPage, sendPage, networkPage }) => {
      await globalPage.setupAndUseApiCalls(extensionId);
      await onboardingPage.signInWithTestAccount(extensionId);
      await networkPage.selectTestnet();
      await homePage.sendButton.click();
      await sendPage.selectBtcAndGoToSendForm();
      await sendPage.waitForSendPageReady();
    }
  );

  test.describe('btc send form', () => {
    test('that it shows preview of tx details to be confirmed', async ({ sendPage }) => {
      await sendPage.amountInput.fill('0.00006');
      await sendPage.recipientInput.fill(TEST_TESTNET_ACCOUNT_2_BTC_ADDRESS);

      await sendPage.previewBitcoinTransaction();
      await sendPage.feesListItem.filter({ hasText: BtcFeeType.Low }).click();

      await test.expect(sendPage.confirmationDetails).toBeVisible();
    });

    test('that recipient input is trimmed correctly', async ({ sendPage }) => {
      await sendPage.amountInput.fill('0.00006');
      await sendPage.recipientInput.fill(' ' + TEST_TESTNET_ACCOUNT_2_BTC_ADDRESS + ' ');
      await sendPage.recipientInput.blur();
      await sendPage.previewBitcoinTransaction();
      await sendPage.feesListItem.filter({ hasText: BtcFeeType.Low }).click();

      const displayerAddress = await getDisplayerAddress(sendPage.confirmationDetailsRecipient);
      test.expect(displayerAddress).toEqual(TEST_TESTNET_ACCOUNT_2_BTC_ADDRESS);
    });

    test('that asset value and recipient on preview match input', async ({ sendPage }) => {
      const amount = '0.00006';
      const amountSymbol = 'BTC';

      await sendPage.amountInput.fill(amount);
      await sendPage.recipientInput.fill(TEST_TESTNET_ACCOUNT_2_BTC_ADDRESS);
      await sendPage.recipientInput.blur();

      await sendPage.previewBitcoinTransaction();
      await sendPage.feesListItem.filter({ hasText: BtcFeeType.Low }).click();

      const displayerAddress = await getDisplayerAddress(sendPage.confirmationDetailsRecipient);
      test.expect(displayerAddress).toEqual(TEST_TESTNET_ACCOUNT_2_BTC_ADDRESS);

      const confirmationAssetValue = sendPage.confirmationDetails.getByTestId(
        SharedComponentsSelectors.InfoCardAssetValue
      );
      await test.expect(confirmationAssetValue).toHaveText(withNbsp(`${amount} ${amountSymbol}`));
    });

    test('that fee value on preview match chosen one', async ({ sendPage }) => {
      await sendPage.amountInput.fill('0.00006');
      await sendPage.recipientInput.fill(TEST_TESTNET_ACCOUNT_2_BTC_ADDRESS);

      await sendPage.previewBitcoinTransaction();

      const feeType = BtcFeeType.Standard;
      const fee = await sendPage.feesListItem
        .filter({ hasText: feeType })
        .getByTestId(SharedComponentsSelectors.FeesListItemFeeValue)
        .innerText();

      await sendPage.feesListItem.filter({ hasText: feeType }).click();

      const confirmationFee = await sendPage.confirmationDetails
        .getByTestId(SendCryptoAssetSelectors.ConfirmationDetailsFee)
        .getByTestId(SharedComponentsSelectors.InfoCardRowValue)
        .innerText();

      test.expect(fee).toContain(confirmationFee);
    });

    test('that confirming the review broadcasts the send once', async ({ context, sendPage }) => {
      const broadcastTxid = mockMainnetNsTransactionsTestAccount[0].txid;
      const broadcastUrl = `${BITCOIN_API_BASE_URL_TESTNET4}/tx`;
      const broadcasts: string[] = [];
      sendPage.page.on('request', request => {
        if (request.method() === 'POST' && request.url() === broadcastUrl)
          broadcasts.push(request.url());
      });
      await mockTestAccountBtcBroadcastTransaction(sendPage.page);
      await context.route(`**/tx/${broadcastTxid}`, route => route.fulfill({ body: '' }));

      await sendPage.amountInput.fill('0.00006');
      await sendPage.recipientInput.fill(TEST_TESTNET_ACCOUNT_2_BTC_ADDRESS);
      await sendPage.previewBitcoinTransaction();
      await sendPage.feesListItem.filter({ hasText: BtcFeeType.Low }).click();

      await test.expect(sendPage.confirmationDetails).toBeVisible();
      test.expect(broadcasts).toHaveLength(0);

      await sendPage.infoCardButton.dblclick();
      await test
        .expect(sendPage.page.getByTestId(SendCryptoAssetSelectors.TaprootUtxoWarningDialog))
        .toBeVisible();
      await sendPage.page
        .getByRole('dialog')
        .getByRole('button', { name: 'I understand, continue' })
        .click();

      await test
        .expect(sendPage.page)
        .toHaveURL(new RegExp(RouteUrls.SentBtcTxSummary.replace(':txId', broadcastTxid)));
      await test.expect(sendPage.page.getByText('Sent', { exact: true })).toBeVisible();
      await expectToSettleAt(() => Promise.resolve(broadcasts.length), 1);

      const [explorerPage] = await Promise.all([
        context.waitForEvent('page'),
        sendPage.page.getByRole('button', { name: 'View details' }).click(),
      ]);
      await test.expect(explorerPage).toHaveURL(new RegExp(`/tx/${broadcastTxid}$`));
      await explorerPage.close();

      await sendPage.page.goBack();
      await test.expect(sendPage.feesListItem.first()).toBeVisible();
      await test.expect(sendPage.confirmationDetails).toBeHidden();
    });
  });
});
