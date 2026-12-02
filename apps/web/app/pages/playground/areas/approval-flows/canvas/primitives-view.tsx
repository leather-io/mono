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
} from '../directions/handshake-rows';
import { ApprovalArgumentRow } from '../pattern/approval-argument-row';
import { ApprovalDetailGroup, ApprovalDetailGroups } from '../pattern/approval-detail-group';
import { ApprovalDirectionProvider } from '../pattern/approval-direction';
import { ApprovalFingerprint } from '../pattern/approval-fingerprint';
import { ApprovalIdentityContextLabel } from '../pattern/approval-identity-context';
import { ApprovalOptionsProvider } from '../pattern/approval-options';
import {
  ApprovalAssetRow,
  ApprovalRecipientRow,
  ApprovalRow,
  ExactAmount,
} from '../pattern/approval-rows';
import { ApprovalSection } from '../pattern/approval-shell';
import { ApprovalSigners } from '../pattern/approval-signers';
import { ApprovalSwitchRow } from '../pattern/approval-switch-row';
import { testnetSwitchProps } from '../pattern/approval-testnet-switch';
import type { ApprovalAccount } from '../pattern/approval-types';
import { bitflowQuote, ledgerBitcoinAddress } from '../scenarios/fixtures';
import {
  CanvasNarrowNavigation,
  CanvasRail,
  RailLink,
  useCanvasNavigation,
} from './canvas-navigation';
import { useCanvasSettings } from './canvas-settings';
import { CanvasToolbar } from './canvas-toolbar';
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

const previewId = 'approval-preview';
const gallerySections = [
  { id: previewId, label: 'Preview' },
  { id: 'approval-spacing', label: 'Spacing' },
  { id: 'approval-rows', label: 'Rows and details' },
  { id: 'approval-labels', label: 'Fields, actions and groups' },
  { id: 'approval-detail-fields', label: 'Detail fields' },
  { id: 'approval-screens', label: 'Approval review' },
  { id: 'approval-disclosure', label: 'Details disclosure' },
  { id: 'approval-swap', label: 'Swap review' },
  { id: 'approval-states', label: 'States and devices' },
  { id: 'fee-icon-motion', label: 'Fee icon motion' },
];
const galleryColumns = 'repeat(auto-fit, minmax(min(100%, 370px), 1fr))';

export function PrimitivesView() {
  const { theme } = useCanvasSettings();
  const { scrollToAnchor } = useCanvasNavigation();
  const [activeSectionId, setActiveSectionId] = useState(previewId);

  useEffect(() => {
    function selectFromHash() {
      const section = gallerySections.find(item => `#${item.id}` === window.location.hash);
      setActiveSectionId(section?.id ?? previewId);
      if (section) scrollToAnchor(section.id);
    }
    selectFromHash();
    window.addEventListener('hashchange', selectFromHash);
    return () => window.removeEventListener('hashchange', selectFromHash);
  }, [scrollToAnchor]);

  function selectSection(id: string) {
    setActiveSectionId(id);
    window.history.replaceState(window.history.state, '', `#${id}`);
    scrollToAnchor(id);
  }

  const picker = (
    <styled.select
      aria-label="Jump to a primitive"
      value={activeSectionId}
      onChange={event => selectSection(event.target.value)}
      flex="1"
      minWidth="0"
      textStyle="label.03"
      color="ink.text-primary"
      bg="ink.background-primary"
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="sm"
      px="space.02"
      py="space.02"
    >
      {gallerySections.map(section => (
        <option key={section.id} value={section.id}>
          {section.label}
        </option>
      ))}
    </styled.select>
  );

  return (
    <Flex
      className={theme === 'dark' ? 'dark' : undefined}
      alignItems="flex-start"
      bg="ink.background-primary"
      color="ink.text-primary"
      minHeight="100vh"
    >
      <CanvasRail
        label="Primitives"
        summary={`${gallerySections.length} sections`}
        activeItemId={activeSectionId}
      >
        <Stack gap="1px" pt="space.01">
          {gallerySections.map(section => (
            <RailLink
              key={section.id}
              id={section.id}
              isActive={section.id === activeSectionId}
              onSelect={() => selectSection(section.id)}
            >
              <styled.span textStyle="caption.01">{section.label}</styled.span>
            </RailLink>
          ))}
        </Stack>
      </CanvasRail>
      <Box flex="1" minWidth="0">
        <CanvasToolbar navigation={<CanvasNarrowNavigation picker={picker} />} />
        <Box px={{ base: 'space.05', lg: 'space.08' }}>
          <PrimitivesGallery onSelectSection={selectSection} />
        </Box>
      </Box>
    </Flex>
  );
}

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

interface PrimitivesGalleryProps {
  onSelectSection(id: string): void;
}

function PrimitivesGallery({ onSelectSection }: PrimitivesGalleryProps) {
  const { update } = useCanvasSettings();
  const [selectedAccount, setSelectedAccount] = useState(0);
  const account = exampleAccounts[0];
  if (!account) return null;
  return (
    <Stack as="section" pt="space.07" pb="space.11" gap="space.07" maxWidth="960px" mx="auto">
      <styled.h1 id={previewId} textStyle="heading.03">
        Approval primitives
      </styled.h1>
      <PrimitiveSpacingControls />
      <Grid
        as="section"
        id="approval-rows"
        aria-label="Rows and details"
        scrollMarginTop="space.09"
        gridTemplateColumns={galleryColumns}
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
              onClick={event => {
                if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                event.preventDefault();
                onSelectSection('approval-screens');
              }}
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
          description="The Details chevron rotates as the section opens. A right chevron opens a separate view, and an external-link icon opens a site."
          component="ApprovalInteractionIndicator · HandshakeDisclosureRow · ApprovalSection"
        >
          <Stack gap="space.03">
            <ApprovalDirectionProvider direction={handshakeDirection}>
              <ApprovalOptionsProvider containers="interactive">
                <ApprovalSection label="Details" collapsible summary="Method and network">
                  <ApprovalRow label="Method" value="Sign transaction" />
                  <ApprovalRow label="Network" value="Bitcoin mainnet" />
                </ApprovalSection>
              </ApprovalOptionsProvider>
            </ApprovalDirectionProvider>
            <Popover.Root>
              <Popover.Trigger asChild>
                <styled.button type="button" width="100%" textAlign="left">
                  <HandshakeDisclosureRow label="About Bitcoin fees" presentation="overlay" />
                </styled.button>
              </Popover.Trigger>
              <Popover.Content align="start" aria-label="About Bitcoin fees">
                <styled.p textStyle="body.02">
                  Bitcoin miners collect the network fee when they include the transaction in a
                  block.
                </styled.p>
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
          description="Use plain text for card header status. An icon can identify the state within the same line height."
          component="ApprovalIdentityContextLabel · HandshakeRecipientRow"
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
              <ApprovalIdentityContextLabel
                context={{
                  status: 'clear',
                  label: 'Your account',
                  description: 'Belongs to this Leather wallet.',
                }}
              />
              <ApprovalIdentityContextLabel
                context={{
                  status: 'neutral',
                  label: 'BNS resolved',
                  description: 'A name lookup, not an endorsement.',
                }}
              />
              <ApprovalIdentityContextLabel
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
          description="Keep the estimate and minimum together. Select Estimate to see how the amount was calculated."
          component="HandshakeAssetRow · HandshakeLabelRow · HandshakeValueRow"
        >
          <Box className={handshakeOutline} p="space.04">
            <HandshakeAssetRow
              icon={<BtcAvatarIcon size="md" />}
              label="Estimated to receive"
              amount="0.00098000 BTC"
              fiat="$62.92"
              direction="in"
              estimateSource={bitflowQuote}
              qualifier="Minimum if successful: 0.00095000 BTC"
            />
          </Box>
        </PrimitiveExample>
        <PrimitiveExample
          id="approval-detail-fields"
          title="Detail fields"
          description="Group related fields under one heading. Argument types sit beside the label, and decoded amounts sit beneath the value."
          component="ApprovalDetailGroup · ApprovalRow · ApprovalArgumentRow"
        >
          <ApprovalDirectionProvider direction={handshakeDirection}>
            <ApprovalDetailGroups>
              <ApprovalDetailGroup label="Arguments">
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
                <ApprovalArgumentRow
                  argument={{ name: 'bond-index', type: 'optional', value: '(some u2)' }}
                />
              </ApprovalDetailGroup>
              <ApprovalDetailGroup label="Post conditions">
                <ApprovalRow label="Mode" value="Originator" />
                <ApprovalRow label="Listed post conditions" value="None" />
              </ApprovalDetailGroup>
            </ApprovalDetailGroups>
          </ApprovalDirectionProvider>
        </PrimitiveExample>
      </Grid>
      <Stack as="section" id="approval-screens" gap="space.05" scrollMarginTop="space.09">
        <styled.h2 textStyle="heading.04">Approval review</styled.h2>
        <Grid gridTemplateColumns={galleryColumns} gap="space.07" alignItems="start">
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
        <Grid gridTemplateColumns={galleryColumns} gap="space.07" alignItems="start">
          <PrimitiveExample
            title="Request states"
            description="Warnings, confirmation, submission feedback, queues, and inline details."
            component="ApprovalCaution · ApprovalFooter · ApprovalQueueBar · ApprovalSection"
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
