import { decided, viewed } from '../approval-flows.events';
import { ApprovalCallout, ApprovalPermission } from '../pattern/approval-notices';
import { ApprovalRow } from '../pattern/approval-rows';
import { ApprovalSection } from '../pattern/approval-shell';
import { ConnectAccountScenario } from './connect-account-scenario';
import { bitflow, newSite, walletConnectSite } from './fixtures';
import type { Scenario } from './scenario';

function ConnectPermissions() {
  return (
    <ApprovalSection label="This site will be able to" divided>
      <ApprovalPermission>See your Bitcoin and Stacks addresses and balances</ApprovalPermission>
      <ApprovalPermission>Request transaction and message approvals</ApprovalPermission>
    </ApprovalSection>
  );
}

export const connectScenarios: Scenario[] = [
  {
    id: 'connect-first',
    family: 'connect',
    label: 'Connect, first time',
    method: 'getAddresses · stx_getAddresses',
    captureId: '08-get-addresses',
    refs: ['#2671', '#2708', '#2806', '#2594'],
    events: [viewed('getAddresses', 'connect', 'none'), decided('approve', '3_to_10s')],
    note: 'One white surface instead of today’s grey bands, with the network named and the button naming the account being connected. Today picking another account here switches the whole wallet; here it only sets this site’s connection, which needs the grant decoupled from the active account. What the site cannot do is a new line, stated as reassurance.',
    render() {
      return (
        <ConnectAccountScenario requester={newSite} kind="It is asking for your addresses">
          <ConnectPermissions />
        </ConnectAccountScenario>
      );
    },
  },
  {
    id: 'connect-reconnect',
    family: 'connect',
    label: 'Reconnect on a site that already has a grant',
    method: 'getAddresses · the site asks to connect again',
    refs: ['#2708', '#2752', '#2807'],
    note: 'With the recommended silent answer to repeat requests, this screen appears only when a connected site asks to connect anew: it preselects the connected account, labelled Connected, and one quiet line says when Leather itself is set to another account. Today every getAddresses opens Connect on the wallet’s active account and re-points the site on confirm. Preselecting the grant reverses an earlier change that made Connect ignore it.',
    render() {
      return (
        <ConnectAccountScenario
          requester={bitflow}
          title="Continue with this site"
          kind="Already connected. It is asking to connect again"
          hasExistingGrant
          notice={
            <ApprovalCallout title="This site is connected to Account 1" icon={null}>
              Leather is currently using Account 3.
            </ApprovalCallout>
          }
        >
          <ConnectPermissions />
        </ConnectAccountScenario>
      );
    },
  },
  {
    id: 'connect-walletconnect',
    family: 'connect',
    label: 'Connect from a mobile browser, through WalletConnect',
    method: 'WalletConnect session proposal · stacks, bip122',
    refs: ['#2754', '#2595', '#2594', '#2442'],
    events: [viewed('getAddresses', 'connect', 'note'), decided('approve', '10_to_30s')],
    note: 'Proposed for Leather mobile: a site open in a normal mobile browser, or on a computer, pairs through WalletConnect and the approval opens in the app. Today Leather has no WalletConnect support, so on a mobile browser the site can only say to install the extension. The request arrives over a relay, not from a page Leather can see. In Handshake, the info control beside the origin reveals Through WalletConnect without a third identity line. The body explains that the site name is checked by WalletConnect’s domain verification rather than read from a tab. The session keeps working after this screen closes, so the screen says which chains it covers and when it ends. The nearer fix, a link that opens the site in Leather’s own browser, needs no new screen: Connect runs there as it does in the extension.',
    render() {
      return (
        <ConnectAccountScenario
          requester={walletConnectSite}
          kind="It is open in another browser and asking for your addresses"
          notice={
            <ApprovalCallout title="Connected through WalletConnect" icon={null}>
              WalletConnect verifies the domain. Leather can’t see the requesting page.
            </ApprovalCallout>
          }
        >
          <ApprovalSection label="Session" divided>
            <ApprovalRow label="Chains" value="Bitcoin and Stacks" />
            <ApprovalRow
              label="Ends"
              value="In 7 days"
              caption="Or when you end it in Connected sites"
            />
          </ApprovalSection>
          <ConnectPermissions />
        </ConnectAccountScenario>
      );
    },
  },
];
