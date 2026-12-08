import { styled } from 'leather-styles/jsx';

import { AddressDisplayer, Badge, SbtcAvatarIcon, StxAvatarIcon } from '@leather.io/ui';

import { decided, resulted, viewed } from '../approval-flows.events';
import { ApprovalFooter } from '../pattern/approval-footer';
import { displayOrigin } from '../pattern/approval-format';
import { ApprovalHeader } from '../pattern/approval-header';
import { ApprovalCallout, ApprovalCaution, ApprovalPermission } from '../pattern/approval-notices';
import {
  ApprovalAssetRow,
  ApprovalFeeRow,
  ApprovalRecipientRow,
  ApprovalRow,
  ApprovalRowAction,
  ExactAmount,
} from '../pattern/approval-rows';
import { ApprovalIntent, ApprovalSection, ApprovalShell } from '../pattern/approval-shell';
import { ApprovalSwitchRow } from '../pattern/approval-switch-row';
import { testnetSwitchProps } from '../pattern/approval-testnet-switch';
import { ApprovalPanel } from '../pattern/approval-tray';
import type { ApprovalAccount, ApprovalRequester } from '../pattern/approval-types';
import { BitflowSwapDetails } from './bitflow-swap-details';
import { ConnectAccountScenario } from './connect-account-scenario';
import {
  account1Stx,
  account3,
  bitflow,
  explorer,
  feeUnderOneCent,
  leatherApp,
  localDapp,
  mainnet,
  newSite,
  stxRecipient,
  testnet,
  vaultAccount,
  zest,
} from './fixtures';
import type { Scenario } from './scenario';

const unknownNetworkKey = 'pox5-devnet';

const leatherAppFirstVisit: ApprovalRequester = {
  ...leatherApp,
  connection: 'not-connected',
};

const hiddenAccount3: ApprovalAccount = {
  ...account3,
  balance: { amount: '3,250.000000', symbol: 'STX', fiat: '$2,640.30' },
};

const signInMessage = `Sign in to Zest
Nonce: 8f2c41d7
Issued: 2026-09-25 09:14 UTC`;

export const rulesScenarios: Scenario[] = [
  {
    id: 'sign-mismatch',
    family: 'rules',
    label: 'Signing while Leather is set to another account',
    method: 'stx_callContract · deny mode',
    refs: ['#2752', '#2708'],
    securityRefs: [15, 74, 100],
    events: [
      viewed('stx_callContract', 'contract_call', 'note', true),
      decided('approve', '10_to_30s'),
      resulted('broadcast'),
    ],
    note: 'The signer is always the account this site is connected to: it is in the header and cannot be switched here. Contract calls already sign with that account today; what is new is a neutral callout when Leather itself is set to another account, and message and PSBT signing losing their switcher to match. The title assumes Bitflow is on the proposed Leather-owned list of known contracts.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Approve"
              total={{
                amount: <ExactAmount value="1,000.003000" symbol="STX" />,
                fiat: '$812.40',
              }}
            />
          }
        >
          <ApprovalHeader requester={bitflow} account={account1Stx} network={mainnet} />
          <ApprovalIntent
            title="Swap STX for sBTC"
            kind="Contract call · Bitflow swap, recognised by Leather"
          />
          <ApprovalCallout title="Account 1 will sign this swap">
            This site is connected to Account 1. Leather is currently set to Account 3.
          </ApprovalCallout>
          <ApprovalSection label="What moves" isSwap>
            <ApprovalAssetRow
              icon={<StxAvatarIcon size="md" />}
              label="You send"
              qualifier="Exactly"
              amount={<ExactAmount value="1,000.000000" symbol="STX" />}
              fiat="$812.40"
            />
            <ApprovalAssetRow
              icon={<SbtcAvatarIcon size="md" />}
              label="Minimum if successful"
              amount={<ExactAmount value="0.00735000" symbol="sBTC" />}
              fiat="$806.87"
              direction="in"
            />
            <ApprovalFeeRow
              amount={<ExactAmount value="0.003000" symbol="STX" />}
              fiat={feeUnderOneCent}
              speed="standard"
              caption="Standard"
              action={<ApprovalRowAction label="Edit" />}
            />
          </ApprovalSection>
          <BitflowSwapDetails />
        </ApprovalShell>
      );
    },
  },
  {
    id: 'sign-hidden-account',
    family: 'rules',
    label: 'Signing with an account hidden in Leather',
    method: 'stx_transferStx · connected account hidden in the account list',
    securityRefs: [226],
    events: [
      viewed('stx_transferStx', 'transfer', 'note'),
      decided('approve', '10_to_30s'),
      resulted('broadcast'),
    ],
    note: 'Hiding an account only tidies the account list; it never hides who signs. The header always names the account that will sign, hidden or not, and one neutral line says it is hidden in Leather, so a request from a site connected to that account is never signed by an account the user can’t see.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Send"
              reversibility="once-confirmed"
              total={{
                amount: <ExactAmount value="250.003000" symbol="STX" />,
                fiat: '$203.10',
              }}
            />
          }
        >
          <ApprovalHeader requester={explorer} account={hiddenAccount3} network={mainnet} />
          <ApprovalIntent title="Send STX" kind="STX transfer · built by Leather" />
          <ApprovalCallout title="Account 3 is hidden in Leather">
            It’s still the account this site is connected to, and it signs this transfer.
          </ApprovalCallout>
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<StxAvatarIcon size="md" />}
              label="You send"
              qualifier="Exactly"
              amount={<ExactAmount value="250.000000" symbol="STX" />}
              fiat="$203.10"
            />
            <ApprovalRecipientRow address={<AddressDisplayer address={stxRecipient} />} />
            <ApprovalFeeRow
              amount={<ExactAmount value="0.003000" symbol="STX" />}
              fiat={feeUnderOneCent}
              speed="standard"
              caption="Standard"
              action={<ApprovalRowAction label="Edit" />}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'sign-not-connected',
    family: 'rules',
    label: 'A site that isn’t connected asks to sign',
    method: 'stx_callContract · from a site with no connection',
    securityRefs: [10, 22],
    events: [
      viewed('stx_callContract', 'contract_call', 'blocking'),
      decided('cancel', '3_to_10s'),
    ],
    note: 'Signing starts from a connection. A request from a site that hasn’t connected gets the Connect screen first, or, as here, a refusal: no account is shown because none was shared with this site, and nothing from the request is offered for approval. Cancel stays, and the site hears a rejection it can act on by asking to connect.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Approve"
              blockedReason="Connect this site before it asks you to sign."
            />
          }
        >
          <ApprovalHeader requester={newSite} network={mainnet} />
          <ApprovalIntent
            title="This site isn’t connected"
            kind="Contract call · stopped before anything was shown"
          />
          <ApprovalCaution
            tone="blocking"
            title="Leather only signs for connected sites"
            source="Leather’s connection list"
          >
            {displayOrigin(newSite.origin)} hasn’t connected to Leather, so it can’t ask you to
            sign.
          </ApprovalCaution>
          <ApprovalSection label="What you can do" divided>
            <styled.p textStyle="body.02" py="space.02">
              Connect from {displayOrigin(newSite.origin)} first, choose the account to share, then
              try again from the site.
            </styled.p>
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'network-unknown',
    family: 'rules',
    label: 'The site asks for a network Leather does not have',
    method: `stx_callContract · network: "${unknownNetworkKey}"`,
    refs: ['#2752'],
    events: [
      viewed('stx_callContract', 'contract_call', 'blocking'),
      decided('cancel', '3_to_10s'),
    ],
    note: 'An unknown network key stops the request instead of quietly falling back to the network Leather is on. The chip repeats the key exactly as the site sent it, no account line is shown because Leather can’t tell which address format an unknown network uses, and Cancel stays. Returning an error that names the network, rather than a plain rejection, needs an agreed RPC error code.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Approve"
              blockedReason="Leather can’t sign on a network it doesn’t know."
            />
          }
        >
          <ApprovalHeader
            requester={localDapp}
            network={mainnet}
            trailing={<Badge label={unknownNetworkKey} variant="error" flexShrink={0} />}
          />
          <ApprovalIntent
            title="Leather doesn’t know this network"
            kind="Contract call · stopped before anything was built"
          />
          <ApprovalCaution
            tone="blocking"
            title="Leather won’t use another network instead"
            source={`the site’s request, network "${unknownNetworkKey}"`}
          >
            Leather can’t check balances, fees or the result on a network it doesn’t have.
          </ApprovalCaution>
          <ApprovalSection label="Network">
            <ApprovalRow
              label="The site asked for"
              value={unknownNetworkKey}
              caption="Not in Leather"
            />
            <ApprovalRow label="Leather is on" value="Mainnet" />
          </ApprovalSection>
          <ApprovalSection label="What you can do" divided>
            <styled.p textStyle="body.02" py="space.02">
              If you run this network, add it in Leather’s network settings with the network key{' '}
              {unknownNetworkKey}, then try again from the site. Otherwise, switch the site to
              Mainnet or Testnet.
            </styled.p>
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'network-transaction-mismatch',
    family: 'rules',
    label: 'The transaction is built for another network',
    method: 'stx_signTransaction · built for Mainnet, site on Testnet',
    securityRefs: [111, 17, 16, 29, 175, 34],
    events: [
      viewed('stx_signTransaction', 'sign_transaction', 'blocking'),
      decided('cancel', '3_to_10s'),
    ],
    note: 'A Stacks transaction carries its own network. When that differs from the network the site is connected on, here Mainnet against Testnet, Leather stops: the header shows the network the site is connected on, the rows name both, and Leather never switches networks or signs for another one from a request. The same rule covers every Stacks method, transfers, contract calls, deploys and sign-only requests, and a custom network whose parts don’t agree with each other is treated the same way. Cancel stays.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Sign"
              blockedReason="This transaction is for Mainnet, and this site is on Testnet."
            />
          }
        >
          <ApprovalHeader requester={localDapp} account={account1Stx} network={testnet} />
          <ApprovalIntent
            title="This transaction is for another network"
            kind={`STX transfer · built by ${displayOrigin(localDapp.origin)}`}
          />
          <ApprovalCaution
            tone="blocking"
            title="Leather won’t sign across networks"
            source="Leather’s network check"
          >
            This site is connected on Testnet, but the transaction is built for Mainnet.
          </ApprovalCaution>
          <ApprovalSection label="Network">
            <ApprovalRow label="This site is on" value="Testnet" />
            <ApprovalRow label="The transaction is for" value="Mainnet" />
          </ApprovalSection>
          <ApprovalSection label="What you can do" divided>
            <styled.p textStyle="body.02" py="space.02">
              Ask the site to build the transaction for Testnet, or connect it on Mainnet and try
              again.
            </styled.p>
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'connect-network-optin',
    family: 'rules',
    label: 'Connect when the site asks for Testnet and Leather is on Mainnet',
    method: 'getAddresses · stx_getAddresses · network: "testnet"',
    refs: ['#2671', '#2752'],
    note: 'The site connects on the network it asked for, named in the header, and gets Testnet addresses; switching Leather itself is a separate choice, off by default. Today the request silently sets the popup to Testnet and nothing on screen says so, and a Testnet vault stays hidden in Leather with no explanation. Keeping this site on Testnet while Leather stays on Mainnet needs Leather to read the network it already stores with each connection, which it does not do yet.',
    render() {
      return (
        <ConnectAccountScenario
          requester={leatherAppFirstVisit}
          network={testnet}
          kind="It is asking for your Testnet addresses"
        >
          <ApprovalSection divided>
            <ApprovalSwitchRow {...testnetSwitchProps} />
          </ApprovalSection>
          <ApprovalSection label="This site will be able to" divided>
            <ApprovalPermission>
              See your Testnet Bitcoin (Native SegWit, Taproot) and Stacks addresses and balances
            </ApprovalPermission>
            <ApprovalPermission>
              Ask you to approve transactions and sign messages
            </ApprovalPermission>
            <ApprovalPermission kind="cannot">
              It can’t move funds or sign anything without asking you first
            </ApprovalPermission>
          </ApprovalSection>
        </ConnectAccountScenario>
      );
    },
  },
  {
    id: 'vault-method-refused',
    family: 'rules',
    label: 'A vault connection asks for something a vault cannot do',
    method: 'stx_signMessage · vault connected',
    refs: ['#2587'],
    note: 'A vault has no single key, so a message signature would come from Account 1’s personal key. Leather refuses and says how to get a personal signature, instead of quietly signing with that key as it does today. Leather’s own proposal commitments are the exception because Leather decodes what they commit to, and the error code the site gets back is still open.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter primaryLabel="Sign" blockedReason="A vault can’t sign this message." />
          }
        >
          <ApprovalHeader requester={zest} account={vaultAccount} network={mainnet} />
          <ApprovalIntent
            title="Team Treasury can’t sign this message"
            kind="Stacks message · plain text"
          />
          <ApprovalCaution
            tone="blocking"
            title="Your personal key would sign instead"
            source="this site’s connection to Team Treasury"
          >
            It would use Account 1’s own key, not Team Treasury. The site never saw that address, so
            Leather stops.
          </ApprovalCaution>
          <ApprovalSection label="The site asked you to sign">
            <ApprovalPanel>{signInMessage}</ApprovalPanel>
          </ApprovalSection>
          <ApprovalSection label="What you can do" divided>
            <styled.p textStyle="body.02" py="space.02">
              To sign as yourself, connect this site with Account 1 instead of Team Treasury.
            </styled.p>
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
];
