import { type ReactNode, useEffect, useState } from 'react';

import { Box, Flex, Grid, Stack, styled } from 'leather-styles/jsx';

import { AddressDisplayer, BtcAvatarIcon, CheckmarkCircleIcon, Popover } from '@leather.io/ui';

import { handshakeDirection } from '../directions/handshake-direction';
import { handshakeOutline } from '../directions/handshake-primitives';
import {
  HandshakeAssetRow,
  HandshakeCheckRow,
  HandshakeChoice,
  HandshakeDisclosureRow,
  HandshakeFeeRow,
  HandshakeGuarantee,
  HandshakePermission,
  HandshakeRecipientRow,
  HandshakeRow,
} from '../directions/handshake-rows';
import { HandshakeSection } from '../directions/handshake-section';
import { ApprovalArgumentRow } from '../pattern/approval-argument-row';
import { ApprovalDirectionProvider } from '../pattern/approval-direction';
import { ApprovalFingerprint } from '../pattern/approval-fingerprint';
import { ApprovalIdentityContextBadge } from '../pattern/approval-identity-context';
import { ApprovalAssetRow, ApprovalRecipientRow, ExactAmount } from '../pattern/approval-rows';
import { ApprovalSection } from '../pattern/approval-shell';
import { ApprovalSigners } from '../pattern/approval-signers';
import { ApprovalSwitchRow } from '../pattern/approval-switch-row';
import { testnetSwitchProps } from '../pattern/approval-testnet-switch';
import type { ApprovalAccount } from '../pattern/approval-types';
import { ledgerBitcoinAddress } from '../scenarios/fixtures';
import { useCanvasSettings } from './canvas-settings';
import { ApprovalAccountChoiceExample } from './primitive-account-example';
import { ApprovalFeeMotionExample } from './primitive-fee-motion-example';
import { ApprovalReviewExample, ContractCallExample } from './primitive-screen-examples';
import { PrimitiveSpacingControls } from './primitive-spacing-controls';
import { ApprovalDeviceExample, ApprovalStatesExample } from './primitive-state-examples';

const exampleAccounts: ApprovalAccount[] = [
  {
    name: 'Everyday',
    index: 0,
    address: 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7',
    icon: 'orange',
    signer: 'software',
  },
  {
    name: 'Savings',
    index: 1,
    address: 'SP3FBR2AGK5R7MC9Z4DT6YV80W8G4JN95H9FJ3Y89',
    icon: 'bank',
    signer: 'ledger',
  },
];

const gallerySections = [
  { id: 'approval-rows', label: 'Rows and details' },
  { id: 'approval-labels', label: 'Fields, actions and groups' },
  { id: 'approval-screens', label: 'Approval review' },
  { id: 'approval-disclosure', label: 'Details disclosure' },
  { id: 'approval-swap', label: 'Swap review' },
  { id: 'approval-states', label: 'States and devices' },
  { id: 'fee-icon-motion', label: 'Fee icon motion' },
];

interface PrimitiveExampleProps {
  id?: string;
  title: string;
  description: string;
  component: string;
  children: ReactNode;
}

function PrimitiveExample({ id, title, description, component, children }: PrimitiveExampleProps) {
  return (
    <Stack as="section" id={id} scrollMarginTop="space.09" gap="space.04" minWidth="0">
      <Stack gap="space.02">
        <styled.h2 textStyle="heading.05">{title}</styled.h2>
        <styled.p textStyle="caption.01" color="ink.text-subdued">
          {description}
        </styled.p>
      </Stack>
      <Box
        bg="ink.background-primary"
        borderWidth={1}
        borderColor="ink.border-default"
        borderRadius="lg"
        p="space.04"
        minWidth="0"
      >
        {children}
      </Box>
      <styled.code textStyle="caption.02" color="ink.text-subdued" overflowWrap="anywhere">
        {component}
      </styled.code>
    </Stack>
  );
}

export function PrimitivesView() {
  const { theme, update } = useCanvasSettings();
  const [isDetailOpen, setDetailOpen] = useState(true);
  const [isAdvancedOpen, setAdvancedOpen] = useState(true);
  const [selectedAccount, setSelectedAccount] = useState(0);
  useEffect(() => {
    const target = gallerySections.find(section => `#${section.id}` === window.location.hash);
    if (target) document.getElementById(target.id)?.scrollIntoView({ behavior: 'instant' });
  }, []);
  const account = exampleAccounts[0];
  if (!account) return null;
  return (
    <Stack
      as="section"
      className={theme === 'dark' ? 'dark' : undefined}
      bg="ink.background-primary"
      color="ink.text-primary"
      pt="space.07"
      pb="space.11"
      gap="space.07"
      maxWidth="960px"
      mx="auto"
    >
      <Stack gap="space.03">
        <styled.h1 textStyle="heading.03">Approval primitives</styled.h1>
        <Flex as="nav" aria-label="Approval component index" gap="space.03" flexWrap="wrap">
          {gallerySections.map(section => (
            <styled.a
              key={section.id}
              href={`#${section.id}`}
              color="ink.text-primary"
              textStyle="label.03"
              textDecoration="underline"
              textUnderlineOffset="3px"
            >
              {section.label}
            </styled.a>
          ))}
        </Flex>
      </Stack>
      <PrimitiveSpacingControls />
      <Grid
        as="section"
        id="approval-rows"
        aria-label="Rows and details"
        scrollMarginTop="space.09"
        columns={{ base: 1, md: 2 }}
        gap="space.07"
        alignItems="start"
      >
        <PrimitiveExample
          title="Asset and recipient"
          description="The arrow connects the amount you send to its recipient. A swap shows its two asset amounts together."
          component="ApprovalAssetRow · ApprovalRecipientRow · HandshakeSection"
        >
          <ApprovalDirectionProvider direction={handshakeDirection}>
            <ApprovalSection>
              <ApprovalAssetRow
                icon={<BtcAvatarIcon size="md" />}
                label="You send"
                qualifier="Exactly"
                amount={<ExactAmount value="0.00100000" symbol="BTC" />}
                fiat="$64.20"
                direction="out"
              />
              <ApprovalRecipientRow
                label="Recipient"
                address={<AddressDisplayer address={ledgerBitcoinAddress} />}
                metadata="From app"
              />
            </ApprovalSection>
          </ApprovalDirectionProvider>
        </PrimitiveExample>
        <PrimitiveExample
          id="approval-labels"
          title="Fields, actions and groups"
          description="Put the field label inside the card and name the action on the control. Add a heading above related rows when it tells the reader what the rows have in common."
          component="HandshakeFeeRow · ApprovalAccountPicker · ApprovalSwitchRow · HandshakeSection"
        >
          <Stack gap="space.03">
            <ApprovalAccountChoiceExample>
              <ApprovalSection>
                <ApprovalSwitchRow {...testnetSwitchProps} />
              </ApprovalSection>
              <ApprovalSection label="This site will be able to">
                <HandshakePermission kind="can">
                  See your addresses and balances
                </HandshakePermission>
                <HandshakePermission kind="can">
                  Request transaction and message approvals
                </HandshakePermission>
              </ApprovalSection>
              <ApprovalSection>
                <HandshakeFeeRow
                  label="Network fee"
                  amount={<ExactAmount value="0.00001200" symbol="BTC" />}
                  fiat="$1.32"
                  speed="standard"
                />
              </ApprovalSection>
            </ApprovalAccountChoiceExample>
            <styled.a
              href="#approval-screens"
              color="ink.text-primary"
              textStyle="label.03"
              textDecoration="underline"
            >
              Try changing the fee in Approval review
            </styled.a>
          </Stack>
        </PrimitiveExample>
        <PrimitiveExample
          title="Interaction cues"
          description="A filled card has one action cue. Change names an edit. A down chevron expands details, a right chevron opens a sheet or view, and an external-link icon opens a site."
          component="ApprovalInteractionIndicator · HandshakeDisclosureRow · HandshakeSection"
        >
          <Stack gap="space.03">
            <styled.button
              type="button"
              width="100%"
              textAlign="left"
              aria-expanded={isDetailOpen}
              aria-controls="primitive-request-details"
              onClick={() => setDetailOpen(current => !current)}
            >
              <HandshakeDisclosureRow
                label="Request details"
                caption="Who is asking and what they need"
                presentation="inline"
                isExpanded={isDetailOpen}
              />
            </styled.button>
            {isDetailOpen && (
              <Box id="primitive-request-details" className={handshakeOutline} px="space.04">
                <HandshakeRow label="Requesting app" value="app.example.com" />
              </Box>
            )}
            <HandshakeSection
              label="Advanced"
              collapsible
              summary="Two details"
              isOpen={isAdvancedOpen}
              onToggle={() => setAdvancedOpen(current => !current)}
            >
              <HandshakeRow label="Network" value="Bitcoin mainnet" />
              <HandshakeRow label="Account type" value="Software account" />
            </HandshakeSection>
            <Popover.Root>
              <Popover.Trigger asChild>
                <styled.button type="button" width="100%" textAlign="left">
                  <HandshakeDisclosureRow label="Network information" presentation="overlay" />
                </styled.button>
              </Popover.Trigger>
              <Popover.Content align="start" aria-label="Network information">
                <styled.p textStyle="body.02">Bitcoin mainnet</styled.p>
              </Popover.Content>
            </Popover.Root>
            <styled.button
              type="button"
              width="100%"
              textAlign="left"
              onClick={() => update({ view: 'viewer', screen: 'contract-call-known' })}
            >
              <HandshakeDisclosureRow label="Open approval review" presentation="view" />
            </styled.button>
          </Stack>
        </PrimitiveExample>
        <PrimitiveExample
          title="Choices"
          description="Selection controls share the filled surface. Disabled options use an outline."
          component="HandshakeChoice"
        >
          <Stack gap="space.03">
            <Stack role="radiogroup" aria-label="Example signing account" gap="space.02">
              {exampleAccounts.map((item, index) => (
                <HandshakeChoice
                  key={item.name}
                  label={item.name}
                  caption={item.signer === 'ledger' ? 'Ledger account' : 'Software account'}
                  isSelected={selectedAccount === index}
                  onSelect={() => setSelectedAccount(index)}
                />
              ))}
              <HandshakeChoice
                label="Unavailable account"
                isSelected={false}
                isDisabled
                onSelect={() => undefined}
              />
            </Stack>
          </Stack>
        </PrimitiveExample>
        <PrimitiveExample
          title="Identity context"
          description="Example states use facts, not a safety score. New is neutral; a lookalike deserves attention."
          component="ApprovalIdentityContextBadge · HandshakeRecipientRow"
        >
          <Stack gap="space.04">
            <HandshakeRecipientRow
              label="Recipient"
              address={<AddressDisplayer address={account.address} />}
              context={{
                status: 'neutral',
                label: 'New recipient',
                description: 'No previous sends to this address.',
              }}
            />
            <HandshakeRecipientRow
              label="Recipient"
              address={<AddressDisplayer address={account.address} />}
              context={{
                status: 'caution',
                label: 'Lookalike',
                description: 'Matches the ends of a known address, but the middle differs.',
              }}
              caption="Same ends as a past recipient, different middle."
            />
            <Flex gap="space.02" flexWrap="wrap">
              <ApprovalIdentityContextBadge
                context={{
                  status: 'clear',
                  label: 'Your account',
                  description: 'Belongs to this Leather wallet.',
                }}
              />
              <ApprovalIdentityContextBadge
                context={{
                  status: 'neutral',
                  label: 'BNS resolved',
                  description: 'A name lookup, not an endorsement.',
                }}
              />
              <ApprovalIdentityContextBadge
                context={{
                  status: 'blocked',
                  label: 'Reported site',
                  description: 'Reported for stealing funds in this example.',
                }}
              />
            </Flex>
          </Stack>
        </PrimitiveExample>
        <PrimitiveExample
          title="Safety notes"
          description="A guarantee is supporting text. A caution has its own notice surface."
          component="HandshakeGuarantee"
        >
          <Stack gap="space.04">
            <HandshakeGuarantee kind="strict" label="Only this amount" isWeak={false}>
              The transaction cannot send more than the amount shown.
            </HandshakeGuarantee>
            <HandshakeGuarantee kind="unrestricted" label="No spending limit" isWeak>
              Review the app and its permissions before approving.
            </HandshakeGuarantee>
          </Stack>
        </PrimitiveExample>
        <PrimitiveExample
          title="Estimated amount"
          description="The header marks an estimate and the value keeps its source nearby."
          component="HandshakeAssetRow · HandshakeLabelRow · HandshakeValueRow"
        >
          <Box className={handshakeOutline} p="space.04">
            <HandshakeAssetRow
              icon={<BtcAvatarIcon size="md" />}
              label="You receive"
              amount="0.00098000 BTC"
              fiat="$62.92"
              direction="in"
              estimateSource="App simulation"
            />
          </Box>
        </PrimitiveExample>
        <PrimitiveExample
          title="Contract arguments"
          description="Raw values and their decoded amounts in a compact details group."
          component="ApprovalArgumentRow"
        >
          <ApprovalDirectionProvider direction={handshakeDirection}>
            <HandshakeSection label="Arguments">
              <ApprovalArgumentRow
                argument={{
                  name: 'amount',
                  type: 'uint',
                  value: 'u1000000000',
                  decoded: <ExactAmount value="1,000.000000" symbol="STX" />,
                }}
              />
              <ApprovalArgumentRow
                argument={{ name: 'provider', type: 'optional', value: 'none' }}
              />
            </HandshakeSection>
          </ApprovalDirectionProvider>
        </PrimitiveExample>
      </Grid>
      <Stack as="section" id="approval-screens" gap="space.05" scrollMarginTop="space.09">
        <styled.h2 textStyle="heading.04">Approval review</styled.h2>
        <Grid columns={{ base: 1, md: 2 }} gap="space.07" alignItems="start">
          <PrimitiveExample
            title="Request examples"
            description="Compare wallet sends, app payments, signing, access, and unrestricted calls. Open the fee sheet on editable requests."
            component="JourneyApprovalView · ApprovalHeader · ApprovalFooter"
          >
            <ApprovalReviewExample />
          </PrimitiveExample>
          <PrimitiveExample
            id="approval-disclosure"
            title="Details disclosure"
            description="Open Details in the Zest approval to see the contract, function, arguments, nonce, and raw transaction in one expansion."
            component="ApprovalSection · HandshakeSection"
          >
            <ContractCallExample screen="contract-call-allow" />
          </PrimitiveExample>
          <PrimitiveExample
            id="approval-swap"
            title="Swap review"
            description="Compare what leaves and what arrives in one card. Each amount carries its own limit."
            component="ApprovalAssetRow · HandshakeSection"
          >
            <ContractCallExample screen="contract-call-known" />
          </PrimitiveExample>
        </Grid>
      </Stack>
      <Stack as="section" id="approval-states" gap="space.05" scrollMarginTop="space.09">
        <styled.h2 textStyle="heading.04">States and devices</styled.h2>
        <Grid columns={{ base: 1, md: 2 }} gap="space.07" alignItems="start">
          <PrimitiveExample
            title="Request states"
            description="Warnings, confirmation, submission feedback, queues, and detail trays."
            component="ApprovalCaution · ApprovalFooter · ApprovalQueueBar · ApprovalTray"
          >
            <ApprovalStatesExample />
          </PrimitiveExample>
          <PrimitiveExample
            title="Ledger"
            description="Open Sign on Ledger to inspect the hardware sheet and choose a device state."
            component="ApprovalLedgerSheet · ApprovalLedgerDevice"
          >
            <ApprovalDeviceExample />
          </PrimitiveExample>
          <PrimitiveExample
            title="Permissions and signers"
            description="Requested access, signing checks, message fingerprints, and vault progress."
            component="HandshakePermission · HandshakeCheckRow · ApprovalFingerprint · ApprovalSigners"
          >
            <Stack gap="space.03">
              <HandshakePermission kind="can">
                See the address of the selected account
              </HandshakePermission>
              <HandshakeCheckRow
                icon={<CheckmarkCircleIcon variant="small" color="green.action-primary-default" />}
                title="The request matches your network"
                caption="Bitcoin mainnet"
              />
              <ApprovalFingerprint label="Message fingerprint" value="b5f3c527e946d363" />
              <ApprovalSigners
                required={2}
                signers={[
                  { name: 'Everyday', device: 'extension', status: 'signed' },
                  { name: 'Savings', device: 'ledger', status: 'waiting' },
                ]}
              />
            </Stack>
          </PrimitiveExample>
        </Grid>
      </Stack>
      <ApprovalFeeMotionExample />
    </Stack>
  );
}
