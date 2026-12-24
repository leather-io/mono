import type { ReactNode } from 'react';

import { Box, Flex, styled } from 'leather-styles/jsx';

import {
  BasicTooltip,
  Button,
  Caption,
  CheckmarkIcon,
  Hr,
  IconButton,
  InfoCircleIcon,
  InlineIcon,
  SettingsGearIcon,
  Spinner,
} from '@leather.io/ui';

import type { ScreenProps } from '../../../shared/exploration/exploration-config';
import { PrototypeTarget } from '../../../shared/exploration/prototype-target';
import { AmountDisplay } from '../../../shared/recipes/amount-display';
import { PageActions } from '../../../shared/recipes/page-actions';
import { ReviewDivider, ReviewRow, ReviewSection } from '../../../shared/recipes/review-sheet';
import { FramePage } from '../../../shared/recipes/tab-page';
import { InlineSheet, RecipientAddress } from './extension-parts';
import { fiatLine, scenarios, stayOnPage } from './fixtures';
import { LedgerTxRejected, SignLedgerTransaction } from './ledger-illustrations';

// The Ledger step that precedes the end screen. Kept as today in every variant:
// a Ledger changes how the transaction is signed, not where the user lands.

const send = scenarios.stx;

// The Review the Ledger sheet opens over, for STX and SIP-10 (BTC signs earlier,
// over the fee choice). Mirrors
// apps/extension/src/app/pages/send/send-crypto-asset-form/form/send-form-confirmation.layout.tsx.
// In the popup the sheet covers it; it shows behind the dialog in a tab.
function Review({
  frame,
  onConfirm = stayOnPage,
}: Pick<ScreenProps, 'frame'> & { onConfirm?(): void }) {
  return (
    <FramePage
      frame={frame}
      title="Review"
      onBack={stayOnPage}
      trailing={<IconButton icon={<SettingsGearIcon />} aria-label="Settings" />}
      notice={{
        variant: 'info',
        message:
          'Sending to an exchange? Make sure you include the memo so the exchange can credit the STX to your account',
      }}
      actions={{ primary: { label: 'Confirm and send transaction', onClick: onConfirm } }}
    >
      <AmountDisplay
        amount={send.amount}
        symbol={send.symbol}
        fiat={send.fiat ? fiatLine(send.fiat) : undefined}
      />
      <ReviewSection>
        <ReviewRow label="To" value={<RecipientAddress address={send.recipient} />} />
      </ReviewSection>
      <ReviewDivider />
      <ReviewSection>
        <ReviewRow label="Total spend" value={send.total} />
        <ReviewRow label="Sending" value={send.sending} />
        <ReviewRow label="Fee" value={send.fee} />
        <ReviewRow label="Memo" value={send.memo ?? 'No memo'} />
        <ReviewRow label="Nonce" value={send.nonce} />
      </ReviewSection>
    </FramePage>
  );
}

// What the device asks the user to compare, as
// features/ledger/flows/stacks-tx-signing/steps/approve-sign-stacks-ledger-tx.tsx
// L37-57 lists it for an STX transfer. Amounts are in µSTX with a tooltip.
const microStxNote = 'The amount is displayed in microstacks (µSTX) and is equal to';
export interface LedgerDeviceDetail {
  title: string;
  value: string;
  info?: string;
}

const deviceDetails: LedgerDeviceDetail[] = [
  { title: 'Origin', value: send.account.address },
  { title: 'Nonce', value: send.nonce ?? '' },
  { title: 'Fee (µSTX)', value: '3000', info: `${microStxNote} 0.003 STX` },
  { title: 'Amount (µSTX)', value: '250,000,000', info: `${microStxNote} 250 STX` },
  { title: 'To', value: send.recipient },
  { title: 'Memo', value: send.memo ?? '' },
];

// Mirrors features/ledger/components/ledger-screen-detail.tsx.
function DeviceDetail({ title, value, info }: LedgerDeviceDetail) {
  return (
    <Flex direction="column">
      <Caption>
        {title}
        {info ? (
          <BasicTooltip label={info} side="top" asChild>
            <InlineIcon icon={InfoCircleIcon} tone="subdued" placement="end" tabIndex={0} />
          </BasicTooltip>
        ) : null}
      </Caption>
      <styled.span mt="space.01" overflowWrap="anywhere" width="100%">
        {value}
      </styled.span>
    </Flex>
  );
}

// Mirrors features/ledger/generic-steps/approve-ledger-operation/
// approve-ledger-operation.layout.tsx inside components/ledger-wrapper.tsx
// (px space.05, centred, pb space.05) and flow/ledger-flow-sheet.tsx (a Sheet
// with an untitled SheetHeader).
export function LedgerApproveScreen({ frame, underlay }: ScreenProps & { underlay?: ReactNode }) {
  return (
    <>
      {underlay ?? <Review frame={frame} />}
      <LedgerApproveSheet frame={frame} />
    </>
  );
}

const approveDescription = 'Verify the transaction details on your Ledger';

interface LedgerApproveSheetProps extends Pick<ScreenProps, 'frame'> {
  description?: string;
  details?: LedgerDeviceDetail[];
  approved?: boolean;
  onClose?(): void;
}

export function LedgerApproveSheet({
  frame,
  description = approveDescription,
  details = deviceDetails,
  approved = false,
  onClose = stayOnPage,
}: LedgerApproveSheetProps) {
  return (
    <InlineSheet frame={frame} onClose={onClose}>
      <Flex
        direction="column"
        alignItems="center"
        px="space.05"
        pb="space.05"
        textAlign="center"
        color="ink.text-primary"
      >
        <Box mt="space.02">
          <SignLedgerTransaction />
        </Box>
        <styled.span textStyle="heading.05" mt="space.05" mx="space.08">
          {description}
        </styled.span>
        {approved ? (
          <Flex alignItems="center" my="space.06" color="green.action-primary-default">
            <CheckmarkIcon variant="small" color="green.action-primary-default" />
            <Caption color="inherit" ml="space.02">
              Approved
            </Caption>
          </Flex>
        ) : (
          <Flex alignItems="center" my="space.06">
            <Spinner opacity={0.5} />
            <Caption ml="space.02">Waiting for your approval</Caption>
          </Flex>
        )}
        <Flex
          direction="column"
          bg="ink.background-secondary"
          borderRadius="lg"
          px="space.06"
          py="space.06"
          textAlign="left"
          width="100%"
        >
          {details.map((detail, index) => (
            <Box key={detail.title}>
              {index > 0 ? <Hr my="space.04" /> : null}
              <DeviceDetail {...detail} />
            </Box>
          ))}
        </Flex>
      </Flex>
    </InlineSheet>
  );
}

// Mirrors features/ledger/generic-steps/operation-rejected/operation-rejected.layout.tsx
// with the default description (operation-rejected.tsx L5). Close dismisses the
// sheet and the user is still on Review.
export function LedgerRejectedScreen({ frame }: ScreenProps) {
  return (
    <>
      <Review frame={frame} />
      <InlineSheet frame={frame} onClose={stayOnPage}>
        <Flex
          direction="column"
          alignItems="center"
          px="space.05"
          pb="space.05"
          textAlign="center"
          color="ink.text-primary"
        >
          <Box>
            <LedgerTxRejected />
          </Box>
          <styled.span textStyle="heading.05" my="space.05">
            The operation on device was rejected
          </styled.span>
          <Button fullWidth mb="space.01" variant="outline">
            Close
          </Button>
        </Flex>
      </InlineSheet>
    </>
  );
}

// Variants d and e: the same rejected step with Close in the sheet's footer
// (i-need-to.md "Open a focused task": the Sheet footer takes PageActions),
// instead of a button under the title. Outline, as shipped: closing is the only
// way on, not a task to finish. In the popup the sheet is full height, so the
// footer pins Close to the bottom edge; in a tab it closes the dialog card.
export function LedgerRejectedFooterScreen({
  frame,
  underlay,
}: ScreenProps & { underlay?: ReactNode }) {
  return (
    <>
      {underlay ?? <Review frame={frame} />}
      <LedgerRejectedSheet frame={frame} />
    </>
  );
}

interface LedgerRejectedSheetProps extends Pick<ScreenProps, 'frame'> {
  onClose?(): void;
}

export function LedgerRejectedSheet({ frame, onClose = stayOnPage }: LedgerRejectedSheetProps) {
  return (
    <InlineSheet
      frame={frame}
      onClose={onClose}
      footer={
        <PrototypeTarget id="ledger-close">
          <PageActions mode="management" primary={{ label: 'Close', onClick: onClose }} />
        </PrototypeTarget>
      }
    >
      <Flex
        direction="column"
        alignItems="center"
        px="space.05"
        pb="space.05"
        textAlign="center"
        color="ink.text-primary"
      >
        <Box>
          <LedgerTxRejected />
        </Box>
        <styled.span textStyle="heading.05" mt="space.05">
          The operation on device was rejected
        </styled.span>
      </Flex>
    </InlineSheet>
  );
}

// The `review` screen: the shipped STX send Review on its own, the step before
// every end state in this area. Kept in every variant; no concept redesigns it.
// Confirm goes on to the pending STX end screen (a software account; a Ledger
// account gets the sheet above first).
export function ReviewScreen({ frame, onNavigate }: ScreenProps) {
  return <Review frame={frame} onConfirm={() => onNavigate?.('stx')} />;
}
