import type { JourneyRun, JourneyTransaction } from './journey-state';

export type JourneyBridgeStatus = 'notification-failed' | 'notified' | 'credited';

export function isBridgeAttentionJourney(id: string) {
  return id === 'internal-swap:bridge-attention';
}

export function activeBridgeReceipt(run: JourneyRun) {
  if (!isBridgeAttentionJourney(run.journeyId)) return undefined;
  return run.transactions.find(
    receipt => receipt.requestId === run.requestId && receipt.status !== 'failed'
  );
}

export function bridgeStatus(receipt: JourneyTransaction): JourneyBridgeStatus {
  return receipt.bridgeStatus ?? 'notification-failed';
}
