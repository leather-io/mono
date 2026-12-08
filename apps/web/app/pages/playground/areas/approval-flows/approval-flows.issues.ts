export type ApprovalIssueStatus = 'addressed' | 'partial' | 'decision' | 'not-yet' | 'out-of-scope';

type ApprovalIssueLink = 'initiative' | 'sub-issue' | 'unlinked';

interface ApprovalIssueAsk {
  ask: string;
  status: ApprovalIssueStatus;
}

interface ApprovalIssueEntry {
  number: number;
  title: string;
  short: string;
  link: ApprovalIssueLink;
  status: ApprovalIssueStatus;
  how: string;
  gap?: string;
  tracking?: string;
  asks?: ApprovalIssueAsk[];
  screens: string[];
  decisions?: string[];
}

export interface ApprovalIssue extends ApprovalIssueEntry {
  url: string;
}

const githubIssuesUrl = 'https://github.com/leather-io/mono/issues/';

export function githubIssueUrl(number: number) {
  return `${githubIssuesUrl}${number}`;
}

const securityFindingsUrl = 'https://github.com/leather-io/leather-security/issues/';

export function securityFindingUrl(number: number) {
  return `${securityFindingsUrl}${number}`;
}

export const issueStatusOrder: ApprovalIssueStatus[] = [
  'addressed',
  'partial',
  'decision',
  'not-yet',
  'out-of-scope',
];

export const issueStatusLabels: Record<ApprovalIssueStatus, string> = {
  addressed: 'Addressed',
  partial: 'Partial',
  decision: 'Decision',
  'not-yet': 'Not yet',
  'out-of-scope': 'Out of scope',
};

export const issueStatusDescriptions: Record<ApprovalIssueStatus, string> = {
  addressed: 'A screen shows the proposed behaviour for every approval-screen ask.',
  partial: 'Some asks have a screen; the rest are listed under Not shown.',
  decision: 'The ask is an open choice. The screens show what one answer looks like.',
  'not-yet': 'No screen or decision covers it yet.',
  'out-of-scope': 'No change to an approval screen. The linked screen is the nearest one.',
};

function toIssue(entry: ApprovalIssueEntry): ApprovalIssue {
  return { ...entry, url: githubIssueUrl(entry.number) };
}

export const initiativeIssue: ApprovalIssue = toIssue({
  number: 2741,
  title: 'Approval Flows Overhaul',
  short: 'Approval Flows Overhaul',
  link: 'initiative',
  status: 'partial',
  how: 'Every screen here is built from one pattern, and every number on it is the one that gets signed.',
  gap: 'The Ledger wording needs a check on a physical device, and the list of known contracts is still an open decision.',
  tracking: 'Open. 12 of 14 sub-issues are open; #2738 shipped and #2399 was closed without a fix.',
  asks: [
    { ask: 'Unify approval screens into one pattern', status: 'addressed' },
    { ask: 'Fix dishonest states', status: 'addressed' },
    { ask: 'De-alarm previews', status: 'addressed' },
    { ask: 'Pre-empt the Ledger blind-signing wall', status: 'partial' },
  ],
  screens: [
    'contract-call-known',
    'state-insufficient',
    'contract-call-originator',
    'sign-transaction-app-fee',
    'ledger-preflight',
  ],
});

const issueEntries: ApprovalIssueEntry[] = [
  {
    number: 2587,
    title: 'Extension: Unify approval screens into one pattern + design polish',
    short: 'Unify approval screens into one pattern',
    link: 'sub-issue',
    status: 'addressed',
    how: 'Every screen uses one shell: a shared header that always names the site and the network, a title Leather writes, what moves, then the fee and the buttons. Amounts are exact, and the fee shown is the one in the transaction that gets signed.',
    gap: 'Moving the extension’s three construction paths onto the pattern is engineering work; the playground shows the target.',
    tracking: 'Open. No implementation PR is linked yet.',
    asks: [
      { ask: 'One way to build an approval screen', status: 'addressed' },
      { ask: 'Shared header across all approval screens', status: 'addressed' },
      { ask: 'Always show the requesting domain', status: 'addressed' },
      { ask: 'Always show the network', status: 'addressed' },
      { ask: 'The fee displayed is the fee that gets signed', status: 'addressed' },
      { ask: 'Exact amounts, never rounded', status: 'addressed' },
    ],
    screens: [
      'transfer-stx-large',
      'contract-call-known',
      'sign-transaction-app-fee',
      'send-transfer-paying-from',
      'contract-call-multisig-propose',
      'sign-psbt-marketplace',
    ],
    decisions: ['network-label', 'verbs', 'account-placement', 'scope'],
  },
  {
    number: 2752,
    title: 'Active account and network handling',
    short: 'Active account and network handling',
    link: 'sub-issue',
    status: 'addressed',
    how: 'The screens write the rule down: a site signs with the account and network it connected with, switching in Leather never moves a site on its own, and an unknown network stops the request. A message signed for a site on another network offers the same opt-in as Connect.',
    gap: 'The handshake itself, stx_getNetworks and the change events, is engineering work in #2807. The rule holds only once the linked decisions are accepted.',
    tracking: 'Open roadmap item with no PR. Its engineering half is #2807.',
    screens: [
      'connect-reconnect',
      'sign-mismatch',
      'network-unknown',
      'connect-network-optin',
      'message-network-optin',
      'sip030-account-change',
      'sip030-network-change',
    ],
    decisions: [
      'switching',
      'repeat-connect',
      'account-events',
      'network-switch-request',
      'address-mismatch',
    ],
  },
  {
    number: 2753,
    title: 'Sign in with Stacks',
    short: 'Sign in with Stacks',
    link: 'sub-issue',
    status: 'partial',
    how: 'The sign-in screen reads a sign-in message as rows, checks its domain and network against the site asking, and shows a human date. Whether sign-in joins the Connect screen is an open decision.',
    gap: 'The Sign in with Stacks message format isn’t settled, so the screen uses today’s sign-in text. The combined Connect and sign-in screen waits for the format.',
    tracking: 'Open roadmap item with no PR.',
    screens: ['message-sign-in'],
    decisions: ['sign-in-with-stacks'],
  },
  {
    number: 2754,
    title: 'Mobile connection path',
    short: 'Mobile connection path',
    link: 'sub-issue',
    status: 'partial',
    how: 'A site open in a normal mobile browser connects through WalletConnect, and Leather mobile shows the Connect screen with the session’s transport, its end date and how to end it.',
    gap: 'The Install prompt is drawn by the connect library on the site, not by Leather (#2594).',
    tracking: 'Open roadmap item with no PR. Its sub-issues are #2594, #2595 and #2442.',
    asks: [
      { ask: 'Mobile assumes the Leather app, store only as fallback', status: 'out-of-scope' },
      { ask: 'WalletConnect on extension and mobile', status: 'addressed' },
    ],
    screens: ['connect-walletconnect'],
  },
  {
    number: 2671,
    title: 'Design: connect approval quality basics',
    short: 'Connect approval quality basics',
    link: 'sub-issue',
    status: 'partial',
    how: 'Connect is one white surface that names the network and the account being connected. A site asking for another network is answered on it without moving Leather, with switching Leather as an opt-in on Connect and on message signing. Leather’s own sites show the Leather mark.',
    gap: 'Where sharper icons for other apps come from is an engineering call.',
    tracking: 'Open. No PR is linked.',
    asks: [
      { ask: 'One clean surface, no grey bands', status: 'addressed' },
      { ask: 'Always show the network', status: 'addressed' },
      { ask: 'Always show the account being connected', status: 'addressed' },
      { ask: 'A proper Leather logo on Leather’s own surfaces', status: 'addressed' },
      { ask: 'A better source for other apps’ icons', status: 'out-of-scope' },
      { ask: 'Network switch opt-in on connect', status: 'addressed' },
      { ask: 'Network switch opt-in on message signing', status: 'addressed' },
    ],
    screens: ['connect-first', 'connect-network-optin', 'message-network-optin', 'message-sign-in'],
  },
  {
    number: 2700,
    title: 'Extension: contract-call previews are faithful but alarming',
    short: 'Contract-call previews are faithful but alarming',
    link: 'sub-issue',
    status: 'addressed',
    how: 'Leather writes the headline from the decoded call, and post conditions read as limits enforced on-chain. A reward paid in another asset says so, and says that what the app does with it afterwards isn’t part of the transaction. Known contracts get a plain name from a Leather-owned list, with the function name as the fallback.',
    tracking: 'Open. No PR is linked.',
    asks: [
      { ask: 'Frame post conditions as protection', status: 'addressed' },
      { ask: 'Lead with a plain-language summary', status: 'addressed' },
      { ask: 'Explain a payout asset that differs from what was chosen', status: 'addressed' },
      { ask: 'A curated list of known contracts', status: 'decision' },
    ],
    screens: [
      'contract-call-known',
      'contract-call-unknown',
      'contract-call-originator',
      'source-contract-confirmed',
      'contract-call-details-tray',
    ],
    decisions: ['registry', 'post-condition-modes'],
  },
  {
    number: 2699,
    title: 'Extension: pre-empt the Ledger blind-signing wall on Stacks contract calls',
    short: 'Pre-empt the Ledger blind-signing wall',
    link: 'sub-issue',
    status: 'partial',
    how: 'Before a contract call goes to the Ledger, one calm sentence says the device may ask for blind signing and warn about losing assets, why it does that, and that Leather has decoded the call. The device step and rejection stay inside the approval, with the decoded request available throughout.',
    gap: 'The sentence is static because Leather can’t predict the prompt. Its wording needs a check on a physical device, and it never tells you to change a device setting.',
    tracking:
      'Open and marked low priority. The cause sits in the Ledger Stacks app (Zondax/ledger-stacks#239); the note goes away when that fix ships.',
    asks: [
      { ask: 'A pre-signing notice that the device warning is expected', status: 'addressed' },
      { ask: 'Reassure with what Leather decoded', status: 'addressed' },
      { ask: 'A static note if the prompt can’t be predicted', status: 'addressed' },
      { ask: 'Remove the notice once the fix ships', status: 'out-of-scope' },
    ],
    screens: [
      'ledger-preflight',
      'ledger-flow-contract',
      'ledger-btc-preflight',
      'ledger-device',
      'ledger-rejected-payload',
      'vault-ledger-hash',
    ],
    decisions: ['ledger-preflight'],
  },
  {
    number: 2738,
    title: 'Design: show which addresses a Bitcoin transaction spends from',
    short: 'Show which addresses a Bitcoin send spends from',
    link: 'sub-issue',
    status: 'addressed',
    how: 'Paying from lists each address the send spends from, by type and amount, and the Taproot row carries its own warning before Approve. Edit sources lets you pay from Native SegWit only.',
    gap: 'Mobile uses the same shell and isn’t drawn separately. Per-coin collectible detection is a follow-up.',
    tracking:
      'Closed. The rows shipped in #2820 and #2836. Edit sources and paying from Native SegWit by default go further than what shipped.',
    asks: [
      { ask: 'One row per address spent from', status: 'addressed' },
      { ask: 'Label each row Taproot or Native SegWit', status: 'addressed' },
      { ask: 'The amount spent from each address', status: 'addressed' },
      { ask: 'The warning on the Taproot row itself', status: 'addressed' },
      { ask: 'Correct the account card balance', status: 'addressed' },
      { ask: 'Track acceptance as well as display', status: 'addressed' },
      { ask: 'Whether signPsbt adopts the pattern', status: 'decision' },
    ],
    screens: [
      'send-transfer-taproot',
      'send-transfer-segwit-only',
      'send-transfer-edit-sources',
      'send-transfer-paying-from',
      'sign-psbt-marketplace',
      'ledger-btc-preflight',
    ],
    decisions: ['spend-source'],
  },
  {
    number: 2399,
    title:
      'stx_signTransaction (broadcast:false) offers no fee adjustment when the embedded fee is too low',
    short: 'No fee adjustment on sign-only requests',
    link: 'sub-issue',
    status: 'addressed',
    how: 'A sign-only request keeps the app’s fee, says the app set it, and always lets you edit it. A fee below what the network asks gets a caution, a fee far above it gets a quiet note, and both offer Leather’s estimate in one tap.',
    gap: 'Why Leather sometimes falls back to a flat 0.5 STX is an estimator fix for engineering.',
    tracking: 'Closed on 15 Sep 2026 with no linked PR, so nothing shipped for it.',
    asks: [
      { ask: 'Edit the fee on a sign-only request', status: 'addressed' },
      { ask: 'Warn when the fee looks too low', status: 'addressed' },
      { ask: 'Let an obviously high fee be reduced', status: 'addressed' },
      { ask: 'Say whether the app or Leather set the fee', status: 'addressed' },
      { ask: 'Say when the fee is a default, not an estimate', status: 'addressed' },
    ],
    screens: [
      'sign-transaction-app-fee',
      'sign-transaction-app-fee-low',
      'sign-transaction-app-fee-high',
      'sign-transaction-app-fee-editor',
      'state-fee-default-stx',
    ],
    decisions: ['app-fee'],
  },
  {
    number: 2326,
    title: 'Better post conditions security message',
    short: 'Better post conditions security message',
    link: 'sub-issue',
    status: 'addressed',
    how: 'Each mode opens its line with a plain name, Strict, Your account only or Unrestricted, and the sentence changes with what is listed. Strict and Your account only are quiet lines; Unrestricted is a caution. The protocol name stays in Details.',
    tracking:
      'PR #2996 is open. It ships the same sentences under the titles Standard checks, Originator mode and Allow mode; the plain names here are the step after it.',
    asks: [
      { ask: 'Originator copy that branches on listed post conditions', status: 'addressed' },
      { ask: 'The same treatment for deny and allow', status: 'addressed' },
      { ask: 'Whether deny gets a callout', status: 'decision' },
    ],
    screens: [
      'contract-call-known',
      'contract-call-originator',
      'contract-call-account-only-listed',
      'contract-call-allow',
      'contract-call-allow-unlisted',
      'stake-unstake',
      'deploy-contract',
    ],
    decisions: ['post-condition-modes'],
  },
  {
    number: 2624,
    title: 'stx_transferSip10Ft popup prices token base units as STX in total spend',
    short: 'SIP-10 transfer prices token units as STX',
    link: 'sub-issue',
    status: 'addressed',
    how: 'The token is priced as itself and the STX fee sits on its own line in the total, never converted into each other. A token with no price shows No price instead of a made-up total. The balance check compares like with like: tokens against the token balance, the fee against STX.',
    tracking: 'PR #2995 is open and fixes the extension’s total.',
    asks: [
      { ask: 'Price the token as itself, with the fee on its own line', status: 'addressed' },
      { ask: 'Leave the price out when the token has none', status: 'addressed' },
      { ask: 'Check the balance in the token’s own units', status: 'addressed' },
    ],
    screens: [
      'transfer-sip10',
      'transfer-sip10-no-price',
      'state-insufficient-token',
      'state-insufficient-fee-stx',
      'state-price-unavailable',
    ],
    decisions: ['fiat-display'],
  },
  {
    number: 2659,
    title: 'Approval UI: originator post-condition mode is indistinguishable from deny',
    short: 'Originator mode reads like deny',
    link: 'sub-issue',
    status: 'addressed',
    how: 'Originator mode gets its own name on the screen, Your account only, and says the contract can still move its own assets. A dry run warns when a strict call with nothing listed would be cancelled on-chain and still cost the fee.',
    gap: 'The dry-run warning depends on simulation, which is still a concept.',
    tracking: 'Open with no PR of its own. #2996 tells the modes apart by title in the meantime.',
    asks: [
      { ask: 'A distinct name for each mode on the screen', status: 'addressed' },
      { ask: 'Say that contracts can still move their own assets', status: 'addressed' },
      { ask: 'Warn before a strict call that would abort', status: 'decision' },
    ],
    screens: [
      'contract-call-originator',
      'contract-call-account-only-listed',
      'contract-call-strict-unlisted-likely-fail',
      'stake-unstake',
      'contract-call-likely-fail',
    ],
    decisions: ['post-condition-modes', 'simulation'],
  },
  {
    number: 2708,
    title:
      'Connect popup ignores the origin’s existing account grant, and Stacks methods ignore the `address` param',
    short: 'Connect ignores the existing grant and address param',
    link: 'sub-issue',
    status: 'partial',
    how: 'Reconnect preselects the account the site is connected with, and signing always uses that account with a quiet line when Leather is set to another. A request naming another account is rejected with the standard mismatch error.',
    gap: 'The rejection goes back to the site and has no screen. Checking how the address param routes today, and the docs, are engineering work.',
    tracking: 'Open. No PR is linked.',
    asks: [
      { ask: 'Connect preselects the site’s existing grant', status: 'addressed' },
      { ask: 'Verify whether address routes the Stacks methods', status: 'out-of-scope' },
      { ask: 'Honour address or return -32001', status: 'decision' },
      { ask: 'Document address on the Stacks method pages', status: 'out-of-scope' },
    ],
    screens: ['connect-reconnect', 'sign-mismatch', 'connect-first', 'sip030-account-change'],
    decisions: ['repeat-connect', 'address-mismatch', 'switching'],
  },
  {
    number: 2737,
    title: 'fix unexpected "embedded app" warning (likely cause chrome prerendering)',
    short: 'Unexpected embedded app warning',
    link: 'sub-issue',
    status: 'partial',
    how: 'The embedded caution shows only when a frame check confirms another site, naming both. When Leather can’t tell, the proposal keeps the normal header instead of warning.',
    gap: 'The false warning itself is a detection fix for engineering.',
    tracking: 'Open. No PR is linked.',
    screens: ['state-embedded'],
    decisions: ['embedded-unknown'],
  },
  {
    number: 2807,
    title: 'SIP-030: stx_getNetworks, stx_accountChange, stx_networkChange',
    short: 'stx_getNetworks and the change events',
    link: 'unlinked',
    status: 'addressed',
    how: 'A switch in Leather opens a sheet that says which connected sites move and are told; each is off by default. A site asking to change network moves only its own connection.',
    gap: 'The stx_getNetworks handler, the listen method and the schema types are engineering work.',
    tracking: 'Open. No PR is linked.',
    asks: [
      { ask: 'Handler for stx_getNetworks', status: 'out-of-scope' },
      { ask: 'Emit stx_accountChange and stx_networkChange', status: 'addressed' },
      { ask: 'Fix the stx_getNetworks schema types', status: 'out-of-scope' },
    ],
    screens: ['sip030-account-change', 'sip030-network-change', 'connect-reconnect'],
    decisions: ['account-events', 'network-switch-request'],
  },
  {
    number: 2808,
    title: 'SIP-030: stx_getAccounts and stx_updateProfile, implement or drop?',
    short: 'stx_getAccounts and stx_updateProfile',
    link: 'unlinked',
    status: 'decision',
    how: 'Both screens show what implementing would take: a storage key named on its own connect screen, and profile changes listed against what is there now. Keeping or dropping them is the open choice.',
    tracking: 'Open. No PR is linked.',
    screens: ['sip030-get-accounts', 'sip030-update-profile'],
    decisions: ['gaia-methods', 'app-storage-key'],
  },
  {
    number: 2595,
    title: 'Add walletconnect integration to extension and mobile',
    short: 'WalletConnect in extension and mobile',
    link: 'sub-issue',
    status: 'partial',
    how: 'The WalletConnect connect screen says the request comes through a relay, which chains it covers, and when the session ends.',
    gap: 'Pairing, the list of sessions and ending a session aren’t drawn.',
    tracking: 'Open, under #2754. No PR is linked.',
    screens: ['connect-walletconnect'],
  },
  {
    number: 2806,
    title: 'SIP-030 stx_getAddresses returns different shapes on extension and mobile',
    short: 'stx_getAddresses shapes differ',
    link: 'unlinked',
    status: 'out-of-scope',
    how: 'The response shape a site gets back. Nothing changes on the Connect screen that answers it.',
    tracking: 'PR #2916 is open and fixes the mobile response.',
    screens: ['connect-first'],
  },
  {
    number: 2594,
    title: 'Improve support for connecting Leather from normal browser on mobile',
    short: 'Connect from a normal mobile browser',
    link: 'sub-issue',
    status: 'out-of-scope',
    how: 'The Open in Leather prompt is drawn by the connect library on the site, and the link opens the site in Leather’s own browser, where the normal Connect screen runs unchanged.',
    tracking: 'Open, under #2754. No PR is linked.',
    screens: ['connect-first', 'connect-walletconnect'],
  },
  {
    number: 2442,
    title: 'Reown interoperability',
    short: 'Reown interoperability',
    link: 'sub-issue',
    status: 'out-of-scope',
    how: 'No approval-screen ask yet. If Reown sessions land, they use the WalletConnect connect screen.',
    tracking: 'Open, under #2754. No PR is linked.',
    screens: ['connect-walletconnect'],
  },
  {
    number: 3098,
    title: 'Extension: a dApp sendTransfer the account cannot fund shows "Leather has crashed"',
    short: 'Unfundable Bitcoin send crashes the popup',
    link: 'unlinked',
    status: 'addressed',
    how: 'A Bitcoin send the account can’t pay for opens the normal screen with what was asked, the balance against the amount plus fee, and Send disabled. Closing it tells the site the funds were insufficient, not that you refused.',
    gap: 'Wording for funds still waiting to confirm is tracked in #2945.',
    tracking: 'PR #3099 is open and shows the insufficient-funds state in the extension.',
    screens: ['send-transfer-insufficient', 'state-insufficient'],
  },
  {
    number: 3019,
    title:
      'Mobile: an unfundable or non-integer dApp sendTransfer crashes the approver instead of answering with an error',
    short: 'Unfundable Bitcoin send crashes on mobile',
    link: 'unlinked',
    status: 'partial',
    how: 'Mobile uses the same disabled-Send screen as the extension. An amount that isn’t a whole number of sats is refused before any screen opens.',
    gap: 'Mobile isn’t drawn separately; it uses the same shell.',
    tracking: 'Open. No PR is linked.',
    screens: ['send-transfer-insufficient'],
  },
  {
    number: 3055,
    title: 'Extension: pay the fee of a dApp contract call in sBTC when the account has no STX',
    short: 'Pay a contract-call fee in sBTC',
    link: 'unlinked',
    status: 'addressed',
    how: 'When the account has no STX, the fee row offers sBTC, the quote and its expiry are shown, and the software and Ledger flows cover both signatures.',
    tracking: 'PR #3057 is open. The issue sits under #3087, Pay fees in sBTC.',
    screens: ['sbtc-fee-software', 'sbtc-fee-ledger', 'state-insufficient-fee-stx'],
  },
  {
    number: 3000,
    title: 'Extension: co-signers cannot see or sign a vault account’s open proposals',
    short: 'Co-signers can’t see vault proposals',
    link: 'unlinked',
    status: 'partial',
    how: 'The approval side is drawn: a queued proposal, one ready to broadcast, a nonce clash and a stale proposal.',
    gap: 'The list of open proposals on the vault account is a wallet screen, not an approval, and isn’t drawn here.',
    tracking: 'Open. No PR is linked, and three of its decisions are still open.',
    screens: ['vault-proposal-queued', 'vault-ready-to-broadcast', 'vault-proposal-stale'],
  },
  {
    number: 3039,
    title: 'Mobile: an STX transaction without a memo shows a blank Memo row on the approver',
    short: 'Blank Memo row on mobile',
    link: 'unlinked',
    status: 'addressed',
    how: 'A transfer with no memo keeps the Memo row and reads No memo in the quiet ink, so it can’t be mistaken for a memo that failed to load.',
    tracking: 'Open. No PR is linked.',
    screens: ['transfer-stx-no-memo'],
  },
];

export const approvalIssues: ApprovalIssue[] = issueEntries.map(toIssue);
