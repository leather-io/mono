import { Stack, styled } from 'leather-styles/jsx';

import { Button } from '@leather.io/ui';

import { bridgeStatus } from './journey-bridge';
import type { JourneyTransaction } from './journey-state';

interface JourneyBridgeProgressProps {
  receipt: JourneyTransaction;
  onRetry(): void;
}

export function JourneyBridgeProgress({ receipt, onRetry }: JourneyBridgeProgressProps) {
  const status = bridgeStatus(receipt);
  return (
    <Stack gap="space.03" textAlign="left">
      <styled.p role="status" textStyle="label.02">
        {status === 'notification-failed'
          ? 'Bridge notification failed'
          : 'Bridge notification sent'}
      </styled.p>
      {status === 'notification-failed' && (
        <styled.p textStyle="body.02" color="ink.text-subdued">
          The bridge can be notified again using the same Bitcoin deposit.
        </styled.p>
      )}
      {status === 'notification-failed' && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Retry bridge notification
        </Button>
      )}
    </Stack>
  );
}
