import type { JourneyBridgeStatus } from './journey-bridge';
import type { JourneyRun } from './journey-state';
import type { JourneyDefinition, JourneyStep } from './journey-types';

interface JourneyHandoff {
  destination: 'dismiss' | 'app-receipt' | 'wallet-receipt' | 'activity' | 'bridge-attention';
  delay: number;
}

export function journeyHandoff(definition: JourneyDefinition, step: JourneyStep): JourneyHandoff {
  if (step.id === 'bridge-deposit') {
    return { destination: 'bridge-attention', delay: 0 };
  }
  if (definition.id === 'internal-swap') {
    return { destination: 'activity', delay: 1200 };
  }
  if (definition.id === 'internal-send') {
    return { destination: 'wallet-receipt', delay: step.chain === 'bitcoin' ? 2400 : 0 };
  }
  if (definition.id === 'psbt-sign' && step.kind === 'transaction') {
    return { destination: 'app-receipt', delay: 2400 };
  }
  if (step.kind === 'message' && step.chain === 'bitcoin') {
    return { destination: 'dismiss', delay: 1200 };
  }
  if (step.kind === 'connect' || definition.id === 'app-btc-send') {
    return { destination: 'dismiss', delay: 500 };
  }
  if (step.kind === 'transaction' || step.kind === 'broadcast' || step.kind === 'proposal') {
    return { destination: 'dismiss', delay: 250 };
  }
  return { destination: 'dismiss', delay: 0 };
}

export function journeySubmissionFeedback(
  stage: JourneyRun['stage'],
  step: JourneyStep,
  destination: JourneyHandoff['destination'],
  bridgeStatus?: JourneyBridgeStatus
) {
  if (destination === 'activity') {
    return { label: 'Swap initiated', detail: 'Follow its progress in Activity.' };
  }
  if (destination === 'bridge-attention') {
    if (bridgeStatus === 'credited') {
      return { label: 'sBTC credited', detail: 'Both sides of the bridge are complete.' };
    }
    if (bridgeStatus === 'notified') {
      return {
        label: 'Bridge notification sent',
        detail: 'sBTC is credited after Bitcoin confirms and the bridge finishes processing.',
      };
    }
    return {
      label: 'Swap needs attention',
      detail: 'Bitcoin was submitted. The sBTC bridge notification did not complete.',
    };
  }
  if (destination === 'app-receipt' || destination === 'wallet-receipt') {
    return { label: 'Transaction submitted', detail: 'Waiting for the wallet balance to refresh.' };
  }
  if (step.kind === 'connect') {
    return { label: 'Wallet connected', detail: 'Returning to the requesting app.' };
  }
  if (step.kind === 'proposal') {
    return { label: 'Proposal submitted', detail: 'Funds have not moved.' };
  }
  if (stage === 'signed') {
    return {
      label: step.kind === 'message' ? 'Message signed' : 'Transaction signed',
      detail: 'Returning the signature to the app.',
    };
  }
  return { label: 'Submitted', detail: 'Returning to the requesting app.' };
}
