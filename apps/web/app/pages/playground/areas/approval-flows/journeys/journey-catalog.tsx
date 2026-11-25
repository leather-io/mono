import { useState } from 'react';

import type { Scenario } from '../scenarios/scenario';
import type { JourneySigner } from './journey-state';
import type { JourneyDefinition, JourneyStep } from './journey-types';
import { JourneyApprovalView, JourneyOutcomeView } from './journey-wallet-views';

interface JourneyConnectPreviewProps {
  definition: JourneyDefinition;
  step: JourneyStep;
}

export function JourneyConnectPreview({ definition, step }: JourneyConnectPreviewProps) {
  const [signer, setSigner] = useState<JourneySigner>('software');
  return (
    <JourneyApprovalView
      definition={definition}
      step={step}
      signer={signer}
      onAccountChange={setSigner}
    />
  );
}

export function createJourneyCatalogScenario(
  definition: JourneyDefinition,
  step: JourneyStep
): Scenario {
  const scenario: Scenario = {
    id: `journey-${definition.id}-${step.id}`,
    family: step.kind === 'connect' ? 'connect' : 'contract-call',
    label: `${definition.title} · ${step.title}`,
    method: step.method,
    note: `${step.note ?? definition.description} Illustrative journey fixture; no real transaction is signed.`,
    render() {
      if (step.kind === 'connect')
        return <JourneyConnectPreview definition={definition} step={step} />;
      return <JourneyApprovalView definition={definition} step={step} signer="software" />;
    },
  };
  if (step.kind === 'transaction' || step.kind === 'broadcast') {
    return {
      ...scenario,
      history() {
        return <JourneyOutcomeView definition={definition} step={step} state="confirmed" />;
      },
    };
  }
  return scenario;
}
