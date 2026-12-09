import { styled } from 'leather-styles/jsx';

import { AddressDisplayer, BtcAvatarIcon } from '@leather.io/ui';

import { decided, resulted, viewed } from '../approval-flows.events';
import { ApprovalFooter } from '../pattern/approval-footer';
import { truncateMiddle } from '../pattern/approval-format';
import { ApprovalHeader } from '../pattern/approval-header';
import { ApprovalCallout, ApprovalCaution, ApprovalNote } from '../pattern/approval-notices';
import {
  ApprovalAssetRow,
  ApprovalCopyAction,
  ApprovalFeeRow,
  ApprovalIdentifier,
  ApprovalRecipientRow,
  ApprovalRow,
  ExactAmount,
} from '../pattern/approval-rows';
import { ApprovalIntent, ApprovalSection, ApprovalShell } from '../pattern/approval-shell';
import { ApprovalSwitchRow } from '../pattern/approval-switch-row';
import { testnetSwitchProps } from '../pattern/approval-testnet-switch';
import { ApprovalPanel } from '../pattern/approval-tray';
import type { ApprovalAccount } from '../pattern/approval-types';
import {
  account1,
  btcAccount1,
  btcSigner,
  btcVault,
  btcVaultAddress,
  gamma,
  leatherApp,
  mainnet,
  stackingDao,
  testnet,
  vaultBroadcastRule,
  vaultProposalSigned,
} from './fixtures';
import type { Scenario } from './scenario';

const testnetAccount1: ApprovalAccount = {
  ...account1,
  address: 'ST2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKQYAC0RQ',
};

const proposalRecipient = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';

const commitmentHash = '786871b3accff01344307e0a624a679ae0f6256b6ac479ed5a4ed91e904f857a';

const structuredHash = 'f2c3ee79cb35480a1ed5e9d307aa577300f6761aece40b3089df4ef87bb05959';

const structuredMemoBytes = '0x766f746520666f72';

const structuredDomainName = 'StackingDAO Governance';

const ownershipMessage = `Welcome back. Sign this message to prove you own this address.

Purpose: list inscriptions for sale
Nonce: 8f21c0a93d4e
Issued: 2026-09-25T10:42:07Z
Expires: 2026-09-25T10:52:07Z

This request does not start a transaction and costs nothing. Your signature lets the marketplace confirm that new listings come from you.`;

const taprootMessage = `Sign to confirm you own this Taproot address before we send your airdrop.

Address: ${btcAccount1.taproot}
Nonce: 7d3a91c0e2
Issued: 2026-09-28T09:20:11Z`;

const stacksPlainMessage = `I agree to the StackingDAO community guidelines and want to post in the governance forum.

Nonce: 51f0a8e3`;

export const messageScenarios: Scenario[] = [
  {
    id: 'message-bip322',
    family: 'message',
    label: 'Sign a Bitcoin message',
    method: 'signMessage · BIP-322 · p2wpkh',
    captureId: '10-sign-message-bip322',
    refs: ['#2668', '#2587'],
    securityRefs: [223],
    events: [
      viewed('signMessage', 'message', 'none'),
      decided('approve', '10_to_30s'),
      resulted('signed'),
    ],
    note: 'The message leads, in a fixed-height panel that scrolls on its own, so the buttons never move; the “Scroll to read all” hint only shows when the message overflows. The signing address is named by address type, instead of a truncated address tacked onto the “Requested by” sentence. The account is read-only and the network sits in the header, like every other request.',
    render() {
      return (
        <ApprovalShell
          footer={<ApprovalFooter primaryLabel="Sign" outcome="No fee, and no bitcoin moves." />}
        >
          <ApprovalHeader requester={gamma} account={btcSigner} network={mainnet} />
          <ApprovalIntent title="Sign a message" kind="Bitcoin message · BIP-322" />
          <ApprovalSection>
            <ApprovalPanel
              label="Message"
              maxHeight="208px"
              trailing={
                <styled.span textStyle="caption.01" color="ink.text-subdued">
                  Scroll to read all
                </styled.span>
              }
            >
              {ownershipMessage}
            </ApprovalPanel>
          </ApprovalSection>
          <ApprovalSection>
            <ApprovalRow
              label="Address type"
              value="Native SegWit"
              caption={`${truncateMiddle(btcAccount1.nativeSegwit, 4)} · BIP-322`}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'message-stacks-structured',
    family: 'message',
    label: 'Sign structured data (SIP-018)',
    method: 'stx_signStructuredMessage · stx_signMessage (structured)',
    captureId: '09-stx-sign-message',
    refs: ['#2668', '#2587'],
    securityRefs: [79, 176],
    note: 'The domain the signature is bound to comes first, in the order a Ledger shows it (chain id, name, version); the chain id is the only network fact inside the payload, so Leather names the network it stands for and checks it against the header. The message reads as one row per field, with the voter matched to your account and the full message hash one tap away. Binary values read as bytes, labelled with their length, never as text, so a value can’t pass for words it doesn’t contain. Today the screen can show three network labels from three sources, the domain name reads as a heading with nothing saying the site set it, and the signing address is never named.',
    render() {
      return (
        <ApprovalShell footer={<ApprovalFooter primaryLabel="Sign" />}>
          <ApprovalHeader requester={stackingDao} account={account1} network={mainnet} />
          <ApprovalIntent title="Sign structured data" kind="Stacks message · SIP-018" />
          <ApprovalCallout title="A contract can accept this signature as approval later">
            Signing this message costs no fee.
          </ApprovalCallout>
          <ApprovalSection label="Domain">
            <ApprovalRow label="Chain id" value="1" caption="Mainnet · matches your network" />
            <ApprovalRow label="Name" value={structuredDomainName} caption="Set by the site" />
            <ApprovalRow label="Version" value="1.0.0" />
          </ApprovalSection>
          <ApprovalSection label="Message">
            <ApprovalRow label="proposal-id" value="u17" />
            <ApprovalRow label="choice" value='"for"' />
            <ApprovalRow
              label="voter"
              value="Account 1"
              caption={`${truncateMiddle(account1.address, 4)} · your address`}
            />
            <ApprovalRow label="weight" value="u1250000000" />
            <ApprovalRow label="expires-at" value="u182400" />
            <ApprovalRow
              stacked
              label="memo"
              value={<ApprovalIdentifier>{structuredMemoBytes}</ApprovalIdentifier>}
              caption="Bytes · 8 bytes, shown as hex, not text"
            />
          </ApprovalSection>
          <ApprovalSection label="Details" divided collapsible summary="Message hash">
            <ApprovalRow
              stacked
              label="Message hash"
              value={<ApprovalIdentifier>{structuredHash}</ApprovalIdentifier>}
              action={<ApprovalCopyAction value={structuredHash} label="Copy message hash" />}
              caption="SIP-018 · Clarity value"
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'message-stacks-structured-other-domain',
    family: 'message',
    label: 'Structured data names another app',
    method: 'stx_signStructuredMessage · domain names an app other than the site asking',
    refs: ['#2668'],
    securityRefs: [176],
    note: 'A SIP-018 signature is bound to the domain in the message, not to the site that asked for it, so a contract that trusts that domain can accept the signature later. When the domain names a different app from the site asking, a caution under the title names both, and the domain name row says it isn’t the site asking. The chain id is still checked against the network in the header. Sign stays available, because a site can have a real reason to ask, but the caution comes first.',
    render() {
      return (
        <ApprovalShell footer={<ApprovalFooter primaryLabel="Sign" />}>
          <ApprovalHeader requester={gamma} account={account1} network={mainnet} />
          <ApprovalIntent title="Sign structured data" kind="Stacks message · SIP-018" />
          <ApprovalCaution title={`This message is for ${structuredDomainName}, not gamma.io`}>
            {`gamma.io is asking you to sign under another app’s name. Anything that trusts ${structuredDomainName} could accept this signature. Cancel unless you expected this.`}
          </ApprovalCaution>
          <ApprovalSection label="Domain">
            <ApprovalRow label="Chain id" value="1" caption="Mainnet · matches your network" />
            <ApprovalRow
              label="Name"
              value={structuredDomainName}
              caption="Not the site asking · gamma.io"
            />
            <ApprovalRow label="Version" value="1.0.0" />
          </ApprovalSection>
          <ApprovalSection label="Message">
            <ApprovalRow label="proposal-id" value="u17" />
            <ApprovalRow label="choice" value='"for"' />
            <ApprovalRow
              label="voter"
              value="Account 1"
              caption={`${truncateMiddle(account1.address, 4)} · your address`}
            />
          </ApprovalSection>
          <ApprovalSection label="Details" divided collapsible summary="Message hash">
            <ApprovalRow
              stacked
              label="Message hash"
              value={<ApprovalIdentifier>{structuredHash}</ApprovalIdentifier>}
              action={<ApprovalCopyAction value={structuredHash} label="Copy message hash" />}
              caption="SIP-018 · Clarity value"
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'message-sign-in',
    family: 'message',
    label: 'Sign in to a Leather app',
    method: 'signMessage · stx_signMessage (Leather sign-in text)',
    refs: ['#2753', '#2690', '#2671'],
    events: [
      viewed('signMessage', 'message', 'none'),
      decided('approve', 'under_3s'),
      resulted('signed'),
    ],
    note: 'Leather already refuses sign-in text whose Domain line does not match the site asking. This screen builds on that check: it recognises the format and shows the parsed fields as rows, with a human date instead of an epoch timestamp, and it checks the Network line against the connected network, which it does not do today. The same detection could carry Sign in with Stacks once that format is settled.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Sign in"
              outcome="Signing in doesn’t give this site access to your funds."
            />
          }
        >
          <ApprovalHeader requester={leatherApp} account={btcSigner} network={mainnet} />
          <ApprovalIntent
            title="Sign in to app.leather.io"
            kind="Bitcoin message · Leather sign-in, recognised by Leather"
          />
          <ApprovalSection>
            <ApprovalRow label="Domain" value="app.leather.io" caption="Matches the site asking" />
            <ApprovalRow label="Application" value="Multisig" />
            <ApprovalRow label="Network" value="Mainnet" caption="Matches your network" />
            <ApprovalRow
              label="Address type"
              value="Native SegWit"
              caption={truncateMiddle(btcAccount1.nativeSegwit, 4)}
            />
            <ApprovalRow label="Issued" value="25 Sep 2026, 10:42" caption="Just now" />
          </ApprovalSection>
          <ApprovalSection label="Details" divided collapsible summary="Signing address">
            <ApprovalRow
              stacked
              label="Signing address"
              value={<AddressDisplayer address={btcAccount1.nativeSegwit} />}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'message-multisig-proposal',
    family: 'message',
    label: 'Propose a vault transaction',
    method:
      'proposed: vault propose request (PSBT + commitment) · today: signMessage over the hash',
    refs: ['#2587', '#2773'],
    note: 'Today the first popup of a proposal shows a 64-character hash under an ownership disclaimer; here Leather decodes the proposed transaction, keeps the commitment (a sha256 over tag, vault address, PSBT and timestamp) as a quiet detail, and Propose signs only that commitment with Account 1’s key. The proposer adds a transaction signature in a separate review, and broadcast is a third action after the threshold is met. Unlike a plain message, which Leather refuses while a vault is connected, this request names its vault, which needs the descriptor matched to a vault added in Leather. The decoded review still needs the web app to send the PSBT and timestamp next to the hash so Leather can recompute it, an RPC change that does not exist yet. The phase separation follows the current production flow.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Propose"
              reversibility="proposal"
              total={{
                label: 'Total from vault',
                amount: <ExactAmount value="0.10001050" symbol="BTC" />,
                fiat: '$10,978.95',
              }}
            />
          }
        >
          <ApprovalHeader requester={leatherApp} account={btcVault} network={mainnet} />
          <ApprovalIntent
            title="Propose sending BTC from Team Treasury"
            kind="Vault proposal · decoded by Leather"
          />
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<BtcAvatarIcon size="md" />}
              label="Leaves the vault"
              qualifier="Only once approved"
              amount={<ExactAmount value="0.10000000" symbol="BTC" />}
              fiat="$10,977.80"
            />
            <ApprovalRecipientRow address={<AddressDisplayer address={proposalRecipient} />} />
            <ApprovalRow
              label="Change to the vault"
              value={<ExactAmount value="0.64998950" symbol="BTC" />}
              caption={`${truncateMiddle(btcVaultAddress, 4)} · checked by Leather`}
            />
            <ApprovalFeeRow
              amount={<ExactAmount value="0.00001050" symbol="BTC" />}
              fiat="$1.15"
              caption="Set by app · 5 sat/vB · paid by the vault"
            />
          </ApprovalSection>
          <ApprovalNote>
            {vaultProposalSigned} {vaultBroadcastRule}
          </ApprovalNote>
          <ApprovalSection
            label="Details"
            divided
            collapsible
            summary="Commitment and change address"
          >
            <ApprovalRow
              label="Commitment"
              stacked
              value={<ApprovalIdentifier>{commitmentHash}</ApprovalIdentifier>}
              action={<ApprovalCopyAction value={commitmentHash} label="Copy commitment" />}
              caption={[
                'Signed to create this proposal',
                'Recomputed by Leather from the proposal',
              ]}
            />
            <ApprovalRow
              stacked
              label="Change address"
              value={<AddressDisplayer address={btcVaultAddress} />}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'message-bip322-taproot',
    family: 'message',
    label: 'Sign a Bitcoin message with Taproot',
    method: 'signMessage · BIP-322 · p2tr',
    refs: ['#2668', '#2587'],
    securityRefs: [223],
    events: [
      viewed('signMessage', 'message', 'none'),
      decided('approve', '10_to_30s'),
      resulted('signed'),
    ],
    note: 'The same message screen with the two facts a verifier needs as rows: the format, BIP-322, and the address type, Taproot, with the address. Sites can also ask for the older format (type legacy), the Bitcoin Signed Message style that uses ECDSA keys; it works for Native SegWit but can’t sign for a Taproot address, whose keys use a different signature scheme. So legacy plus Taproot would be refused before this screen with an error the site can act on, and legacy plus Native SegWit would say “Legacy” in the format row. Today Leather ignores the type parameter and always signs BIP-322, so a site that asked for legacy gets a signature it may not be able to check.',
    render() {
      return (
        <ApprovalShell
          footer={<ApprovalFooter primaryLabel="Sign" outcome="No fee, and no bitcoin moves." />}
        >
          <ApprovalHeader requester={gamma} account={btcSigner} network={mainnet} />
          <ApprovalIntent title="Sign a message" kind="Bitcoin message · BIP-322 · Taproot" />
          <ApprovalSection>
            <ApprovalPanel label="Message" maxHeight="176px">
              {taprootMessage}
            </ApprovalPanel>
          </ApprovalSection>
          <ApprovalSection>
            <ApprovalRow label="Format" value="BIP-322" caption="For SegWit and Taproot" />
            <ApprovalRow
              label="Address type"
              value="Taproot"
              caption={truncateMiddle(btcAccount1.taproot, 4)}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'message-stacks-plain',
    family: 'message',
    label: 'Sign a plain Stacks message',
    method: 'stx_signMessage · utf8',
    refs: ['#2668', '#2587'],
    events: [
      viewed('stx_signMessage', 'message', 'none'),
      decided('approve', '10_to_30s'),
      resulted('signed'),
    ],
    note: 'A plain text message that isn’t a sign-in. Leather looks for the sign-in format first; when it doesn’t find one, the screen says so in one quiet line, because nothing in the text was checked against the site, and the message leads in the same scrolling panel as a Bitcoin message. The signing key is named as the account’s Stacks key, since the site gets back the public key with the signature. Today the screen shows the message and the account, but not which key signs or that it isn’t a sign-in.',
    render() {
      return (
        <ApprovalShell
          footer={<ApprovalFooter primaryLabel="Sign" outcome="No fee, and nothing moves." />}
        >
          <ApprovalHeader requester={stackingDao} account={account1} network={mainnet} />
          <ApprovalIntent title="Sign a message" kind="Stacks message · plain text" />
          <ApprovalCallout title="Leather didn’t check this text">
            It isn’t a sign-in message, so read it before you sign.
          </ApprovalCallout>
          <ApprovalSection>
            <ApprovalPanel label="Message" maxHeight="176px">
              {stacksPlainMessage}
            </ApprovalPanel>
          </ApprovalSection>
          <ApprovalSection>
            <ApprovalRow
              label="Signed with"
              value="Account 1’s Stacks key"
              caption={`${truncateMiddle(account1.address, 4)} · the site gets the public key`}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'message-network-optin',
    family: 'message',
    label: 'Sign a message when the site is on Testnet and Leather is on Mainnet',
    method: 'stx_signMessage · utf8 · site connected on Testnet',
    refs: ['#2671', '#2752'],
    note: 'The message-signing side of the Testnet connect screen. The site connected on Testnet, so the request is answered on the site’s network, named in the header, and signed with the account’s Testnet key; switching Leather itself is the same separate choice, off by default, as on connect. Answering on the site’s network needs Leather to read the network it already stores with each connection, which it does not do yet.',
    render() {
      return (
        <ApprovalShell
          footer={<ApprovalFooter primaryLabel="Sign" outcome="No fee, and nothing moves." />}
        >
          <ApprovalHeader requester={stackingDao} account={testnetAccount1} network={testnet} />
          <ApprovalIntent title="Sign a message" kind="Stacks message · plain text · on Testnet" />
          <ApprovalCallout title="Leather didn’t check this text">
            It isn’t a sign-in message, so read it before you sign.
          </ApprovalCallout>
          <ApprovalSection>
            <ApprovalPanel label="Message" maxHeight="176px">
              {stacksPlainMessage}
            </ApprovalPanel>
          </ApprovalSection>
          <ApprovalSection>
            <ApprovalRow
              label="Signed with"
              value="Account 1’s Testnet Stacks key"
              caption={`${truncateMiddle(testnetAccount1.address, 4)} · the site gets the public key`}
            />
          </ApprovalSection>
          <ApprovalSection divided>
            <ApprovalSwitchRow {...testnetSwitchProps} />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
];
