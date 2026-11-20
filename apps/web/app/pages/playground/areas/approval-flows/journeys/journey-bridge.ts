import type { JourneyRun, JourneyTransaction } from './journey-state';

export type JourneyBridgeStatus = 'notification-failed' | 'notified' | 'credited';
export type JourneyBridgeAction = 'retry-bridge-notification' | 'credit-sbtc';
export type JourneyBridgeControl = JourneyBridgeAction | 'confirm';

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

export function nextBridgeStatus(receipt: JourneyTransaction, action: JourneyBridgeAction) {
  const status = bridgeStatus(receipt);
  if (action === 'retry-bridge-notification' && status === 'notification-failed') return 'notified';
  if (action === 'credit-sbtc' && status === 'notified' && receipt.status === 'confirmed')
    return 'credited';
  return undefined;
}
