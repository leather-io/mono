import type { ReactNode } from 'react';

import { css } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { CheckmarkCircleIcon } from '../../icons/checkmark-circle-icon.web';
import { CircleIcon } from '../../icons/circle-icon.web';
import { ErrorCircleIcon } from '../../icons/error-circle-icon.web';
import { PencilIcon } from '../../icons/pencil-icon.web';
import { hasVisibleCharacter } from './approval-format.shared';
import { ApprovalAccountAvatar, ApprovalRecipientAvatar } from './approval-identity.web';
import { approvalGroupSurface } from './approval-surface.web';
import type { ApprovalAccount } from './approval.types.shared';

type ApprovalSignerStatus = 'signed' | 'waiting' | 'declined' | 'signing' | 'not-needed';

type ApprovalSignerDevice = 'extension' | 'ledger' | 'mobile';

interface ApprovalSignerEntry {
  name: string;
  device: ApprovalSignerDevice;
  status: ApprovalSignerStatus;
  account?: ApprovalAccount;
  detail?: string;
}

const deviceLabel: Record<ApprovalSignerDevice, string> = {
  extension: 'Leather extension',
  ledger: 'Ledger',
  mobile: 'Leather mobile',
};

const statusLabel: Record<ApprovalSignerStatus, string> = {
  signed: 'Signed',
  waiting: 'Waiting',
  declined: 'Declined',
  signing: 'Signing now',
  'not-needed': 'Not needed',
};

const unnamedSignerLabel = 'Unnamed signer';
const noSignatureCountLabel = 'Signature count unavailable';
const thresholdMeterMaxSegments = 8;

const signerPanel = css({ containerType: 'inline-size' });

const signerRow = css({
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr) auto',
  gridTemplateAreas: '"avatar name status"',
  alignItems: 'center',
  columnGap: 'space.03',
  rowGap: 'space.01',
  py: 'space.02',
  minHeight: '48px',
  '@container (max-width: 220px)': {
    gridTemplateColumns: 'auto minmax(0, 1fr)',
    gridTemplateAreas: '"status status" "avatar name"',
  },
});

interface SignerStatusProps {
  status: ApprovalSignerStatus;
}

const statusIcons: Record<ApprovalSignerStatus, ReactNode> = {
  signed: <CheckmarkCircleIcon variant="small" color="green.action-primary-default" />,
  waiting: <CircleIcon variant="small" color="ink.text-non-interactive" />,
  declined: <ErrorCircleIcon variant="small" color="red.action-primary-default" />,
  signing: <PencilIcon variant="small" color="ink.text-primary" />,
  'not-needed': <CircleIcon variant="small" color="ink.text-non-interactive" />,
};

function SignerStatus({ status }: SignerStatusProps) {
  return (
    <Flex gridArea="status" justifySelf="end" alignItems="center" gap="space.01" minWidth={0}>
      <Box flexShrink={0} lineHeight={0} aria-hidden>
        {statusIcons[status]}
      </Box>
      <styled.span
        textStyle="label.03"
        overflowWrap="anywhere"
        color={
          status === 'waiting' || status === 'not-needed' ? 'ink.text-subdued' : 'ink.text-primary'
        }
      >
        {statusLabel[status]}
      </styled.span>
    </Flex>
  );
}

interface SignerRowProps {
  signer: ApprovalSignerEntry;
}

function SignerRow({ signer }: SignerRowProps) {
  return (
    <Box className={signerRow}>
      <Box gridArea="avatar" lineHeight={0}>
        {signer.account ? (
          <ApprovalAccountAvatar account={signer.account} size="md" />
        ) : (
          <ApprovalRecipientAvatar size="md" />
        )}
      </Box>
      <Stack gridArea="name" gap="0" minWidth={0}>
        <styled.span textStyle="label.02" overflowWrap="anywhere" unicodeBidi="isolate">
          {hasVisibleCharacter(signer.name) ? signer.name : unnamedSignerLabel}
        </styled.span>
        <styled.span textStyle="caption.01" color="ink.text-subdued" overflowWrap="anywhere">
          {deviceLabel[signer.device]}
          {signer.detail !== undefined && hasVisibleCharacter(signer.detail) && (
            <>
              {' · '}
              <styled.span unicodeBidi="isolate">{signer.detail}</styled.span>
            </>
          )}
        </styled.span>
      </Stack>
      <SignerStatus status={signer.status} />
    </Box>
  );
}

interface ThresholdMeterProps {
  required: number;
  signed: number;
}

function ThresholdMeter({ required, signed }: ThresholdMeterProps) {
  return (
    <Flex gap="3px" width="64px" flexShrink={0} aria-hidden="true">
      {Array.from({ length: required }, (_, index) => (
        <Box
          key={index}
          flex="1"
          height="6px"
          borderRadius="round"
          bg={index < signed ? 'green.action-primary-default' : 'ink.border-default'}
        />
      ))}
    </Flex>
  );
}

function countStatus(signers: ApprovalSignerEntry[], status: ApprovalSignerStatus) {
  return signers.filter(signer => signer.status === status).length;
}

function thresholdCaption(required: number, total: number, declined: number) {
  const rule = `${required} of ${total} signers must sign`;
  if (total - declined < required) return `${rule} · can no longer pass`;
  if (declined > 0) return `${rule} · ${declined} declined`;
  return rule;
}

interface ApprovalSignersProps {
  required: number;
  signers: ApprovalSignerEntry[];
  caption?: string;
}

export function ApprovalSigners({ required, signers, caption }: ApprovalSignersProps) {
  const hasCount = Number.isSafeInteger(required) && required >= 1;
  const signed = countStatus(signers, 'signed');
  const declined = countStatus(signers, 'declined');
  return (
    <Stack gap="0">
      <Box className={approvalGroupSurface} px="space.04">
        <Box className={signerPanel}>
          <Flex
            alignItems="center"
            justifyContent="space-between"
            gap="space.03"
            py="space.03"
            flexWrap="wrap"
          >
            {hasCount ? (
              <Stack gap="0" minWidth={0}>
                <styled.span textStyle="label.02">
                  {signed} of {required} signatures
                </styled.span>
                <styled.span textStyle="caption.01" color="ink.text-subdued">
                  {thresholdCaption(required, signers.length, declined)}
                </styled.span>
              </Stack>
            ) : (
              <styled.span textStyle="label.02">{noSignatureCountLabel}</styled.span>
            )}
            {hasCount && required <= thresholdMeterMaxSegments && (
              <ThresholdMeter required={required} signed={signed} />
            )}
          </Flex>
          {signers.map((signer, index) => (
            <SignerRow key={index} signer={signer} />
          ))}
        </Box>
      </Box>
      {caption && (
        <styled.p
          mt="space.02"
          textStyle="caption.01"
          color="ink.text-subdued"
          px="space.01"
          overflowWrap="anywhere"
        >
          {caption}
        </styled.p>
      )}
    </Stack>
  );
}
