import { useState } from 'react';

import { Stack } from 'leather-styles/jsx';

import { handshakeDirection } from '../directions/handshake-direction';
import { JourneyConnectPreview } from '../journeys/journey-catalog';
import { findJourneyDefinition } from '../journeys/journey-definitions';
import type { JourneyDefinition, JourneyFeeSpeed, JourneyStep } from '../journeys/journey-types';
import { JourneyApprovalView } from '../journeys/journey-wallet-views';
import { contractCallScenarios } from '../scenarios/contract-call-scenarios';
import { ApprovalExampleFrame } from './approval-example-frame';
import { PreviewSelect } from './primitive-state-examples';
import { ScenarioRender } from './scenario-render';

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

interface ContractCallExampleProps {
  screen: 'contract-call-allow' | 'contract-call-known';
}

export function ContractCallExample({ screen }: ContractCallExampleProps) {
  const scenario = contractCallScenarios.find(item => item.id === screen);
  if (!scenario) return null;
  return (
    <ApprovalExampleFrame>
      <ScenarioRender scenario={scenario} direction={handshakeDirection} />
    </ApprovalExampleFrame>
  );
}
