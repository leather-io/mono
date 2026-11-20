import { Flex, Stack, styled } from 'leather-styles/jsx';

import { Button } from '@leather.io/ui';

import { type JourneyBridgeControl, bridgeStatus } from './journey-bridge';
import type { JourneyTransaction } from './journey-state';

export interface JourneyBridgeProgressProps {
  receipt: JourneyTransaction;
  onAction?(action: JourneyBridgeControl): void;
  showDemoControls?: boolean;
}

const creditLabels = {
  'notification-failed': 'Notification failed',
  notified: 'Awaiting credit',
  credited: 'Credited',
};

export function JourneyBridgeProgress({
  receipt,
  onAction,
  showDemoControls,
}: JourneyBridgeProgressProps) {
  const status = bridgeStatus(receipt);
  const confirmed = receipt.status === 'confirmed';
  return (
    <Stack gap="space.03" textAlign="left">
      <Stack gap="space.01" role="status">
        <styled.p textStyle="label.02">
          Bitcoin deposit · {confirmed ? 'Confirmed' : 'Awaiting confirmation'}
        </styled.p>
        <styled.p textStyle="label.02">sBTC · {creditLabels[status]}</styled.p>
      </Stack>
      {status === 'notification-failed' && (
        <styled.p textStyle="body.02" color="ink.text-subdued">
          The bridge can be notified again using the same Bitcoin deposit.
        </styled.p>
      )}
      {onAction && status === 'notification-failed' && (
        <Button variant="outline" size="sm" onClick={() => onAction('retry-bridge-notification')}>
          Retry bridge notification
        </Button>
      )}
      {onAction && showDemoControls && (!confirmed || status === 'notified') && (
        <Stack gap="space.02">
          <styled.p textStyle="caption.01" color="ink.text-subdued">
            Demo chain controls
          </styled.p>
          <Flex gap="space.02" flexWrap="wrap">
            {!confirmed && (
              <Button variant="outline" size="sm" onClick={() => onAction('confirm')}>
                Confirm Bitcoin deposit
              </Button>
            )}
            {confirmed && status === 'notified' && (
              <Button variant="outline" size="sm" onClick={() => onAction('credit-sbtc')}>
                Credit sBTC
              </Button>
            )}
          </Flex>
        </Stack>
      )}
    </Stack>
  );
}
