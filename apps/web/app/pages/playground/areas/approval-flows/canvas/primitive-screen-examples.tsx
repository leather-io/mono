import { type ReactNode, useState } from 'react';

import { Box, Stack } from 'leather-styles/jsx';

import { findJourneyDefinition } from '../journeys/journey-definitions';
import type { JourneyFeeSpeed } from '../journeys/journey-types';
import { JourneyApprovalView, JourneyOutcomeView } from '../journeys/journey-wallet-views';
import { PreviewSelect } from './primitive-state-examples';

const paymentJourney = findJourneyDefinition('app-btc-send');
const paymentStep = paymentJourney?.steps.find(step => step.id === 'pay');

type ReceiptState = 'pending' | 'confirmed' | 'failed';

const receiptStates: { value: ReceiptState; label: string }[] = [
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
];

interface ApprovalExampleFrameProps {
  children: ReactNode;
}

function ApprovalExampleFrame({ children }: ApprovalExampleFrameProps) {
  return (
    <Box
      width="100%"
      maxWidth="popupWidth"
      height="popupHeight"
      mx="auto"
      overflow="hidden"
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="sm"
    >
      {children}
    </Box>
  );
}

export function ApprovalReviewExample() {
  const [feeSpeed, setFeeSpeed] = useState<JourneyFeeSpeed>();
  if (!paymentJourney || !paymentStep) return null;
  const choice = paymentStep.feeChoices?.find(option => option.speed === feeSpeed);
  const step =
    paymentStep.fee && choice
      ? { ...paymentStep, fee: { ...paymentStep.fee, ...choice } }
      : paymentStep;

  return (
    <ApprovalExampleFrame>
      <JourneyApprovalView
        definition={paymentJourney}
        step={step}
        signer="software"
        onFeeChange={setFeeSpeed}
      />
    </ApprovalExampleFrame>
  );
}

export function ApprovalReceiptExample() {
  const [state, setState] = useState<ReceiptState>('confirmed');
  if (!paymentJourney || !paymentStep) return null;

  return (
    <Stack gap="space.03">
      <PreviewSelect
        label="Receipt state"
        value={state}
        options={receiptStates}
        onChange={setState}
      />
      <ApprovalExampleFrame>
        <JourneyOutcomeView definition={paymentJourney} step={paymentStep} state={state} />
      </ApprovalExampleFrame>
    </Stack>
  );
}
