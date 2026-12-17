import { useState } from 'react';

import { Box, Flex } from 'leather-styles/jsx';

import {
  ApprovalAssetRow,
  ApprovalCaution,
  ApprovalChoice,
  ApprovalChoiceList,
  ApprovalContractRow,
  ApprovalDetailGroup,
  ApprovalDetailGroups,
  ApprovalExactAmount,
  ApprovalFeeIcon,
  ApprovalFeeRow,
  ApprovalFooter,
  ApprovalHeader,
  ApprovalOptionsProvider,
  ApprovalRecipientRow,
  ApprovalRow,
  ApprovalShell,
  ApprovalSwitchRow,
  Button,
  StxAvatarIcon,
} from '@leather.io/ui';

import { galleryAddress } from '../gallery-addresses';
import { Section, Slot } from '../gallery-layout';
import {
  type FooterAcknowledged,
  type ShellAccount,
  type ShellNetwork,
  type ShellRequester,
  cautionDetails,
  footerStatement,
  footerTotal,
  galleryBitcoinAddress,
  galleryContractId,
  galleryTxId,
  hostileContractId,
  hostileOrigin,
  hostileRecipientNames,
  hostileSymbols,
  longUnbroken,
  shellAccount,
  shellHeights,
  shellLedgerAccount,
  shellMainnet,
  shellSite,
  shellWidths,
} from './approval-gallery-fixtures';
import { SizeToolbar } from './size-toolbar';

const shellTestnet: ShellNetwork = { id: 'testnet', name: 'Testnet' };

const shellVaultAccount: ShellAccount = {
  ...shellAccount,
  vault: { name: 'Team Treasury' },
};

const shellHostileAccount: ShellAccount = {
  icon: 'pizza',
  signer: 'software',
  name: `Account 1 \u202E${longUnbroken}`,
  address: `${galleryAddress}\u202Eevil`,
};

const shellNewSite: ShellRequester = {
  origin: 'http://localhost:3000',
  connection: 'not-connected',
  context: {
    status: 'caution',
    kind: 'new-site',
    label: 'New site',
    description: 'You haven’t used this site with Leather before.',
  },
};

const shellFlaggedSite: ShellRequester = {
  origin: 'https://claim-sbtc.net',
  connection: 'connected',
  context: {
    status: 'blocked',
    label: 'Reported site',
    description: 'This site has been reported for stealing funds.',
  },
};

const shellInternal: ShellRequester = {
  source: 'internal',
  context: {
    status: 'neutral',
    label: 'Started in Leather',
    description: 'You started this transfer in Leather.',
  },
};

const shellEmbedded: ShellRequester = {
  origin: 'https://stx.asigna.io',
  frameOrigin: 'https://app.velar.com',
  connection: 'connected',
  transport: 'walletconnect',
};

const shellLongHost: ShellRequester = {
  origin: `https://${'leather.io.'.repeat(8)}evil.example`,
  connection: 'not-connected',
  context: {
    status: 'caution',
    kind: 'new-site',
    label: `New site \u202E${longUnbroken}`,
    description: `\u202E${longUnbroken}`,
  },
};

const shellLongHint = 'Leather keeps this text in view without hiding the buttons. '.repeat(17);

const shellLongRows = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];

export function ApprovalShellGallery() {
  const [shellWidth, setShellWidth] = useState(shellWidths[0]);
  const [shellHeight, setShellHeight] = useState(shellHeights[0]);
  const [isShellLaunching, setIsShellLaunching] = useState(false);
  const [shellAcknowledged, setShellAcknowledged] = useState<FooterAcknowledged>();
  const [isShellSwitchOn, setIsShellSwitchOn] = useState(false);
  const [shellChoice, setShellChoice] = useState('standard');
  const shellFrame = { width: shellWidth, height: shellHeight };
  return (
    <Section
      title="Approval shell and header"
      note="Complete shells from @leather.io/ui: header, scrolling body and the footer. The buttons set the frame size of every shell."
    >
      <SizeToolbar
        width={shellWidth}
        height={shellHeight}
        hasWideGap
        onWidthChange={setShellWidth}
        onHeightChange={setShellHeight}
      >
        <Button
          size="sm"
          variant={isShellLaunching ? 'solid' : 'outline'}
          onClick={() => setIsShellLaunching(isLaunching => !isLaunching)}
        >
          Launching
        </Button>
      </SizeToolbar>
      <ApprovalOptionsProvider isSolo={false}>
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
          <Slot label="Ready">
            <Box style={shellFrame}>
              <ApprovalShell
                title={`Send 2,400\u00a0STX`}
                isLaunching={isShellLaunching}
                header={
                  <ApprovalHeader
                    requester={shellSite}
                    account={shellAccount}
                    network={shellMainnet}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey="shell-ready"
                    primaryLabel="Approve"
                    total={footerTotal}
                    onPrimaryClick={() => undefined}
                    onSecondaryClick={() => undefined}
                  />
                }
              >
                <Flex direction="column" gap="space.03" px="space.05">
                  <ApprovalAssetRow
                    icon={<StxAvatarIcon size="md" />}
                    label="You send"
                    direction="out"
                    bound="exact"
                    amount={<ApprovalExactAmount value="2,400.000000" symbol="STX" />}
                    fiat="$1,949.76"
                  />
                  <ApprovalRecipientRow address={galleryAddress} />
                  <ApprovalFeeRow
                    amount={<ApprovalExactAmount value="0.002100" symbol="STX" />}
                    fiat="< $0.01"
                    speed="standard"
                    summary="Standard"
                    onEdit={() => undefined}
                  />
                </Flex>
              </ApprovalShell>
            </Box>
          </Slot>
          <Slot label="Warned, hold to confirm">
            <Box style={shellFrame}>
              <ApprovalShell
                title="Call a contract"
                isLaunching={isShellLaunching}
                header={
                  <ApprovalHeader
                    requester={shellNewSite}
                    account={shellAccount}
                    network={shellTestnet}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey="shell-warned"
                    primaryLabel="Approve"
                    primaryIntent="danger"
                    total={footerTotal}
                    reversibility="signed-copy"
                    confirmation={{ mode: 'hold', holdLabel: 'Hold to approve' }}
                    onPrimaryClick={() => undefined}
                    onSecondaryClick={() => undefined}
                  />
                }
              >
                <Flex direction="column" gap="space.03" px="space.05">
                  <ApprovalCaution title="No limit on what this call can move">
                    {cautionDetails}
                  </ApprovalCaution>
                  <ApprovalContractRow label="Contract" contractId={galleryContractId} />
                  <ApprovalFeeRow
                    amount={<ApprovalExactAmount value="0.002100" symbol="STX" />}
                    fiat="< $0.01"
                    speed="standard"
                    summary="Standard"
                  />
                </Flex>
              </ApprovalShell>
            </Box>
          </Slot>
          <Slot label="Blocked">
            <Box style={shellFrame}>
              <ApprovalShell
                title="Leather won’t sign this"
                isLaunching={isShellLaunching}
                header={
                  <ApprovalHeader
                    requester={shellFlaggedSite}
                    account={shellAccount}
                    network={shellMainnet}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey="shell-blocked"
                    primaryLabel="Approve"
                    secondaryLabel="Close"
                    blockedReason="Leather won’t sign requests from a reported site."
                    onPrimaryClick={() => undefined}
                    onSecondaryClick={() => undefined}
                  />
                }
              >
                <Flex direction="column" gap="space.03" px="space.05">
                  <ApprovalCaution tone="blocking" title="This site is reported for stealing funds">
                    Close this request and leave the site.
                  </ApprovalCaution>
                  <ApprovalRecipientRow
                    address={galleryAddress}
                    context={{ status: 'blocked', label: 'Reported address' }}
                  />
                </Flex>
              </ApprovalShell>
            </Box>
          </Slot>
          <Slot label="Busy, started in Leather">
            <Box style={shellFrame}>
              <ApprovalShell
                title="Send BTC"
                isLaunching={isShellLaunching}
                header={
                  <ApprovalHeader
                    requester={shellInternal}
                    account={shellLedgerAccount}
                    network={shellMainnet}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey="shell-busy"
                    primaryLabel="Approve"
                    total={footerTotal}
                    hint="Waiting for your Ledger"
                    isBusy
                    onPrimaryClick={() => undefined}
                    onSecondaryClick={() => undefined}
                  />
                }
              >
                <Flex direction="column" gap="space.03" px="space.05">
                  <ApprovalRecipientRow address={galleryBitcoinAddress} />
                </Flex>
              </ApprovalShell>
            </Box>
          </Slot>
          <Slot label="Long content, connecting, 1,000 characters in the footer">
            <Box style={shellFrame}>
              <ApprovalShell
                title="Review a long request before you sign it"
                isLaunching={isShellLaunching}
                header={
                  <ApprovalHeader
                    requester={shellEmbedded}
                    account={shellVaultAccount}
                    isConnecting
                    network={shellMainnet}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey="shell-long"
                    primaryLabel="Approve"
                    total={footerTotal}
                    hint={shellLongHint}
                    confirmation={{
                      mode: 'acknowledge',
                      statement: footerStatement,
                      acknowledged: shellAcknowledged,
                      onAcknowledgedChange: setShellAcknowledged,
                    }}
                    onPrimaryClick={() => undefined}
                    onSecondaryClick={() => undefined}
                  />
                }
              >
                <Flex direction="column" gap="space.03" px="space.05">
                  {shellLongRows.map((label, index) => (
                    <ApprovalRow key={index} label={`${label} detail`} value={galleryTxId} />
                  ))}
                  <ApprovalSwitchRow
                    title="Let this send use protected coins"
                    caption="Only if they hold nothing you want to keep"
                    isChecked={isShellSwitchOn}
                    onCheckedChange={setIsShellSwitchOn}
                  />
                  <ApprovalChoiceList
                    label="Fee speed"
                    value={shellChoice}
                    onValueChange={setShellChoice}
                  >
                    <ApprovalChoice
                      value="standard"
                      label="Standard"
                      icon={<ApprovalFeeIcon speed="standard" />}
                      caption="Estimated by Leather"
                    />
                    <ApprovalChoice
                      value="fast"
                      label="Fast"
                      icon={<ApprovalFeeIcon speed="fast" />}
                      caption="Estimated by Leather"
                    />
                  </ApprovalChoiceList>
                  <Box px="space.04">
                    <ApprovalDetailGroups>
                      <ApprovalDetailGroup label="Transaction">
                        <ApprovalRow label="Nonce" value="42" />
                        <ApprovalRow label="Transaction ID" value={galleryTxId} />
                      </ApprovalDetailGroup>
                      <ApprovalDetailGroup label="Last detail">
                        <ApprovalRow label="Last row" value="End of the request" />
                      </ApprovalDetailGroup>
                    </ApprovalDetailGroups>
                  </Box>
                </Flex>
              </ApprovalShell>
            </Box>
          </Slot>
          <Slot label="Hostile text">
            <Box style={shellFrame}>
              <ApprovalShell
                title={`Send to \u202E${longUnbroken}`}
                isLaunching={isShellLaunching}
                header={
                  <ApprovalHeader
                    requester={shellLongHost}
                    account={shellHostileAccount}
                    network={{ id: 'devnet', name: `Mainnet \u202E${longUnbroken}` }}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey="shell-hostile"
                    primaryLabel="Approve"
                    total={{
                      label: `Total \u202E${longUnbroken}`,
                      amount: { value: '1,000', symbol: hostileSymbols[0] },
                    }}
                    blockedReason={`${hostileOrigin} ${longUnbroken}`}
                    onPrimaryClick={() => undefined}
                    onSecondaryClick={() => undefined}
                  />
                }
              >
                <Flex direction="column" gap="space.03" px="space.05">
                  <ApprovalRecipientRow
                    address={`${galleryAddress}\u202Eevil`}
                    name={hostileRecipientNames[0]}
                  />
                  <ApprovalContractRow label="Contract" contractId={hostileContractId} />
                  <ApprovalRow label={longUnbroken} value={`\u202E${longUnbroken}`} />
                </Flex>
              </ApprovalShell>
            </Box>
          </Slot>
          <Slot label="Unknown origin, no account, blank title">
            <Box style={shellFrame}>
              <ApprovalShell
                title=""
                isLaunching={isShellLaunching}
                header={
                  <ApprovalHeader
                    requester={{ origin: hostileOrigin, connection: 'connected' }}
                    network={{ id: 'signet', name: '' }}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey="shell-unknown"
                    primaryLabel="Close"
                    isSingle
                    onPrimaryClick={() => undefined}
                    onSecondaryClick={() => undefined}
                  />
                }
              >
                <Flex direction="column" gap="space.03" px="space.05">
                  <ApprovalRow label="Request" value="Nothing to show" />
                </Flex>
              </ApprovalShell>
            </Box>
          </Slot>
        </Flex>
      </ApprovalOptionsProvider>
    </Section>
  );
}
