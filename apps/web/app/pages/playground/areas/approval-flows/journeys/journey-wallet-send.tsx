import { useState } from 'react';

import BigNumber from 'bignumber.js';
import { Flex, Stack, styled } from 'leather-styles/jsx';

import { isValidBitcoinAddress } from '@leather.io/bitcoin';
import { isValidStacksAddress } from '@leather.io/stacks';
import { Button } from '@leather.io/ui';

import type { JourneyStep } from './journey-types';
import { journeyFeeFiat } from './journey-world';

export interface JourneySendDraft {
  amount: string;
  recipient: string;
}

interface JourneyWalletSendProps {
  step: JourneyStep;
  balances: { symbol: string; amount: string }[];
  initialDraft?: JourneySendDraft;
  onBack(): void;
  onReview(draft: JourneySendDraft): void;
}

export function sendDraftError(
  step: JourneyStep,
  balances: { symbol: string; amount: string }[],
  draft: JourneySendDraft
) {
  const transfer = step.movements.find(item => item.direction === 'out');
  if (!transfer) return 'Choose an asset to send.';
  const recipientValid =
    step.chain === 'bitcoin'
      ? isValidBitcoinAddress(draft.recipient.trim())
      : isValidStacksAddress(draft.recipient.trim());
  if (!recipientValid) return 'Enter a valid recipient address.';
  const amount = new BigNumber(draft.amount);
  if (!amount.isFinite() || !amount.isPositive() || amount.isZero())
    return 'Enter an amount greater than zero.';
  const decimals = transfer.symbol === 'STX' ? 6 : 8;
  if ((amount.decimalPlaces() ?? 0) > decimals) return `Use up to ${decimals} decimal places.`;
  const balance = balances.find(item => item.symbol === transfer.symbol);
  const balanceAmount = balance?.amount.replaceAll(',', '');
  const available = new BigNumber(balanceAmount === undefined ? 0 : balanceAmount);
  const sameAssetFee = step.fee?.symbol === transfer.symbol ? step.fee.amount : '0';
  if (amount.plus(sameAssetFee).gt(available)) return 'Insufficient balance, including the fee.';
  if (step.fee && step.fee.symbol !== transfer.symbol) {
    const feeBalance = balances.find(item => item.symbol === step.fee?.symbol);
    const feeBalanceAmount = feeBalance?.amount.replaceAll(',', '');
    const feeAvailable = new BigNumber(feeBalanceAmount === undefined ? 0 : feeBalanceAmount);
    if (feeAvailable.lt(step.fee.amount)) {
      return `Not enough ${step.fee.symbol} for the network fee.`;
    }
  }
  return undefined;
}

export function JourneyWalletSend({
  step,
  balances,
  initialDraft,
  onBack,
  onReview,
}: JourneyWalletSendProps) {
  const transfer = step.movements.find(item => item.direction === 'out');
  const initialRecipient = initialDraft?.recipient ?? step.recipient ?? '';
  const initialAmount = initialDraft?.amount ?? transfer?.amount.replaceAll(',', '') ?? '';
  const [recipient, setRecipient] = useState(initialRecipient);
  const [amount, setAmount] = useState(initialAmount);
  const [submitted, setSubmitted] = useState(false);
  const balance = balances.find(item => item.symbol === transfer?.symbol);
  const draft = { amount, recipient: recipient.trim() };
  const error = sendDraftError(step, balances, draft);
  const feeFiat = step.fee && journeyFeeFiat(step.fee);

  return (
    <Stack gap="space.05" p="space.05" height="100%" data-wallet-screen="send">
      <Flex alignItems="center" justifyContent="space-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          Back
        </Button>
        <styled.h2 textStyle="heading.04">Send {transfer?.symbol}</styled.h2>
        <styled.span width="48px" />
      </Flex>
      <styled.form
        display="flex"
        flexDirection="column"
        gap="space.05"
        flex="1"
        onSubmit={event => {
          event.preventDefault();
          setSubmitted(true);
          if (!error) onReview(draft);
        }}
      >
        <styled.label textStyle="label.02">
          Recipient
          <styled.input
            aria-label="Recipient"
            placeholder={step.chain === 'bitcoin' ? 'Bitcoin address' : 'Stacks address'}
            autoComplete="off"
            value={recipient}
            onChange={event => setRecipient(event.target.value)}
            display="block"
            width="100%"
            borderWidth={1}
            borderColor="ink.border-default"
            borderRadius="sm"
            bg="ink.background-primary"
            p="space.04"
            mt="space.03"
            textStyle="body.02"
          />
        </styled.label>
        <styled.label textStyle="label.02">
          Amount
          <styled.input
            aria-label="Amount"
            inputMode="decimal"
            placeholder="0"
            value={amount}
            onChange={event => setAmount(event.target.value)}
            display="block"
            width="100%"
            borderWidth={1}
            borderColor="ink.border-default"
            borderRadius="sm"
            bg="ink.background-primary"
            p="space.04"
            mt="space.03"
            textStyle="heading.03"
          />
          <styled.span
            display="block"
            mt="space.02"
            textStyle="caption.02"
            color="ink.text-subdued"
          >
            Available: {balance?.amount ?? '0'} {transfer?.symbol}
          </styled.span>
        </styled.label>
        {submitted && error && (
          <styled.p role="alert" textStyle="caption.01" color="red.action-primary-default">
            {error}
          </styled.p>
        )}
        {step.fee && (
          <Flex
            justifyContent="space-between"
            gap="space.03"
            textStyle="caption.02"
            color="ink.text-subdued"
          >
            <styled.span>Network fee</styled.span>
            <Stack gap="0" alignItems="flex-end" textAlign="right">
              <styled.span>
                {step.fee.amount} {step.fee.symbol}
              </styled.span>
              {feeFiat && <styled.span>{feeFiat}</styled.span>}
            </Stack>
          </Flex>
        )}
        <Button type="submit" variant="solid" mt="auto">
          Review send
        </Button>
      </styled.form>
    </Stack>
  );
}
