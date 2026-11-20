import { type ReactNode, useState } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { Button } from '@leather.io/ui';

import { handshakeDirection } from '../directions/handshake-direction';
import { JourneySubmissionFeedback } from '../journeys/journey-submission-feedback';
import { type ApprovalConfirmation, ApprovalHighlightedAddress } from '../pattern/approval-confirm';
import { ApprovalDirectionProvider } from '../pattern/approval-direction';
import { ApprovalFooter } from '../pattern/approval-footer';
import { displayOrigin } from '../pattern/approval-format';
import { ApprovalLedgerDevice, type LedgerFlowStage } from '../pattern/approval-ledger-device';
import { ApprovalLedgerSheet } from '../pattern/approval-ledger-sheet';
import { ApprovalCaution } from '../pattern/approval-notices';
import { ApprovalOptionsProvider } from '../pattern/approval-options';
import { ApprovalQueueBar } from '../pattern/approval-queue';
import { ApprovalRow } from '../pattern/approval-rows';
import { ApprovalSection, ApprovalShell } from '../pattern/approval-shell';
import { ApprovalTray } from '../pattern/approval-tray';
import { bitflow, btcAccount1, gamma } from '../scenarios/fixtures';

interface PreviewOption<T extends string> {
  value: T;
  label: string;
}

interface PreviewSelectProps<T extends string> {
  label: string;
  value: T;
  options: PreviewOption<T>[];
  onChange(value: T): void;
}

export function PreviewSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: PreviewSelectProps<T>) {
  return (
    <styled.label display="flex" flexWrap="wrap" alignItems="center" gap="space.02">
      <styled.span textStyle="label.03">{label}</styled.span>
      <styled.select
        value={value}
        onChange={event => {
          const next = options.find(option => option.value === event.target.value);
          if (next) onChange(next.value);
        }}
        minHeight="36px"
        maxWidth="100%"
        px="space.02"
        borderWidth={1}
        borderColor="ink.border-default"
        borderRadius="md"
        textStyle="label.03"
        bg="ink.background-primary"
        color="ink.text-primary"
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </styled.select>
    </styled.label>
  );
}

interface PreviewProvidersProps {
  children: ReactNode;
}

function PreviewProviders({ children }: PreviewProvidersProps) {
  return (
    <ApprovalDirectionProvider direction={handshakeDirection}>
      <ApprovalOptionsProvider titleStyle="proposed" containers="interactive">
        {children}
      </ApprovalOptionsProvider>
    </ApprovalDirectionProvider>
  );
}

interface DeviceStage extends PreviewOption<LedgerFlowStage> {
  detail: string;
}

const waitingForDevice: DeviceStage = {
  value: 'device',
  label: 'Review on your Ledger',
  detail: 'Check the amount and recipient shown on the device.',
};

const deviceStages: DeviceStage[] = [
  {
    value: 'connect',
    label: 'Connect your Ledger',
    detail: 'Connect and unlock your Ledger, then open the Bitcoin app.',
  },
  {
    value: 'locked',
    label: 'Unlock your Ledger',
    detail: 'Enter your PIN on the device to continue.',
  },
  waitingForDevice,
  {
    value: 'signed',
    label: 'Signed on your Ledger',
    detail: 'The signature is ready for the requesting app.',
  },
  {
    value: 'rejected',
    label: 'Rejected on your Ledger',
    detail: 'No signature was created.',
  },
  {
    value: 'disconnected',
    label: 'Ledger disconnected',
    detail: 'Reconnect the device to continue.',
  },
  {
    value: 'wrong-app',
    label: 'Open the Bitcoin app',
    detail: 'Switch to the Bitcoin app on your Ledger.',
  },
];

export function ApprovalDeviceExample() {
  const [stage, setStage] = useState<LedgerFlowStage>(waitingForDevice.value);
  const preview = deviceStages.find(option => option.value === stage) ?? waitingForDevice;
  return (
    <PreviewProviders>
      <Stack gap="space.03" minWidth={0}>
        <PreviewSelect
          label="Ledger state"
          value={stage}
          options={deviceStages}
          onChange={setStage}
        />
        <Box
          position="relative"
          height="320px"
          overflow="hidden"
          borderWidth={1}
          borderColor="ink.border-default"
          borderRadius="md"
        >
          <ApprovalShell
            overlay={
              <ApprovalLedgerSheet
                title={preview.label}
                description={preview.detail}
                isInteractive={false}
              >
                <Stack
                  gap="space.02"
                  minWidth={0}
                  width="100%"
                  px="space.05"
                  pb="space.04"
                  overflowY="auto"
                >
                  <ApprovalLedgerDevice stage={stage} />
                  <styled.p textStyle="body.02">{preview.detail}</styled.p>
                </Stack>
              </ApprovalLedgerSheet>
            }
          >
            <ApprovalSection>
              <ApprovalRow label="Request" value="Send 0.001 BTC" />
            </ApprovalSection>
          </ApprovalShell>
        </Box>
      </Stack>
    </PreviewProviders>
  );
}

type ReviewState = 'acknowledge' | 'hold' | 'retype' | 'blocked' | 'submitting' | 'queue' | 'tray';

const reviewStates: PreviewOption<ReviewState>[] = [
  { value: 'acknowledge', label: 'Warning and acknowledgment' },
  { value: 'hold', label: 'Hold to approve' },
  { value: 'retype', label: 'Retype address characters' },
  { value: 'blocked', label: 'Blocked request' },
  { value: 'submitting', label: 'Submission feedback' },
  { value: 'queue', label: 'Queued requests' },
  { value: 'tray', label: 'Details tray' },
];

const addressCheck = {
  address: btcAccount1.nativeSegwit,
  start: 8,
  length: 4,
};

function getConfirmation(state: ReviewState): ApprovalConfirmation | undefined {
  if (state === 'acknowledge') {
    return { mode: 'acknowledge', statement: 'I checked the recipient and understand the risk.' };
  }
  if (state === 'hold') return { mode: 'hold', label: 'Hold to approve' };
  if (state === 'retype') {
    return {
      mode: 'retype',
      prompt: 'Enter the highlighted characters',
      value: addressCheck.address,
      start: addressCheck.start,
      length: addressCheck.length,
    };
  }
  return undefined;
}

const queuedOrigins = [bitflow.origin, gamma.origin];

function QueueExample() {
  const [position, setPosition] = useState(1);
  const origin = queuedOrigins[position - 1];
  if (!origin) return null;
  return (
    <ApprovalQueueBar
      position={position}
      total={queuedOrigins.length}
      origin={origin}
      siteChangeNote={
        position > 1 ? `The first request came from ${displayOrigin(bitflow.origin)}` : undefined
      }
      onPrevious={() => setPosition(current => Math.max(1, current - 1))}
      onNext={() => setPosition(current => Math.min(queuedOrigins.length, current + 1))}
    />
  );
}

function DetailsTrayExample() {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <Box height="288px">
      <ApprovalShell
        isBackgroundInert={isOpen}
        overlay={
          isOpen && (
            <ApprovalTray
              title="Transaction details"
              footer={
                <Button fullWidth onClick={() => setIsOpen(false)}>
                  Done
                </Button>
              }
            >
              <ApprovalSection>
                <ApprovalRow label="Network" value="Bitcoin mainnet" />
                <ApprovalRow label="Method" value="Sign transaction" />
              </ApprovalSection>
            </ApprovalTray>
          )
        }
      >
        <Flex justifyContent="center" py="space.04">
          <Button variant="outline" onClick={() => setIsOpen(true)}>
            Open details
          </Button>
        </Flex>
      </ApprovalShell>
    </Box>
  );
}

interface StatePreviewProps {
  state: ReviewState;
}

function StatePreview({ state }: StatePreviewProps) {
  const [isApproved, setIsApproved] = useState(false);
  if (state === 'queue') return <QueueExample />;
  if (state === 'tray') return <DetailsTrayExample />;
  if (state === 'submitting' || isApproved) {
    return (
      <Stack gap="space.02">
        <Box position="relative" minHeight="232px">
          <JourneySubmissionFeedback
            label={isApproved ? 'Request approved' : 'Submitting transaction'}
            detail={
              isApproved ? 'This is a simulated approval.' : 'Waiting for the network to accept it.'
            }
            tone={isApproved ? 'success' : 'waiting'}
          />
        </Box>
        {isApproved && (
          <Box alignSelf="center" pb="space.03">
            <Button variant="outline" size="sm" onClick={() => setIsApproved(false)}>
              Reset preview
            </Button>
          </Box>
        )}
      </Stack>
    );
  }
  const isBlocked = state === 'blocked';
  return (
    <Stack gap="space.02" pt="space.04">
      <Box px="space.04">
        {state === 'retype' ? (
          <ApprovalHighlightedAddress {...addressCheck} />
        ) : (
          <ApprovalCaution
            title={isBlocked ? 'Wrong network' : 'Review the recipient'}
            tone={isBlocked ? 'blocking' : 'caution'}
            details={
              isBlocked
                ? undefined
                : 'An approval gives the app permission to send the amount shown.'
            }
          >
            {isBlocked
              ? 'This request targets Testnet.'
              : 'This is your first transfer to this address.'}
          </ApprovalCaution>
        )}
      </Box>
      <ApprovalFooter
        primaryLabel="Approve"
        single
        blockedReason={isBlocked ? 'Switch networks in the app to continue.' : undefined}
        confirmation={getConfirmation(state)}
        onPrimaryClick={() => setIsApproved(true)}
      />
    </Stack>
  );
}

export function ApprovalStatesExample() {
  const [state, setState] = useState<ReviewState>('acknowledge');
  return (
    <PreviewProviders>
      <Stack gap="space.03" minWidth={0}>
        <PreviewSelect
          label="Review state"
          value={state}
          options={reviewStates}
          onChange={setState}
        />
        <Box borderWidth={1} borderColor="ink.border-default" borderRadius="md" overflow="hidden">
          <StatePreview key={state} state={state} />
        </Box>
      </Stack>
    </PreviewProviders>
  );
}
