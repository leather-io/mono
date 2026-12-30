import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';

import { hexToBytes } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';
import { SendCryptoAssetSelectors } from '@tests/selectors/send.selectors';
import { SharedComponentsSelectors } from '@tests/selectors/shared-component.selectors';
import { Stack } from 'leather-styles/jsx';

import {
  breakDownSpendBySource,
  decodeBitcoinTx,
  summarizeSpendSources,
} from '@leather.io/bitcoin';
import type { CryptoCurrency } from '@leather.io/models';
import { Button } from '@leather.io/ui';
import {
  baseCurrencyAmountInQuote,
  createMoney,
  createMoneyFromDecimal,
  satToBtc,
} from '@leather.io/utils';

import { RouteUrls } from '@shared/route-urls';
import { analytics } from '@shared/utils/analytics';

import { formatCurrency } from '@app/common/currency-formatter';
import { useRouteState } from '@app/common/hooks/use-route-state';
import { FormAddressDisplayer } from '@app/components/address-displayer/form-address-displayer';
import {
  InfoCardAssetValue,
  InfoCardRow,
  InfoCardSeparator,
} from '@app/components/info-card/info-card';
import { Card, Content, Page } from '@app/components/layout';
import { SpendSourcesBreakdownRows } from '@app/components/spend-sources/spend-sources-breakdown-rows';
import { SpendSourcesTaprootCallout } from '@app/components/spend-sources/spend-sources-taproot-callout';
import {
  CheckUnavailableCallout,
  RecipientRefusedCallout,
  SendReviewAction,
} from '@app/features/compliance-review/send-review-compliance';
import { useComplianceVerdict } from '@app/features/compliance-review/use-compliance-verdict';
import { PageHeader } from '@app/features/container/headers/page.header';
import { invalidateActivityQueries } from '@app/query/activity/blockchain-activity.query';
import { useBitcoinBroadcastTransaction } from '@app/query/bitcoin/transaction/use-bitcoin-broadcast-transaction';
import { useMatchWalletUtxos } from '@app/query/bitcoin/utxos/use-match-wallet-utxos';
import { useCurrentUtxos } from '@app/query/bitcoin/utxos/utxos.hooks';
import { useCryptoCurrencyMarketData } from '@app/query/common/market-data/market-data.hooks';

import type { BtcSentSummaryState } from '../../../sent-summary/btc-sent-summary';
import {
  type BtcBroadcastConfirmationRouteState,
  btcConfirmationRouteStateSchema,
  useSendFormNavigate,
} from '../../hooks/use-send-form-navigate';
import { BtcProposeConfirmation } from './btc-propose-confirmation';

const symbol: CryptoCurrency = 'BTC';

export function BtcSendFormConfirmation() {
  const state = useRouteState(btcConfirmationRouteStateSchema.nullable().catch(null));
  if (!state)
    return <Navigate to={RouteUrls.SendCryptoAssetForm.replace(':symbol', 'btc')} replace />;
  if (state.mode === 'propose') return <BtcProposeConfirmation state={state} />;
  return <BtcBroadcastConfirmation state={state} />;
}

interface BtcBroadcastConfirmationProps {
  state: BtcBroadcastConfirmationRouteState;
}

function BtcBroadcastConfirmation({ state }: BtcBroadcastConfirmationProps) {
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const navigate = useNavigate();
  const { tx, recipient, fee, time: arrivesIn, feeRowValue } = state;
  const { verdict: recipientVerdict, checkAgain } = useComplianceVerdict(
    [recipient],
    'send_form_btc'
  );

  const transaction = useMemo(() => btc.Transaction.fromRaw(hexToBytes(tx)), [tx]);

  const { refetchUtxos } = useCurrentUtxos();

  const btcMarketData = useCryptoCurrencyMarketData('BTC');
  const { broadcastTx } = useBitcoinBroadcastTransaction();

  const decodedTx = decodeBitcoinTx(transaction.hex);

  const matchWalletUtxos = useMatchWalletUtxos();
  const spendSources = summarizeSpendSources(matchWalletUtxos(decodedTx.inputs));

  const nav = useSendFormNavigate();

  const transferAmount = satToBtc(String(decodedTx.outputs[0].amount)).toString();
  const txFiatValue = formatCurrency(
    baseCurrencyAmountInQuote(createMoneyFromDecimal(Number(transferAmount), symbol), btcMarketData)
  );
  const txFiatValueSymbol = btcMarketData.price.symbol;

  const feeInBtc = satToBtc(fee);
  const totalSpend = formatCurrency(
    createMoneyFromDecimal(Number(transferAmount) + Number(feeInBtc), symbol),
    { preset: 'pad-decimals' }
  );
  const sendingValue = formatCurrency(createMoneyFromDecimal(Number(transferAmount), symbol), {
    preset: 'pad-decimals',
  });
  const spendSourcesBreakdown = breakDownSpendBySource(
    spendSources,
    createMoney(Number(decodedTx.outputs[0].amount) + Number(fee), symbol)
  );

  async function initiateTransaction() {
    setIsBroadcasting(true);
    await broadcastTx({
      tx: transaction.hex,
      async onSuccess(txid) {
        analytics.track('broadcast_transaction', {
          symbol: 'btc',
          amount: Number(transferAmount),
          fee,
          inputs: decodedTx.inputs.length,
          outputs: decodedTx.inputs.length,
        });
        await refetchUtxos();
        void navigate(RouteUrls.SentBtcTxSummary.replace(':txId', `${txid}`), {
          state: formBtcTxSummaryState(txid),
        });

        // invalidate txs query after some time to ensure that the new tx will be shown in the list
        setTimeout(() => void invalidateActivityQueries(), 2000);
      },
      onError(e) {
        analytics.track('broadcast_btc_error', {
          error: e,
        });
        void nav.toErrorPage(e);
      },
    });
    setIsBroadcasting(false);
  }

  function formBtcTxSummaryState(txId: string): BtcSentSummaryState {
    return {
      txId,
      recipient,
      txValue: transferAmount,
      arrivesIn,
      totalSpend,
      symbol,
      sendingValue,
      txFiatValue,
      txFiatValueSymbol,
      feeRowValue,
    };
  }

  return (
    <>
      <PageHeader title="Review" />
      <Content>
        <Page>
          <Card
            contentStyle={{
              p: 'space.00',
            }}
            dataTestId={SendCryptoAssetSelectors.ConfirmationDetails}
            footer={
              <SendReviewAction verdict={recipientVerdict} onCheckAgain={checkAgain}>
                <Button
                  data-testid={SharedComponentsSelectors.InfoCardButton}
                  aria-busy={isBroadcasting}
                  onClick={() => void initiateTransaction()}
                  width="100%"
                >
                  Confirm and send transaction
                </Button>
              </SendReviewAction>
            }
          >
            <SpendSourcesTaprootCallout summary={spendSources} mt="space.05" mx="space.05" />

            {recipientVerdict === 'unavailable' && <CheckUnavailableCallout />}
            {recipientVerdict === 'refused' ? (
              <RecipientRefusedCallout action="send" />
            ) : (
              <InfoCardAssetValue
                data-testid={SendCryptoAssetSelectors.ConfirmationDetailsAssetValue}
                fiatSymbol={txFiatValueSymbol}
                fiatValue={txFiatValue}
                mb="space.06"
                mt="space.05"
                px="space.05"
                symbol={symbol}
                value={transferAmount}
              />
            )}

            <Stack pb="space.06" px="space.06" width="100%">
              <InfoCardRow
                title="To"
                value={<FormAddressDisplayer address={recipient} />}
                data-testid={SendCryptoAssetSelectors.ConfirmationDetailsRecipient}
              />
              <InfoCardSeparator />
              <InfoCardRow title="Total spend" value={totalSpend} />
              <SpendSourcesBreakdownRows breakdown={spendSourcesBreakdown} />
              <InfoCardRow title="Sending" value={sendingValue} />
              <InfoCardRow
                title="Fee"
                value={feeRowValue}
                data-testid={SendCryptoAssetSelectors.ConfirmationDetailsFee}
              />
              {arrivesIn && <InfoCardRow title="Estimated confirmation time" value={arrivesIn} />}
            </Stack>
          </Card>
        </Page>
      </Content>
    </>
  );
}
