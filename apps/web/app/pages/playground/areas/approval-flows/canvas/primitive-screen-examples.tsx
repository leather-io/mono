import { useState } from 'react';

import { Flex, Stack } from 'leather-styles/jsx';

import { JourneyConnectPreview } from '../journeys/journey-catalog';
import { findJourneyDefinition } from '../journeys/journey-definitions';
import type { JourneyDefinition, JourneyFeeSpeed, JourneyStep } from '../journeys/journey-types';
import { JourneyApprovalView, JourneyOutcomeView } from '../journeys/journey-wallet-views';
import { resolveJourney } from '../journeys/journey-world';
import { ApprovalExampleFrame } from './approval-example-frame';
import { PreviewSelect } from './primitive-state-examples';

const paymentJourney = findJourneyDefinition('app-btc-send');
const sendJourney = findJourneyDefinition('internal-send');
const stacksPaymentJourney = findJourneyDefinition('app-stacks-transfer');
const stacksSendJourney = resolveJourney('internal-send:stx');
const limitedSendBalances = [{ symbol: 'BTC', amount: '0.001013' }];

interface ReviewExample {
  value: string;
  label: string;
  journey: string;
  step: string;
  hasLimitedFeeBalance?: boolean;
}

const reviewExamples: ReviewExample[] = [
  { value: 'app-payment', label: 'App payment', journey: 'app-btc-send', step: 'pay' },
  { value: 'wallet-send', label: 'Wallet send', journey: 'internal-send', step: 'send' },
  {
    value: 'wallet-send-limited',
    label: 'Wallet send · limited fee balance',
    journey: 'internal-send',
    step: 'send',
    hasLimitedFeeBalance: true,
  },
  { value: 'connect', label: 'Connect to an app', journey: 'connect', step: 'connect' },
  { value: 'sign', label: 'Sign a Bitcoin transaction', journey: 'psbt-sign', step: 'sign-psbt' },
  {
    value: 'unrestricted',
    label: 'Contract call without limits',
    journey: 'generic-unrestricted',
    step: 'call',
  },
];

type ReceiptEntry = 'app' | 'wallet' | 'activity';

const receiptEntries: { value: ReceiptEntry; label: string }[] = [
  { value: 'app', label: 'App receipt' },
  { value: 'wallet', label: 'Wallet receipt' },
  { value: 'activity', label: 'Activity details' },
];

type ReceiptExample = 'pending' | 'confirmed' | 'failed-fee-paid' | 'failed-no-fee';

const receiptStates: { value: ReceiptExample; label: string }[] = [
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed-fee-paid', label: 'Failed · STX fee paid' },
  { value: 'failed-no-fee', label: 'Failed · no fee' },
];

interface ReviewPreviewProps {
  definition: JourneyDefinition;
  request: JourneyStep;
  hasLimitedFeeBalance: boolean;
}

function ReviewPreview({ definition, request, hasLimitedFeeBalance }: ReviewPreviewProps) {
  const [feeSpeed, setFeeSpeed] = useState<JourneyFeeSpeed>();
  const choice = request.feeChoices?.find(option => option.speed === feeSpeed);
  const step = request.fee && choice ? { ...request, fee: { ...request.fee, ...choice } } : request;

  return (
    <ApprovalExampleFrame>
      {step.kind === 'connect' ? (
        <JourneyConnectPreview definition={definition} step={step} />
      ) : (
        <JourneyApprovalView
          definition={definition}
          step={step}
          signer="software"
          onFeeChange={setFeeSpeed}
          feeBalances={hasLimitedFeeBalance ? limitedSendBalances : undefined}
        />
      )}
    </ApprovalExampleFrame>
  );
}

export function ApprovalReviewExample() {
  const [example, setExample] = useState('app-payment');
  const selected = reviewExamples.find(option => option.value === example);
  const definition = selected && findJourneyDefinition(selected.journey);
  const request = definition?.steps.find(step => step.id === selected?.step);
  if (!selected || !definition || !request) return null;

  return (
    <Stack gap="space.03">
      <PreviewSelect
        label="Review example"
        value={example}
        options={reviewExamples}
        onChange={setExample}
      />
      <ReviewPreview
        key={example}
        definition={definition}
        request={request}
        hasLimitedFeeBalance={selected.hasLimitedFeeBalance ?? false}
      />
    </Stack>
  );
}

export function ApprovalReceiptExample() {
  const [entry, setEntry] = useState<ReceiptEntry>('app');
  const [state, setState] = useState<ReceiptExample>('confirmed');
  const isAppReceipt = entry === 'app';
  const paysFailedFee = state === 'failed-fee-paid';
  const appJourney = paysFailedFee ? stacksPaymentJourney : paymentJourney;
  const walletJourney = paysFailedFee ? stacksSendJourney : sendJourney;
  const definition = isAppReceipt ? appJourney : walletJourney;
  const step = definition?.steps.find(item => item.kind === 'transaction');
  if (!definition || !step) return null;
  const isFailed = state === 'failed-fee-paid' || state === 'failed-no-fee';

  function switchWalletReceiptView() {
    setEntry(entry === 'wallet' ? 'activity' : 'wallet');
  }

  return (
    <Stack gap="space.03">
      <Flex flexWrap="wrap" gap="space.02">
        <PreviewSelect
          label="Receipt view"
          value={entry}
          options={receiptEntries}
          onChange={setEntry}
        />
        <PreviewSelect
          label="Receipt state"
          value={state}
          options={receiptStates}
          onChange={setState}
        />
      </Flex>
      <ApprovalExampleFrame>
        <JourneyOutcomeView
          definition={definition}
          step={step}
          state={isFailed ? 'failed' : state}
          feePaid={state === 'confirmed' || state === 'failed-fee-paid'}
          entry={entry}
          receiptId={isAppReceipt ? undefined : 'demo-wallet-send'}
          onBack={isAppReceipt ? undefined : switchWalletReceiptView}
        />
      </ApprovalExampleFrame>
    </Stack>
  );
}
