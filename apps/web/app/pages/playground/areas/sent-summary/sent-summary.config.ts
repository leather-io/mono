import type {
  ConceptLine,
  ExplorationConfig,
  FlowTransition,
  Reference,
  TodayStep,
} from '../../shared/exploration/exploration-config';
import type { PrototypeFlow, VariantModes } from '../../shared/exploration/exploration-modes';
import type { FrameId, ThemeId } from '../../shared/exploration/frame';
import { type ScreenId, screenIds } from './shared/fixtures';
import { aScreens } from './variants/a/a-screens';
import { bScreens } from './variants/b/b-screens';
import { cScreens } from './variants/c/c-screens';
import { dScreens } from './variants/d/d-screens';
import { eScreens } from './variants/e/e-screens';
import { fScreens } from './variants/f/f-screens';
import { todayScreens } from './variants/today/today-screens';

type VariantId = 'today' | 'a' | 'b' | 'c' | 'd' | 'e' | 'f';

// No hosted captures of today exist for these screens. explore.md keeps captures
// out of the repository, so every today step reads "Not captured" until they are
// hosted (PR attachments work) and their URLs are returned here.
const hostedCaptures: Partial<Record<string, Partial<Record<ThemeId, string>>>> = {};

function captureUrl(name: string, _frame: FrameId, theme: ThemeId) {
  return hostedCaptures[name]?.[theme] ?? name;
}

function step(name: string, label: string, jobs: string[], extra: Partial<TodayStep> = {}) {
  return { name, label, jobs, popupOnly: true, missing: !hostedCaptures[name], ...extra };
}

const sendOrder: ScreenId[] = [
  'review',
  'review-btc',
  'review-vault',
  'ledger',
  'ledger-rejected',
  'btc',
  'stx',
  'sip10',
  'sbtc-sponsored',
  'confirmed',
  'failed',
  'activity',
  'error-btc',
  'error-stx',
  'status-unknown',
  'proposal',
  'proposal-queued',
  'proposal-btc',
  'proposal-error',
  'swap',
  'stx-stuck',
  'confirmed-after-send',
];

const summaryScreens: ScreenId[] = [
  'btc',
  'stx',
  'sip10',
  'sbtc-sponsored',
  'confirmed',
  'failed',
  'proposal',
  'proposal-queued',
  'proposal-btc',
];

function toHome(trigger: string, text: string): FlowTransition<ScreenId>[] {
  return summaryScreens.map(from => ({ from, to: 'activity', trigger, target: { text } }));
}

const ledgerTransitions: FlowTransition<ScreenId>[] = [
  {
    from: 'review',
    to: 'stx',
    trigger: 'Confirm and send transaction',
    target: { text: 'Confirm and send transaction' },
  },
  {
    from: 'review-btc',
    to: 'btc',
    trigger: 'Confirm and send transaction',
    target: { text: 'Confirm and send transaction' },
  },
  {
    from: 'review-vault',
    to: 'proposal',
    trigger: 'Propose transaction',
    target: { text: 'Propose transaction' },
  },
  { from: 'ledger', to: 'stx', trigger: 'Approve on the device' },
  { from: 'ledger', to: 'ledger-rejected', trigger: 'Reject on the device' },
];

const todayTransitions: FlowTransition<ScreenId>[] = [
  ...ledgerTransitions,
  ...toHome('Close (Home)', 'Close'),
  ...toHome('Done (Home)', 'Done'),
  { from: 'status-unknown', to: 'activity', trigger: 'Close (Home)', target: { text: 'Close' } },
];

const conceptErrorTransitions: FlowTransition<ScreenId>[] = [
  {
    from: 'error-btc',
    to: 'review',
    trigger: 'Back to review',
    target: { text: 'Back to review' },
  },
  {
    from: 'error-stx',
    to: 'review',
    trigger: 'Back to review',
    target: { text: 'Back to review' },
  },
  {
    from: 'proposal-error',
    to: 'review',
    trigger: 'Back to review',
    target: { text: 'Back to review' },
  },
  { from: 'error-btc', to: 'activity', trigger: 'Close (Home)', target: { text: 'Close' } },
  { from: 'error-stx', to: 'activity', trigger: 'Close (Home)', target: { text: 'Close' } },
  { from: 'proposal-error', to: 'activity', trigger: 'Close (Home)', target: { text: 'Close' } },
  {
    from: 'status-unknown',
    to: 'activity',
    trigger: 'View activity',
    target: { text: 'View activity' },
  },
];

const detailsOrder: ScreenId[] = [
  'review',
  'review-btc',
  'review-vault',
  'ledger',
  'ledger-rejected',
  'stx',
  'activity',
  'confirmed',
  'failed',
  'btc',
  'sip10',
  'sbtc-sponsored',
  'swap',
  'error-btc',
  'error-stx',
  'status-unknown',
  'proposal',
  'proposal-queued',
  'proposal-btc',
  'proposal-error',
  'stx-stuck',
  'confirmed-after-send',
];

// Variants a, b and c keep the rejected Ledger step as shipped; d and e move its
// Close into the sheet footer.
const ledgerRejectedKept = { step: 'ledger-rejected', why: 'unchanged' };
// Variants a, b and c keep the three shipped Reviews; d and e redraw them to
// lead into the details screen.
const reviewsKept = [
  { step: 'review', why: 'unchanged' },
  { step: 'review-btc', why: 'unchanged' },
  { step: 'review-vault', why: 'unchanged' },
];

// Variants d and e: each Review sits directly before the screen it leads to, so
// the contact sheet shows every pair side by side.
const continuumOrder: ScreenId[] = [
  'review',
  'stx',
  'stx-stuck',
  'confirmed-after-send',
  'confirmed',
  'failed',
  'review-btc',
  'btc',
  'btc-confirmed-after-send',
  'btc-confirmed',
  'sip10',
  'sbtc-sponsored',
  'swap',
  'review-vault',
  'proposal',
  'proposal-queued',
  'proposal-btc',
  'activity',
  'ledger',
  'ledger-rejected',
  'error-btc',
  'error-stx',
  'status-unknown',
  'proposal-error',
];

// Variants d and e: the Review screens handle their own Confirm. They play the
// change to details in place and then move on, so these transitions carry no
// click target for the canvas to intercept.
const detailsTransitions: FlowTransition<ScreenId>[] = [
  ...ledgerTransitions.map(item =>
    item.from.startsWith('review') ? { from: item.from, to: item.to, trigger: item.trigger } : item
  ),
  ...toHome('Back (Activity)', 'Back'),
  { from: 'swap', to: 'activity', trigger: 'Back (Activity)', target: { text: 'Back' } },
  { from: 'stx-stuck', to: 'activity', trigger: 'Back (Activity)', target: { text: 'Back' } },
  {
    from: 'confirmed-after-send',
    to: 'activity',
    trigger: 'Done (Home)',
    target: { text: 'Done' },
  },
  {
    from: 'confirmed-after-send',
    to: 'activity',
    trigger: 'Back (Activity)',
    target: { text: 'Back' },
  },
  {
    from: 'btc-confirmed-after-send',
    to: 'activity',
    trigger: 'Done (Home)',
    target: { text: 'Done' },
  },
  {
    from: 'btc-confirmed-after-send',
    to: 'activity',
    trigger: 'Back (Activity)',
    target: { text: 'Back' },
  },
  { from: 'btc-confirmed', to: 'activity', trigger: 'Back (Activity)', target: { text: 'Back' } },
  { from: 'review-vault-btc', to: 'proposal-btc', trigger: 'Propose transaction' },
  ...conceptErrorTransitions,
];

// Variant f (round 9): a screen reached by sending has a close X in the header
// and, unless it is a proposal, Done in the footer; both go Home. A screen
// opened later from Activity keeps Back.
const justSentScreens: ScreenId[] = [
  'stx',
  'btc',
  'sip10',
  'sbtc-sponsored',
  'confirmed-after-send',
  'btc-confirmed-after-send',
];
const proposalScreens: ScreenId[] = ['proposal', 'proposal-queued', 'proposal-btc'];
const openedLaterScreens: ScreenId[] = [
  'confirmed',
  'btc-confirmed',
  'failed',
  'stx-stuck',
  'swap',
];
const errorScreens: ScreenId[] = ['error-btc', 'error-stx', 'proposal-error', 'status-unknown'];

function exits(
  screens: ScreenId[],
  trigger: string,
  text: string,
  to: ScreenId = 'activity'
): FlowTransition<ScreenId>[] {
  return screens.map(from => ({ from, to, trigger, target: { text } }));
}

const closeExitTransitions: FlowTransition<ScreenId>[] = [
  ...detailsTransitions.filter(item => item.to !== 'activity' || errorScreens.includes(item.from)),
  ...exits(justSentScreens, 'Done (Home)', 'Done', 'home'),
  ...exits(justSentScreens, 'Close (Home)', 'Close', 'home'),
  ...exits(proposalScreens, 'Close (Home)', 'Close'),
  ...exits(openedLaterScreens, 'Back (Activity)', 'Back'),
];

// Variants d and e: Home · Activity is a still whose pending row opens details.
const activityRowTransition: FlowTransition<ScreenId> = {
  from: 'activity',
  to: 'stx',
  trigger: 'Pending row',
  target: { text: 'Sending to', selector: 'button' },
};
const rowDetailsTransitions = [...detailsTransitions, activityRowTransition];

// Variant f, the chosen direction: the walkable flow first, in the order it is
// walked, then every other state. The flow screens navigate inside the frame
// (variants/f/f-flow.tsx), so they have no transitions for the canvas.
const flowOrder: ScreenId[] = [
  'flow',
  'home',
  'transfer',
  'choose-asset',
  'form-stx',
  'review',
  'stx',
  'confirmed-after-send',
  'form-btc',
  'fee-btc',
  'review-btc',
  'btc',
  'btc-confirmed-after-send',
  'accounts',
  'vault-home',
  'vault-form-stx',
  'review-vault',
  'proposal',
  'proposal-queued',
  'review-vault-btc',
  'proposal-btc',
  'activity',
  'confirmed',
  'btc-confirmed',
  'token-stx',
  'token-btc',
  'address-layout-a',
  'address-layout-b',
  'address-layout-c',
  'address-layout-d',
  'stx-stuck',
  'failed',
  'sip10',
  'sbtc-sponsored',
  'swap',
  'ledger',
  'ledger-rejected',
  'error-btc',
  'error-stx',
  'status-unknown',
  'proposal-error',
];

const flowSections = [
  { before: 'flow', label: 'Walkable flow' },
  { before: 'form-stx', label: 'Send STX' },
  { before: 'form-btc', label: 'Send BTC' },
  { before: 'accounts', label: 'Vault account' },
  { before: 'activity', label: 'From Activity' },
  { before: 'token-stx', label: 'From token details' },
  { before: 'address-layout-a', label: 'Address layout options' },
  { before: 'stx-stuck', label: 'Other states' },
] satisfies { before: ScreenId; label: string }[];

const flowEntries: Partial<Record<ScreenId, string>> = {
  flow: 'Start here. Home → Transfer → Send → asset → form → Review → Confirm → details → Done, walked inside the frame',
  home: 'Opening the wallet. Done or the close X after a send lands here, on Tokens. Token details → Back returns here',
  transfer: 'Home → Transfer (popup only; in a tab Home has Send and Receive)',
  'choose-asset': 'Home → Transfer → Send',
  'form-stx': 'Choose asset → Stacks; Stacks token details → Send',
  'form-btc': 'Choose asset → Bitcoin; Bitcoin token details → Send',
  'fee-btc': 'BTC send form → Continue. Choosing a tier signs and opens Review',
  review: 'STX send form → Continue',
  'review-btc': 'BTC fee choice → a tier',
  'btc-confirmed-after-send':
    'BTC Review → Confirm, still on the screen when it confirms. Done or the close X → Home',
  'confirmed-after-send':
    'Review → Confirm, still on the screen when it confirms. Done or the close X → Home',
  stx: 'Review → Confirm and send transaction (lands here, no toast). Options and Done; the close X → Home',
  btc: 'BTC Review → Confirm and send transaction (lands here, no toast). Increase fee and Done; the close X → Home',
  sip10: 'Review → Confirm (lands here, no toast). Options and Done; the close X → Home',
  'sbtc-sponsored':
    'Review → Confirm (lands here, no toast). Done alone: a sponsored fee cannot be increased',
  'stx-stuck':
    'Activity → the row of a transaction that has been pending for a long time: Back in the header, Options alone in the footer. The extension has no such signal today',
  'btc-confirmed': 'Activity → a confirmed BTC row. No footer: Back is the way out',
  activity:
    'Home → Activity tab, where the row of a send made in the walk is on top. Back on details returns here',
  accounts: 'Home → the account name in the header',
  'vault-home':
    'Select account → Treasury. After proposing, Activity lists the proposal first, from what the extension remembers locally',
  'vault-form-stx': 'Vault Home → Transfer → Send → Stacks (the vault’s only token)',
  ledger:
    'Review → Confirm with a Ledger account, for STX, SIP-10 and BTC alike: a sheet opens over Review, full height in the popup. Proposed for BTC: shipped opens it over the fee choice, before Review',
  'ledger-rejected':
    'Ledger sheet over Review → reject on the device. Close returns to Review, unchanged, to try again',
  'review-vault': 'Vault STX send form → Continue',
  'review-vault-btc': 'Treasury BTC → BTC send form → Continue → fee choice → a tier',
  proposal: 'Vault Review → Propose transaction. The close X → vault Home; no Done',
  'proposal-queued':
    'Vault Review → Propose transaction while an earlier proposal from the vault is still open. The close X → vault Home',
  'proposal-btc': 'Vault BTC Review → Propose transaction. The close X → vault Home',
  'address-layout-a': 'Comparison only. The look every F screen has today',
  'address-layout-b': 'Comparison only. Counterparty address stacked as the first row',
  'address-layout-c': 'Comparison only. Both parties stacked above the table',
  'address-layout-d': 'Comparison only. Every row in the table, Transaction ID truncated',
  'token-stx': 'Home → Tokens tab → Stacks',
  'token-btc': 'Home → Tokens tab → Bitcoin',
};

const detailsEntries: Partial<Record<ScreenId, string>> = {
  'confirmed-after-send':
    'Review → Confirm, and the user is still on the screen when the transaction confirms. Add ?live=1 to a Review’s URL to watch pending turn into this in place',
  'stx-stuck':
    'Activity → the row of a transaction that has been pending for a long time. Drawn in variant f only: the extension has no such signal today',
  btc: 'Review → Confirm and send transaction (lands here, no toast); Activity → the row',
  stx: 'Review → Confirm and send transaction (lands here, no toast); Activity → the row',
  sip10: 'Review → Confirm (lands here, no toast); Activity → the row',
  'sbtc-sponsored': 'Review → Confirm (lands here, no toast); Activity → the row',
  confirmed:
    'Activity → the row, once confirmed. Opened later, so there is no footer: Back is the way out',
  failed:
    'Activity → the row, once failed. Opened later, so there is no footer: Back is the way out',
  proposal:
    'Vault account → Review → Propose transaction. Not in #2775; not reachable from Activity',
  'proposal-queued':
    'Vault account → Review → Propose transaction (queued). Not in #2775; not reachable from Activity',
  'proposal-btc':
    'Bitcoin vault account → Review → Propose transaction. Not in #2775; not reachable from Activity',
  activity: 'Home → Activity tab; Back on details returns here',
  swap: 'Home → Activity tab → a swap row, as #2775 opens it (the row is not drawn on Home · Activity here)',
};

const detailsNotes = [
  'Ledger: there is no Ledger route. A sheet opens over Review and, in the popup, is full height, so it covers Review completely. Open the Ledger screens with frame=tab to see the sheet over the page.',
  'Ledger · rejected moves Close into the sheet footer. Ledger · approve, the broadcast and propose errors and Status unknown are the shared screens.',
  'The three Proposal screens are not in #2775; they are the same layout fed by the propose response.',
  'Landing here after Confirm is added on top of #2775, which only opens the screen from an Activity row. There is no arrival toast: moving from Review to this screen is the confirmation.',
  'Review is redrawn to lead into details: the same hero at the same position, a hairline, and the rows To, From, Total spend, Fee, Memo, Nonce in the same place. On Confirm the header title changes, the icon gains its indicator and Status appears as the first row (variants/d/NOTES.md "Review → details").',
];

const pr2775 = 'https://github.com/leather-io/mono/pull/2775';
// The PR's own screenshots, hosted on the PR.
const pr2775Details =
  'https://github.com/user-attachments/assets/0bb5b4a8-d2db-4f28-b905-f5719df99360';
const pr2775Row = 'https://github.com/user-attachments/assets/3c5210d3-04d3-478e-8f28-4ce113180db2';

const entries: Partial<Record<ScreenId, string>> = {
  review: 'Home → Transfer → Send → STX → form (amount, recipient, memo, fee, nonce) → Continue',
  'review-btc':
    'Home → Transfer → Send → BTC → form → Continue → fee choice (Slow, Standard, Fast or Custom; picking one signs the transaction; not drawn) → Review',
  'review-vault':
    'Vault account → Transfer → Send → STX → form → Continue. Confirm becomes Propose transaction',
  btc: 'Home → Transfer → Send → BTC → form → fee → Review → Confirm and send transaction',
  stx: 'Home → Transfer → Send → STX → form → Review → Confirm and send transaction',
  sip10: 'Home → Transfer → Send → a SIP-10 token → form → Review → Confirm',
  'sbtc-sponsored': 'Send → sBTC with the fee paid in sBTC → Review → Confirm',
  ledger:
    'Review → Confirm with a Ledger account (STX, SIP-10): a sheet opens over Review, full height in the popup. BTC: the same sheet over the fee choice, before Review',
  'ledger-rejected':
    'Ledger sheet over Review → reject on the device. Close returns to the screen underneath',
  swap: 'Home → Activity tab → a swap row (the row is not drawn on Home · Activity here)',
  confirmed: 'The Sent summary left open while the transaction confirms',
  failed: 'The Sent summary left open while the transaction fails on chain',
  'error-btc': 'BTC fee choice or Review → sign or broadcast fails',
  'error-stx': 'Review → Confirm → the node rejects the broadcast',
  'status-unknown': 'Review → Confirm a sponsored sBTC send → the submit outcome is unknown',
  proposal: 'Vault account → Review → Propose transaction (coordinator returns pending)',
  'proposal-queued': 'Vault account → Review → Propose transaction (coordinator returns queued)',
  'proposal-btc': 'Bitcoin vault account → Review → Propose transaction',
  'proposal-error': 'Vault account → Review → Propose transaction → the propose call fails',
  activity: 'Home → Activity tab; close or Done on a summary lands on Home',
};

const detailsReferences: { label?: string; references: Reference<ScreenId>[] }[] = [
  {
    label: 'Open PR #2775',
    references: [
      {
        app: `leather-io/mono #2775 · Activity details (${pr2775})`,
        image: pr2775Details,
        took: 'The route, the back-arrow header titled "Transaction", the row set (Date, To, Fee, Nonce, Block, Transaction ID) and Balance changes for a swap → the details screens, with the amount moved on top and the title made stateful',
        screens: ['btc', 'stx', 'sip10', 'sbtc-sponsored', 'confirmed', 'failed', 'swap'],
      },
      {
        app: `leather-io/mono #2775 · Activity list (${pr2775})`,
        image: pr2775Row,
        wide: true,
        took: 'Rows open details instead of the block explorer → Home · Activity',
        screens: ['activity'],
      },
    ],
  },
  {
    label: 'Shipped extension',
    references: [
      {
        app: 'Leather extension · token details and collectible details',
        took: 'Sections on the page background, divided by spacing, with no grey gap bands → the rows under the hero with no divider',
        screens: ['stx', 'confirmed', 'failed', 'swap', 'proposal'],
      },
      {
        app: 'Leather extension · Ledger flow sheet',
        took: 'One sheet over the current screen, full height in the popup, a dialog in a tab → the Ledger screens, with Close moved to the sheet footer',
        screens: ['ledger', 'ledger-rejected'],
      },
    ],
  },
  {
    label: 'Reference board',
    references: [
      {
        app: 'Phantom (extension)',
        took: 'A "Swapped" history row with the two token icons partially overlapping → the pair avatar in the swap hero. Seen on the history row; no Phantom swap detail is on the board',
        screens: ['swap'],
      },
      {
        app: 'Phantom (iOS, ideas only)',
        took: 'A trade detail led by "USDC → CASH" and the received amount, with You Paid and You Received as rows → the swap title, the received amount on top and both sides under Balance changes',
        screens: ['swap'],
      },
      {
        app: 'Phantom (iOS, ideas only) and Bitcoin Design Guide',
        took: 'A title that changes with the state, "Sending..." then "Sent!" → "Sending STX", "Sent STX"',
        screens: ['stx', 'confirmed', 'failed', 'btc', 'sip10', 'sbtc-sponsored'],
      },
      {
        app: 'MetaMask mobile, Zerion (extension), BlueWallet (iOS)',
        took: 'Speed up and Cancel placed with the pending status → variant E’s pair under the hero. MetaMask’s full-width explorer button at the bottom is what D and E avoid',
        screens: ['stx', 'btc', 'sip10'],
      },
      {
        app: 'Safe and Squads (web)',
        took: 'A count against the threshold as the proposal status → "0 of 2 signed when submitted" as the Status caption',
        screens: ['proposal', 'proposal-queued', 'proposal-btc'],
      },
    ],
  },
];

// What variants d and e share. They differ only in where the pending actions
// sit, so each concept adds its own placement lines to these.
const detailsBuiltFrom = [
  'FramePage',
  'SectionHeader',
  'ReviewRow',
  'CopyValue',
  'FeeRow',
  'Link',
  'Badge',
  'BlockchainActivityAvatarIcon',
];

const detailsWhy: ConceptLine[] = [
  {
    text: 'It is the screen in #2775, kept: the /activity/:chain/:txid route, the back arrow, opened from Activity rows and refetched every 15s while pending. The delta is listed in variants/d/NOTES.md.',
    source: 'baseline #2775 activity-details.layout.tsx L179-240',
  },
  {
    text: 'The hero is the token icon, the amount and its fiat value, with the fiat directly under the amount. The PR’s hero has no amount.',
    source: 'notes',
  },
  {
    text: 'The header title carries the state and replaces "Transaction": "Sending STX" while pending, "Sent STX" once confirmed, "Failed to send STX" on failure. The PR’s title is "Send {asset}" in every state; its row subtitles already say Sending, Sent and Sending failed.',
    source: 'baseline #2775 blockchain-activity-copy.ts L113-118',
  },
  {
    text: 'In the header the title is heading.05, the shipped page header style, so a ticker keeps its case ("Sending sBTC") and the hero does not repeat it. The longest titles fit at 390px.',
    source: 'baseline #2775 activity-details.layout.tsx L144-146',
  },
  {
    text: 'Status is the first details row: the status word as plain text with its indicator in front (a spinner, a green check, a red error mark), no chip. Its second line is meta information (the BTC arrival estimate, the failure reason, a proposal’s signature count) and the View in explorer link.',
    source: 'baseline tx-status-badge.tsx L21-36',
  },
  {
    text: 'There is no "Transaction details" label and no arrival toast: the rows start under the hero’s hairline, and moving from Review to this screen is the confirmation.',
    source: 'notes',
  },
  {
    text: 'Review and details are one continuum. Review is brought to the details layout (title in the header, the same hero, a hairline, the same rows in the same order), so pressing Confirm reads as one screen changing state: "Send STX" becomes "Sending STX", the icon gains its indicator and Status appears as the first row.',
    source: 'notes',
  },
  {
    text: 'The footer depends on how the user got here. Still on the screen after sending: the pending actions, then one solid Done once the transaction confirms or fails. Opened later from Activity: the pending actions while pending, no footer after; Back is the way out.',
    source: 'notes',
  },
  {
    text: 'Transaction ID and Proposal ID sit on their own lines: the label, then the full ID under it, left-aligned and as wide as the page.',
    source: 'notes',
  },
  {
    text: 'Confirm plays in place: the Status row expands in (240ms, ease-out), the title and footer crossfade and the hero stays still, so Review visibly becomes details. Try it on the Review screens; add ?slow=1 to watch it five times slower.',
    source: 'notes',
  },
  {
    text: 'Transaction ID and Proposal ID are shown in full, wrapping, with the copy icon woven into the last line, as the multisig web app’s CopyAddress does and as #3050 asks. To and From are copyable the same way.',
    source: 'baseline copy-address.tsx L144-265',
  },
  {
    text: 'The shipped "Sending to an exchange?" callout stays a callout at the top of Review, in Callout’s neutral default variant instead of the blue info one. It collapses on Confirm and the hero rises 120px with it. Nothing on the shipped Review is editable, so no row gains an edit action.',
    source: 'baseline send-form-confirmation.layout.tsx L77-113',
  },
  {
    text: 'View in explorer is a subtle link in the Status row’s second line, not a button in the hero and not a row of its own.',
    source: 'notes',
  },
  {
    text: 'No divider under the hero and no grey gap bands: the rows start after the hero’s spacing, on the page background. Token details dropped the bands in #2764; the PR still has them.',
    source: 'baseline token-details-screen.tsx L20-25',
  },
  {
    text: 'A swap uses the same screen: two overlapping token icons with the received one bigger and in front, "Swapped STX to sBTC", the received amount on top and both sides under Balance changes.',
    source: 'inspiration',
  },
  {
    text: 'A proposal follows its Review the same way: "Propose STX send" becomes "Proposed STX send", Status appears as the first row with the count "when submitted", and View in Multisig and Copy link are two labelled footer buttons.',
    source: 'notes',
  },
  {
    text: 'Ledger · rejected has Close in the sheet footer instead of under the title.',
    source: 'baseline operation-rejected.layout.tsx L24-26',
  },
  {
    text: 'A pending SIP-10 or sponsored sBTC send is drawn as a send with its amount and recipient. The PR’s classifier renders both as contract calls today, so the PR needs that fix.',
    source: 'baseline #2775 stacks-activity.utils.ts L225-238',
  },
  {
    text: 'A sponsored send shows the shipped reason its fee cannot be increased and offers neither action.',
    source: 'baseline use-stacks-transaction-action.ts L73-78',
  },
];

const detailsOpenQuestions: ConceptLine[] = [
  {
    text: 'Review and details are two routes today (the send confirm route, then /activity/:chain/:txid). The in-place transition needs either both states rendered by one mounted component, or the View Transitions API with shared element names. Which, for engineering?',
    source: 'our read',
  },
  {
    text: 'Copying shows a check in place of the copy icon. The extension confirms a copy with a toast today; keep the toast as well?',
    source: 'our read',
  },
  {
    text: 'The button that leaves the screen once a just-sent transaction settles: "Done" (drawn; #3052’s word and the shipped proposal summary’s) or "Close"?',
    source: 'brief #3052',
  },
  {
    text: 'How does details know it was entered from the send flow? A navigation state flag set by the send flow is our read. It is lost on reload, and the screen then behaves like the Activity entry.',
    source: 'our read',
  },
  {
    text: 'A proposal has no Done: its two hand-off buttons fill the footer and Back is the exit. Enough?',
    source: 'our read',
  },
  {
    text: 'Review title: "Send STX" (drawn), which pairs with "Sending STX" and "Sent STX", or the shipped "Review"? The form before it is titled "Send".',
    source: 'baseline stacks-send-form-confirmation.tsx L126',
  },
  {
    text: 'Exchange callout: above the hero as shipped (drawn, neutral), which makes the hero rise 120px on Confirm, or pinned directly above the footer, which keeps the hero still but puts the warning at the bottom? Should it show only when the memo is empty?',
    source: 'baseline send-form-confirmation.layout.tsx L77-81',
  },
  {
    text: 'Button label: the shipped "Confirm and send transaction" is four words against a budget of one to three. "Send" or "Confirm and send"?',
    source: 'baseline send-form-confirmation.layout.tsx L62',
  },
  {
    text: 'Should this Review also become the template for the dapp approval window later? That window is out of scope here and stays with #2741.',
    source: 'our read',
  },
  {
    text: 'The hero amount has no sign on Review or on details, so it does not shift sideways on Confirm; the header title says the direction. Rounds 2 and 3 drew "− 250 STX" on details. Is unsigned right for a send?',
    source: 'our read',
  },
  {
    text: 'Memo now always shows on a Stacks details screen, "No memo" when empty, so the row keeps its place from Review. Or hide an empty memo once sent?',
    source: 'baseline stacks-send-form-confirmation.tsx L150',
  },
  {
    text: 'Failed title: "Failed to send STX" (drawn) or the copy module’s own pattern, "Sending STX failed"? The module needs the three status forms of the hero title either way.',
    source: 'baseline #2775 blockchain-activity-copy.ts L161-164',
  },
  {
    text: 'Proposal title: "Proposed STX send" (drawn) or the shipped "Proposal submitted"? And its Review: "Propose STX send" (drawn) or "Review"?',
    source: 'our read',
  },
  {
    text: 'The hero amount is heading.03, as on Review, which is uppercase: sBTC reads "SBTC". The only non-uppercase headline styles are heading.04 (26px, a different typeface) and heading.01 (53px, too wide). Change the amount style on Review and here together?',
    source: 'baseline info-card.tsx L73-79',
  },
  {
    text: 'Swap hero: the received amount only (drawn, as Phantom mobile does), or sent and received together?',
    source: 'inspiration',
  },
  {
    text: 'Can a sponsored send be cancelled? Cancel builds an unsponsored 1 µSTX transfer on the same nonce and pays its own fee in STX, with no sponsored check. Whether the network accepts it over the sponsored transaction is unconfirmed, so Cancel is not drawn for a sponsored send.',
    source: 'baseline use-stacks-transaction-action.ts L51-68',
  },
  {
    text: 'View in explorer: in the Status row’s second line (drawn), or kept with the Transaction ID it belongs to?',
    source: 'baseline collectible-details.layout.tsx L17',
  },
  {
    text: 'Who rebases #2775? Last updated 21 Sep 2026, it is 148 commits behind dev and conflicts in 19 files, the details components and the route table among them.',
    source: 'our read',
  },
  {
    text: 'For up to 45s after Confirm the PR’s screen can read "Transaction not found", then it stops retrying. Seed the query from the send flow’s data?',
    source: 'baseline #2775 activity-details.tsx L52-55',
  },
  {
    text: 'Back is history back in the PR, so after Confirm it would return into the send flow unless the send navigates with replace. Where should Back go?',
    source: 'baseline #2775 activity-details.tsx L24-34',
  },
  {
    text: 'A successful Stacks fee increase or cancel still ends on Activity with a toast, not back on details.',
    source: 'baseline #2775 use-stacks-broadcast-transaction.tsx L75-79',
  },
  {
    text: 'Vault proposals are not in the PR: it reads an on-chain item by txid and a proposal has none. Build the Proposal screens on its components, or keep Proposal submitted?',
    source: 'baseline #2775 blockchain-activity.query.ts L79-101',
  },
  {
    text: 'Failed: can the screen say whether funds moved and whether the fee was paid? docs.stacks.co does not state it; the copy waits on engineering.',
    source: 'our read',
  },
  {
    text: 'The Activity row loses its Options menu here so the actions live in one place. The PR keeps the menu. Keep both?',
    source: 'baseline #2775 activity-row.tsx L85-90',
  },
];

// Variant f's two views. Screens: one group per screen this work changes, its
// frames being that screen's states; the shipped screens a walk passes through
// are tagged Context and only show under Full flow. The address layout
// comparison is in neither and opens by URL only.
const sendStxSteps = [
  { label: 'Home' },
  { label: 'Transfer sheet', action: 'open-transfer', target: 'action-transfer' },
  { label: 'Choose asset', action: 'choose-send', target: 'transfer-send' },
  { label: 'Send form', action: 'choose-stx', target: 'asset-stx' },
  { label: 'Review', action: 'continue', target: 'continue', waitMs: 2200 },
];
const sendBtcSteps = [
  { label: 'Home' },
  { label: 'Transfer sheet', action: 'open-transfer', target: 'action-transfer' },
  { label: 'Choose asset', action: 'choose-send', target: 'transfer-send' },
  { label: 'Send form', action: 'choose-btc', target: 'asset-btc' },
  { label: 'Fee choice', action: 'continue', target: 'continue' },
  { label: 'Review', action: 'choose-fee', target: 'fee-tier', waitMs: 2200 },
];
// Confirm plays the change to details, then the transaction confirms by itself
// (about 2.4s later); the runner waits for it, up to `waitMs`.
const sentSteps = [
  { label: 'Sending', action: 'confirm', target: 'confirm', waitMs: 8000 },
  { label: 'Sent', action: 'settled', auto: true, waitMs: 2400 },
  { label: 'Home, Tokens', action: 'done', target: 'done' },
];
const ledgerSentSteps = [
  { label: 'Ledger sheet over Review', action: 'confirm', target: 'confirm', waitMs: 3000 },
  { label: 'Sending', action: 'ledger-approve', target: 'ledger-approve', waitMs: 8000 },
  { label: 'Sent', action: 'settled', auto: true, waitMs: 2400 },
  { label: 'Home, Tokens', action: 'done', target: 'done' },
];
const toVault = [
  { label: 'Home' },
  { label: 'Select account', action: 'open-accounts', target: 'accounts' },
];
const vaultToAsset = [
  { label: 'Transfer sheet', action: 'open-transfer', target: 'action-transfer' },
  { label: 'Choose asset', action: 'choose-send', target: 'transfer-send' },
];

// A proposal has no Done: the close X in the header leaves it.
const vaultClose = { label: 'Vault Home, Activity', action: 'done', target: 'close' };

const prototypeFlows: PrototypeFlow[] = [
  {
    id: 'send-stx',
    label: 'Send STX',
    description: 'Home to Done. Review turns into details on Confirm, then confirms.',
    steps: [...sendStxSteps, ...sentSteps],
  },
  {
    id: 'send-btc',
    label: 'Send BTC',
    description: 'The same send with the fee choice before Review.',
    steps: [...sendBtcSteps, ...sentSteps],
  },
  {
    id: 'send-stx-ledger',
    label: 'Send STX with Ledger',
    description:
      'Confirm opens the Ledger sheet over Review. Approve or reject on the simulated device under the frame; approving closes the sheet on Sending STX.',
    start: 'ledger',
    steps: [...sendStxSteps, ...ledgerSentSteps],
  },
  {
    id: 'send-btc-ledger',
    label: 'Send BTC with Ledger',
    description:
      'Proposed: the fee choice signs nothing and the device is asked on Confirm, as for STX. Shipped signs at the fee choice.',
    start: 'ledger',
    steps: [...sendBtcSteps, ...ledgerSentSteps],
  },
  {
    id: 'propose-stx',
    label: 'Propose STX from a vault',
    description: 'Switch to Treasury, then a send becomes a proposal. The close X leaves it.',
    steps: [
      ...toVault,
      { label: 'Vault Home', action: 'switch:treasury', target: 'account-treasury' },
      ...vaultToAsset,
      { label: 'Send form', action: 'choose-stx', target: 'asset-stx' },
      { label: 'Review', action: 'continue', target: 'continue', waitMs: 2200 },
      {
        label: 'Proposed, awaiting co-signers',
        action: 'confirm',
        target: 'confirm',
        waitMs: 3000,
      },
      vaultClose,
    ],
  },
  {
    id: 'propose-btc',
    label: 'Propose BTC from a vault',
    description: 'Switch to Treasury BTC, choose a fee, propose.',
    steps: [
      ...toVault,
      { label: 'Vault Home', action: 'switch:treasury-btc', target: 'account-treasury-btc' },
      ...vaultToAsset,
      { label: 'Send form', action: 'choose-btc', target: 'asset-btc' },
      { label: 'Fee choice', action: 'continue', target: 'continue' },
      { label: 'Review', action: 'choose-fee', target: 'fee-tier', waitMs: 2200 },
      {
        label: 'Proposed, awaiting co-signers',
        action: 'confirm',
        target: 'confirm',
        waitMs: 3000,
      },
      vaultClose,
    ],
  },
  {
    id: 'propose-queued',
    label: 'Proposal, queued',
    description: 'From a vault that already has an open proposal.',
    start: 'vault-queued',
    steps: [
      { label: 'Vault Home' },
      ...vaultToAsset,
      { label: 'Send form', action: 'choose-stx', target: 'asset-stx' },
      { label: 'Review', action: 'continue', target: 'continue', waitMs: 2200 },
      { label: 'Proposed, queued', action: 'confirm', target: 'confirm', waitMs: 3000 },
      vaultClose,
    ],
  },
  {
    id: 'propose-stx-ledger',
    label: 'Propose STX with Ledger',
    description:
      'From Treasury with a Ledger: Propose transaction opens the Ledger sheet, and approving closes it on the proposal.',
    start: 'vault-ledger',
    steps: [
      { label: 'Vault Home' },
      ...vaultToAsset,
      { label: 'Send form', action: 'choose-stx', target: 'asset-stx' },
      { label: 'Review', action: 'continue', target: 'continue', waitMs: 2200 },
      { label: 'Ledger sheet over Review', action: 'confirm', target: 'confirm', waitMs: 3000 },
      {
        label: 'Proposed, awaiting co-signers',
        action: 'ledger-approve',
        target: 'ledger-approve',
        waitMs: 4200,
      },
      vaultClose,
    ],
  },
  {
    id: 'from-activity',
    label: 'Open a transaction from Activity',
    description: 'A row opens details instead of the block explorer.',
    steps: [
      { label: 'Home' },
      { label: 'Home, Activity', action: 'open-tab:activity', target: 'tab-activity' },
      {
        label: 'Details, pending',
        action: 'open-item:stx-pending',
        target: 'row-stx-pending',
        waitMs: 2400,
      },
      { label: 'Back on Activity', action: 'back', target: 'back' },
      {
        label: 'Details, confirmed',
        action: 'open-item:stx-confirmed',
        target: 'row-stx-confirmed',
      },
    ],
  },
  {
    id: 'from-token',
    label: 'Open a transaction from token details',
    description: 'The same details screen, opened from a token’s activity.',
    steps: [
      { label: 'Home' },
      { label: 'Token details', action: 'open-token:stx', target: 'asset-stx' },
      {
        label: 'Details, pending',
        action: 'open-item:stx-pending',
        target: 'row-stx-pending',
        waitMs: 2400,
      },
      { label: 'Back on token details', action: 'back', target: 'back' },
    ],
  },
  {
    id: 'free',
    label: 'Explore freely',
    description: 'Starts on Home with no script. Click anywhere.',
    steps: [],
  },
];

const context = 'context' as const;

const flowModes: VariantModes<ScreenId> = {
  summary: 'Screens shows the screens this work changes. Prototype lets you click through a send.',
  groups: [
    {
      id: 'send-stx',
      label: 'Send STX',
      description:
        'One screen in six states. Review turns into transaction details in place on Confirm: the back arrow becomes a close X and the footer becomes Options and Done. Opened later from Activity it keeps Back, with Options alone while pending.',
      screens: [
        { screen: 'home', label: 'Home', role: context },
        { screen: 'transfer', label: 'Transfer sheet', role: context },
        { screen: 'choose-asset', label: 'Choose asset', role: context },
        { screen: 'form-stx', label: 'Send form', role: context },
        { screen: 'review', label: 'Review' },
        { screen: 'stx', label: 'Sending' },
        { screen: 'confirmed-after-send', label: 'Sent, still on the screen' },
        { screen: 'confirmed', label: 'Sent, opened later' },
        { screen: 'failed', label: 'Failed' },
        { screen: 'stx-stuck', label: 'Pending, taking long' },
      ],
    },
    {
      id: 'send-btc',
      label: 'Send BTC',
      description:
        'The same screen for Bitcoin, in four states. A pending BTC send has one action, so Increase fee sits beside Done.',
      screens: [
        { screen: 'form-btc', label: 'Send form', role: context },
        { screen: 'fee-btc', label: 'Fee choice', role: context },
        { screen: 'review-btc', label: 'Review' },
        { screen: 'btc', label: 'Sending' },
        { screen: 'btc-confirmed-after-send', label: 'Sent, still on the screen' },
        { screen: 'btc-confirmed', label: 'Sent, opened later' },
      ],
    },
    {
      id: 'other',
      label: 'Other assets and activity',
      description:
        'The details screen for a SIP-10 send, a sponsored sBTC send (Done alone: its fee cannot be increased) and a swap, and where it opens from.',
      screens: [
        { screen: 'sip10', label: 'SIP-10 send' },
        { screen: 'sbtc-sponsored', label: 'sBTC, sponsored fee' },
        { screen: 'swap', label: 'Swap' },
        { screen: 'activity', label: 'Home, Activity', role: context },
        { screen: 'token-stx', label: 'Token details, Stacks', role: context },
        { screen: 'token-btc', label: 'Token details, Bitcoin', role: context },
      ],
    },
    {
      id: 'vault',
      label: 'Vault proposal',
      description:
        'The same screen when the account is a vault: the propose Review and the proposal it turns into, in each response. No Done: View in Multisig is the next step and the close X is the exit.',
      screens: [
        { screen: 'accounts', label: 'Select account', role: context },
        { screen: 'vault-home', label: 'Vault Home', role: context },
        { screen: 'vault-form-stx', label: 'Send form', role: context },
        { screen: 'review-vault', label: 'Propose STX, Review' },
        { screen: 'proposal', label: 'Awaiting co-signers' },
        { screen: 'proposal-queued', label: 'Queued' },
        { screen: 'review-vault-btc', label: 'Propose BTC, Review' },
        { screen: 'proposal-btc', label: 'BTC proposal' },
        { screen: 'proposal-error', label: 'Propose error' },
      ],
    },
    {
      id: 'ledger',
      label: 'Ledger',
      description:
        'The sheet that opens over Review on Confirm, for STX and BTC alike, in two states (drawn over the STX Review). Approving closes it on Sending; Close on Rejected returns to Review. The Prototype view walks both with a Ledger.',
      screens: [
        { screen: 'ledger', label: 'Approve on the device' },
        { screen: 'ledger-rejected', label: 'Rejected' },
      ],
    },
    {
      id: 'errors',
      label: 'Errors',
      description: 'What Confirm leads to when the broadcast fails or its outcome is unknown.',
      screens: [
        { screen: 'error-btc', label: 'BTC broadcast error' },
        { screen: 'error-stx', label: 'Stacks broadcast error' },
        { screen: 'status-unknown', label: 'Status unknown' },
      ],
    },
  ],
  prototype: { screen: 'flow', flows: prototypeFlows },
};

const todaySent = { label: 'Sent', action: 'confirm', target: 'confirm' };
const todayClose = { label: 'Home, Tokens', action: 'done', target: 'close' };

const todayPrototypeFlows: PrototypeFlow[] = [
  {
    id: 'send-stx',
    label: 'Send STX today',
    description: 'Home to the Sent summary with its wax seal, then the close X back Home.',
    steps: [...sendStxSteps, todaySent, todayClose],
  },
  {
    id: 'send-btc',
    label: 'Send BTC today',
    description: 'The same walk with the fee choice before Review.',
    steps: [...sendBtcSteps, todaySent, todayClose],
  },
  {
    id: 'send-btc-ledger',
    label: 'Send BTC with Ledger today',
    description:
      'The fee choice opens the Ledger sheet and signs there. Review and its confirm button come after the device.',
    start: 'ledger',
    steps: [
      ...sendBtcSteps.slice(0, -1),
      {
        label: 'Ledger sheet over the fee choice',
        action: 'choose-fee',
        target: 'fee-tier',
        waitMs: 3000,
      },
      {
        label: 'Review, already signed',
        action: 'ledger-approve',
        target: 'ledger-approve',
        waitMs: 3600,
      },
      todaySent,
      todayClose,
    ],
  },
  {
    id: 'propose-stx',
    label: 'Propose STX from a vault today',
    description:
      'Vault Home to Proposal submitted, then Done. Activity shows no row for the proposal.',
    start: 'vault',
    steps: [
      { label: 'Vault Home' },
      ...vaultToAsset,
      { label: 'Send form', action: 'choose-stx', target: 'asset-stx' },
      { label: 'Review', action: 'continue', target: 'continue', waitMs: 2200 },
      { label: 'Proposal submitted', action: 'confirm', target: 'confirm', waitMs: 3000 },
      { label: 'Vault Home, Activity', action: 'done', target: 'done' },
    ],
  },
  {
    id: 'from-activity',
    label: 'Open a transaction from Activity today',
    description: 'A row leaves the wallet for the block explorer. There is no details screen.',
    steps: [
      { label: 'Home' },
      { label: 'Home, Activity', action: 'open-tab:activity', target: 'tab-activity' },
      {
        label: 'Block explorer in a new tab (stand-in)',
        action: 'open-item:stx-pending',
        target: 'row-stx-pending',
        waitMs: 2400,
      },
      { label: 'Back on Activity', action: 'back' },
    ],
  },
  {
    id: 'free',
    label: 'Explore freely',
    description: 'Starts on Home with no script. Click anywhere.',
    steps: [],
  },
];

const todayModes: VariantModes<ScreenId> = {
  summary:
    'Screens shows what ships today. Prototype lets you click through a send as it works today.',
  groups: [
    {
      id: 'send-stx',
      label: 'Send STX',
      description:
        'Review is one route and the Sent summary another: a wax seal, View details and Copy ID, and a close X that returns Home.',
      screens: [
        { screen: 'home', label: 'Home', role: context },
        { screen: 'transfer', label: 'Transfer sheet', role: context },
        { screen: 'choose-asset', label: 'Choose asset', role: context },
        { screen: 'form-stx', label: 'Send form', role: context },
        { screen: 'review', label: 'Review' },
        { screen: 'stx', label: 'Sent, pending' },
        { screen: 'confirmed', label: 'Sent, confirmed' },
        { screen: 'failed', label: 'Failed' },
      ],
    },
    {
      id: 'send-btc',
      label: 'Send BTC',
      description:
        'The fee choice signs, Review broadcasts. The summary has no Status row and shows the fee as a rate.',
      screens: [
        { screen: 'form-btc', label: 'Send form', role: context },
        { screen: 'fee-btc', label: 'Fee choice', role: context },
        { screen: 'review-btc', label: 'Review' },
        { screen: 'btc', label: 'Sent' },
      ],
    },
    {
      id: 'other',
      label: 'Other assets and activity',
      description: 'The SIP-10 summaries, and Activity, whose rows open the block explorer.',
      screens: [
        { screen: 'sip10', label: 'SIP-10 send' },
        { screen: 'sbtc-sponsored', label: 'sBTC, sponsored fee' },
        { screen: 'activity', label: 'Home, Activity' },
      ],
    },
    {
      id: 'vault',
      label: 'Vault proposal',
      description:
        'Propose transaction ends on Proposal submitted with Done. Nothing is added to Activity.',
      screens: [
        { screen: 'vault-home', label: 'Vault Home', role: context },
        { screen: 'vault-form-stx', label: 'Send form', role: context },
        { screen: 'review-vault', label: 'Propose STX, Review' },
        { screen: 'proposal', label: 'Proposal submitted' },
        { screen: 'proposal-queued', label: 'Queued' },
        { screen: 'proposal-btc', label: 'BTC proposal' },
        { screen: 'proposal-error', label: 'Propose error' },
      ],
    },
    {
      id: 'ledger',
      label: 'Ledger',
      description: 'The sheet where a Ledger account signs, before Review for a BTC send.',
      screens: [
        { screen: 'ledger', label: 'Approve on the device' },
        { screen: 'ledger-rejected', label: 'Rejected' },
      ],
    },
    {
      id: 'errors',
      label: 'Errors',
      description: 'A page with no way out for BTC, a sheet over the form for Stacks.',
      screens: [
        { screen: 'error-btc', label: 'BTC broadcast error' },
        { screen: 'error-stx', label: 'Stacks broadcast error' },
        { screen: 'status-unknown', label: 'Status unknown' },
      ],
    },
  ],
  prototype: { screen: 'flow', flows: todayPrototypeFlows },
};

// Variant f, round 9: what the designer settled about leaving the screen.
const fWhy: ConceptLine[] = [
  {
    text: 'The footer’s solid button is always the next step: Done after a send, View in Multisig after a proposal. Every other action is an outline button or sits in Options.',
    source: 'notes',
  },
  {
    text: 'After Confirm or Propose the header’s back arrow becomes a close X, on the right where the shipped Sent summary has its close. A back arrow read as "go back to configuring the send" when the send was already out. The X goes to Home · Activity, as Done does. Opened from Activity or token details the screen keeps its back arrow.',
    source: 'baseline page.header.tsx L35-65',
  },
  {
    text: 'Just sent and pending: Options beside Done for STX and SIP-10, with the shipped row menu (Increase fee, Cancel transaction); Increase fee beside Done for BTC, which has one action; Done alone for a sponsored send. Settled: Done alone. Opened later: Options or Increase fee alone while pending, no footer once settled.',
    source: 'baseline stacks-transaction-action-menu.tsx L43-68',
  },
  {
    text: 'A proposal has no Done. Copy link carries the copy icon and View in Multisig the external-link icon, so neither is pressed as a way to close the screen.',
    source: 'notes',
  },
  ...detailsWhy.filter(
    line => !line.text.startsWith('The footer depends on how the user got here')
  ),
];

const settledInF = [
  'The button that leaves the screen once a just-sent transaction settles',
  'A proposal has no Done',
  'Back is history back in the PR',
];

const fOpenQuestions: ConceptLine[] = [
  {
    text: 'The extension keeps no local record of a transaction it just sent, so after Done the new Activity row can be missing for a few seconds until the API returns it, and the details screen right after Confirm has to be drawn from the send flow’s own data (#2775 shows "Transaction not found" for up to 45s otherwise; variants/c/NOTES.md "Data right after broadcast"). The design does not depend on a synthetic pending row, but one would make Done land on a visible row. Add one?',
    source: 'our read',
  },
  {
    text: 'Cancel transaction now lives in the Options menu, one press further than the footer button it was in D. Easy enough to find, and the right distance for an action that cannot be undone?',
    source: 'our read',
  },
  ...detailsOpenQuestions.filter(line => !settledInF.some(start => line.text.startsWith(start))),
];

const flowNotCaptured =
  'Shipped, and recreated from the extension source for the walkable flow. Today’s captured steps in this area start at Review.';

// The four address layout screens share their case switcher.
const addressLayout = {
  job: 'address-layout',
  notInToday: 'A comparison of four layouts for addresses and IDs on the details screen.',
  prototype: {
    starts: [
      { id: 'stx', label: 'STX send' },
      { id: 'btc-taproot', label: 'BTC to taproot' },
      { id: 'received', label: 'Received STX' },
      { id: 'contract', label: 'SIP-10 to a contract' },
      { id: 'review', label: 'STX Review' },
    ],
    note: 'Pick a case above (Restart is the STX send). These four screens are not in the Screens grid; each opens by its own URL, and ?case=stx, btc-taproot, received, contract or review picks the case.',
  },
};

export const sentSummaryConfig: ExplorationConfig<VariantId, ScreenId> = {
  title: 'Send flow and transaction details',
  variantIds: ['today', 'a', 'b', 'c', 'd', 'e', 'f'],
  screenIds,
  defaultVariant: 'f',
  defaultScreen: 'stx',
  featuredVariant: 'f',
  otherVariantsLabel: 'Other explorations',
  baselineVariant: 'today',
  todayEntry: 'recreated',
  variants: {
    today: {
      label: 'Today',
      module: {
        meta: {
          title: 'Current flow',
          summary:
            'Three separately built summaries with different rows, errors with no way out, and Activity rows that open the block explorer.',
        },
        screens: todayScreens,
      },
      flow: { transitions: todayTransitions },
      modes: todayModes,
    },
    a: {
      label: 'A',
      title: 'A · One Sent summary',
      module: {
        meta: {
          title: 'A · One Sent summary',
          summary:
            'A dedicated end screen stays: one layout and row order for BTC, Stacks and proposals, Status on every asset, Done plus View in explorer, and the hand-off on Proposal submitted.',
        },
        screens: aScreens,
      },
      kept: [
        { step: 'home-activity', why: 'rows still open the block explorer' },
        ledgerRejectedKept,
        ...reviewsKept,
      ],
      flow: {
        transitions: [
          ...ledgerTransitions,
          ...toHome('Close (Home)', 'Close'),
          ...toHome('Done (Home)', 'Done'),
          ...conceptErrorTransitions,
        ],
        entries: {
          'error-btc': 'BTC fee choice or Review → sign or broadcast fails (a page, as today)',
          'error-stx': 'Review → Confirm → the node rejects the broadcast (a page, not a sheet)',
          'proposal-error': 'Review → Propose transaction → the call fails (a page, not a sheet)',
        },
      },
    },
    b: {
      label: 'B',
      title: 'B · Land on transaction details',
      module: {
        meta: {
          title: 'B · Land on transaction details',
          summary:
            'No dedicated end screen: Confirm lands on a transaction details screen that an Activity row also opens, with the pending actions and the explorer link inside it.',
        },
        screens: bScreens,
      },
      jobs: { activity: 'activity-opens-details' },
      kept: [ledgerRejectedKept, ...reviewsKept],
      flow: {
        order: [
          'review',
          'review-btc',
          'review-vault',
          'ledger',
          'ledger-rejected',
          'stx',
          'activity',
          'confirmed',
          'failed',
          'btc',
          'sip10',
          'sbtc-sponsored',
          'error-btc',
          'error-stx',
          'status-unknown',
          'proposal',
          'proposal-queued',
          'proposal-btc',
          'proposal-error',
          'swap',
          'stx-stuck',
          'confirmed-after-send',
        ],
        transitions: [
          ...ledgerTransitions,
          ...toHome('Close (Home)', 'Close'),
          ...toHome('Done (Home)', 'Done'),
          ...toHome('Back (Activity)', 'Back'),
          {
            from: 'activity',
            to: 'stx',
            trigger: 'Pending row',
            target: { text: 'Sending to', selector: 'button' },
          },
          ...conceptErrorTransitions,
        ],
        entries: {
          btc: 'Review → Confirm and send transaction (lands here with a toast); Activity → the row',
          stx: 'Review → Confirm and send transaction (lands here with a toast); Activity → the row',
          sip10: 'Review → Confirm (lands here with a toast); Activity → the row',
          'sbtc-sponsored': 'Review → Confirm (lands here with a toast); Activity → the row',
          confirmed: 'Activity → the row, once confirmed; or the same screen left open',
          failed: 'Activity → the row, once failed; or the same screen left open',
          proposal: 'Vault account → Review → Propose transaction. Not reachable from Activity',
          'proposal-queued':
            'Vault account → Review → Propose transaction (queued). Not reachable from Activity',
          'proposal-btc':
            'Bitcoin vault account → Review → Propose transaction. Not reachable from Activity',
          activity: 'Home → Activity tab; close or Done on details lands on Home',
        },
      },
    },
    c: {
      label: 'C',
      title: 'C · Activity details (#2775)',
      module: {
        meta: {
          title: 'C · Activity details (#2775)',
          summary:
            'No new screen to design: Confirm lands on the activity details screen already built in open PR #2775, drawn as the PR renders it for each send end state.',
        },
        screens: cScreens,
      },
      jobs: { activity: 'activity-opens-details' },
      kept: [ledgerRejectedKept, ...reviewsKept],
      notes: [
        'Ledger · approve, Ledger · rejected, the BTC and Stacks broadcast errors, Status unknown and Propose error are inherited: #2775 does not touch them, so C draws the same shared screens as B.',
        'The three Proposal screens are not in #2775. They extend its details components with the propose response.',
        'Landing here after Confirm, and the "Transaction sent" toast, are this variant’s proposal on top of #2775. The PR only opens the screen from an Activity row.',
        'Pending SIP-10 and sponsored sBTC are drawn from the PR’s code, not from a capture: the PR’s screenshots show confirmed transactions only.',
      ],
      flow: {
        order: detailsOrder,
        transitions: [
          ...ledgerTransitions,
          ...toHome('Back (Activity)', 'Back'),
          {
            from: 'activity',
            to: 'stx',
            trigger: 'Pending row',
            target: { text: 'Sending to', selector: 'button' },
          },
          ...conceptErrorTransitions,
        ],
        entries: {
          btc: 'Review → Confirm and send transaction (lands here with a toast; not in #2775); Activity → the row',
          stx: 'Review → Confirm and send transaction (lands here with a toast; not in #2775); Activity → the row',
          sip10: 'Review → Confirm (lands here with a toast; not in #2775); Activity → the row',
          'sbtc-sponsored':
            'Review → Confirm (lands here with a toast; not in #2775); Activity → the row',
          confirmed: 'Activity → the row, once confirmed; or the same screen left open (it polls)',
          failed: 'Activity → the row, once failed; or the same screen left open (it polls)',
          proposal:
            'Vault account → Review → Propose transaction. Not in #2775; not reachable from Activity',
          'proposal-queued':
            'Vault account → Review → Propose transaction (queued). Not in #2775; not reachable from Activity',
          'proposal-btc':
            'Bitcoin vault account → Review → Propose transaction. Not in #2775; not reachable from Activity',
          activity: 'Home → Activity tab; Back on details returns here',
        },
      },
    },
    d: {
      label: 'D',
      title: 'D · Details with a Status row',
      module: {
        meta: {
          title: 'D · Details with a Status row',
          summary:
            'F’s plain-row sibling: the same screen, rows and footer, with the status as the first details row instead of a banner. Review turns into details in place on Confirm; Increase fee and Cancel transaction sit in the footer while pending.',
        },
        screens: dScreens,
      },
      jobs: { activity: 'activity-opens-details' },
      notes: detailsNotes,
      flow: { order: continuumOrder, transitions: rowDetailsTransitions, entries: detailsEntries },
    },
    e: {
      label: 'E',
      title: 'E · Actions under status (not chosen)',
      module: {
        meta: {
          title: 'E · Actions under status (not chosen)',
          summary:
            'Not chosen, kept for comparison: the designer picked D. The same screen as D. Increase fee and Cancel transaction are a compact pair directly under the Status row, next to the state they act on, and the footer is empty.',
        },
        screens: eScreens,
      },
      jobs: { activity: 'activity-opens-details' },
      notes: detailsNotes,
      flow: { order: continuumOrder, transitions: rowDetailsTransitions, entries: detailsEntries },
    },
    f: {
      label: 'F',
      title: 'F · Details with status banner',
      defaultScreen: 'flow',
      module: {
        meta: {
          title: 'F · Details with status banner',
          summary:
            'The chosen direction. Review turns into transaction details in place on Confirm, with a status banner under the amount: striped and moving while pending, green once confirmed. The prototype screen walks a send from Home to Done for STX and BTC, and opens details from Activity and token details.',
        },
        screens: fScreens,
      },
      jobs: { activity: 'activity-opens-details' },
      notes: [
        'Two views. Screens is the grid of screens this work changes, one group per screen with its states; Full flow adds the shipped screens a walk passes through, tagged Context. Prototype walks a flow inside the frame: pick a flow on the left, then Play, or click through by hand.',
        'The prototype covers vault accounts: the account name on Home opens Select account, Treasury (Stacks) and Treasury BTC are vaults Account 1 signs for, and a send from one is a proposal. The switcher and the vault icon are recreated from origin/dev at 255b7b324 (#3096).',
        'In the prototype a sent transaction confirms after a moment, so pending turns into confirmed while you watch. Add ?live=0 to the URL to hold it on pending.',
        'Ledger is part of the walk: Send STX with Ledger, Send BTC with Ledger and Propose STX with Ledger. Confirm opens the Ledger sheet over Review. The simulated device under the frame stands in for the real one and is not part of the design: its Approve and Reject buttons answer for it. Approve shows Approved, then the sheet closes on the Sending screen. Reject shows the rejected sheet, and Close returns to Review.',
        'Proposed, not shipped: a BTC send with a Ledger signs on Confirm, like STX. Shipped signs at the fee choice, before Review, so the user approves on the device and is then asked to confirm again. Engineering needs to confirm the move is feasible.',
        'Home, the Transfer sheet, choose asset, the send forms, the BTC fee choice and token details are the shipped screens, recreated from the extension source with fixture values. Nothing on them is a proposal.',
        ...detailsNotes,
        'The footer’s solid button is always the next step: Done after a send, View in Multisig after a proposal. Other actions are outline or in Options. After Confirm the header exit is a close X; opened from Activity or token details the screen keeps Back.',
        'Everything but the status, the header exit and the footer after Confirm is variant D: the Reviews, the rows, the Ledger and error screens.',
        'STX pending, taking long is drawn here only. The extension has no such signal today.',
      ],
      flow: {
        order: flowOrder,
        sections: flowSections,
        transitions: closeExitTransitions,
        entries: { ...detailsEntries, ...flowEntries },
      },
      modes: flowModes,
    },
  },
  screens: {
    flow: {
      label: 'Prototype · send, start to finish',
      job: 'send-flow',
      notInToday: flowNotCaptured,
      prototype: {
        note: 'Click through inside the frame. Proposing from a vault adds no Activity row: the extension shows a proposal there only once it is broadcast.',
      },
    },
    'address-layout-a': { ...addressLayout, label: 'Address layout A · Today’s F' },
    'address-layout-b': { ...addressLayout, label: 'Address layout B · Counterparty stacked' },
    'address-layout-c': { ...addressLayout, label: 'Address layout C · Parties block' },
    'address-layout-d': { ...addressLayout, label: 'Address layout D · Everything in the table' },
    accounts: {
      label: 'Select account',
      job: 'select-account',
      notInToday: flowNotCaptured,
      prototype: {},
    },
    'vault-home': {
      label: 'Vault Home · Treasury',
      job: 'vault-home',
      notInToday: flowNotCaptured,
      prototype: {},
    },
    'vault-form-stx': {
      label: 'Vault STX send form',
      job: 'send-form-vault',
      notInToday: flowNotCaptured,
      prototype: {},
    },
    'review-vault-btc': {
      label: 'Vault BTC Review, before Propose',
      job: 'review-vault-btc',
      notInToday:
        'Shipped as the "Review" page of a Bitcoin vault (btc-propose-confirmation.tsx); not among this area’s captured steps.',
    },
    home: { label: 'Home · Tokens', job: 'home', notInToday: flowNotCaptured, prototype: {} },
    transfer: {
      label: 'Transfer sheet',
      job: 'transfer',
      notInToday: flowNotCaptured,
      prototype: {},
    },
    'choose-asset': {
      label: 'Choose asset to send',
      job: 'choose-asset',
      notInToday: flowNotCaptured,
      prototype: {},
    },
    'form-stx': {
      label: 'STX send form',
      job: 'send-form',
      notInToday: flowNotCaptured,
      prototype: {},
    },
    'form-btc': {
      label: 'BTC send form',
      job: 'send-form-btc',
      notInToday: flowNotCaptured,
      prototype: {},
    },
    'fee-btc': {
      label: 'BTC fee choice',
      job: 'fee-choice-btc',
      notInToday: flowNotCaptured,
      prototype: {},
    },
    'token-stx': {
      label: 'Token details · Stacks',
      job: 'token-details',
      notInToday: flowNotCaptured,
      prototype: {},
    },
    'token-btc': {
      label: 'Token details · Bitcoin',
      job: 'token-details-btc',
      notInToday: flowNotCaptured,
      prototype: {},
    },
    'btc-confirmed': { label: 'BTC confirmed', job: 'sent-btc-confirmed' },
    'btc-confirmed-after-send': {
      label: 'BTC confirmed, still on the screen after sending',
      job: 'sent-btc-confirmed',
    },
    'confirmed-after-send': {
      label: 'STX confirmed, still on the screen after sending',
      job: 'sent-confirmed',
    },
    'stx-stuck': {
      label: 'STX pending, taking long',
      job: 'pending-taking-long',
      notInToday:
        'The extension has no "taking long" state: a pending transaction looks the same however long it has been pending.',
    },
    review: { label: 'Review, before Confirm', job: 'review' },
    'review-btc': { label: 'BTC Review, before Confirm', job: 'review-btc' },
    'review-vault': { label: 'Vault Review, before Propose', job: 'review-vault' },
    btc: { label: 'BTC sent', job: 'sent-btc' },
    stx: { label: 'STX sent, with memo', job: 'sent-stx' },
    sip10: { label: 'SIP-10 sent', job: 'sent-sip10' },
    'sbtc-sponsored': { label: 'sBTC sent, fee in sBTC', job: 'sent-sbtc-sponsored' },
    ledger: { label: 'Ledger sheet over Review · approve', job: 'ledger-approve' },
    'ledger-rejected': { label: 'Ledger sheet over Review · rejected', job: 'ledger-rejected' },
    confirmed: { label: 'STX confirmed', job: 'sent-confirmed' },
    failed: { label: 'STX failed on chain', job: 'sent-failed' },
    'error-btc': { label: 'BTC broadcast error', job: 'error-btc' },
    'error-stx': { label: 'Stacks broadcast error', job: 'error-stx' },
    'status-unknown': { label: 'Status unknown', job: 'status-unknown' },
    proposal: { label: 'Proposal submitted', job: 'proposal-submitted' },
    'proposal-queued': { label: 'Proposal submitted · queued', job: 'proposal-queued' },
    'proposal-btc': { label: 'BTC proposal submitted', job: 'proposal-btc' },
    'proposal-error': { label: 'Propose error', job: 'proposal-error' },
    activity: { label: 'Home · Activity', job: 'activity' },
    swap: {
      label: 'Swap, confirmed',
      job: 'swap-details',
      notInToday:
        'Today a swap row on Activity opens the block explorer in a new tab. There is no details screen.',
    },
  },
  today: {
    flows: [
      {
        id: 'send',
        label: 'Send from a standard account',
        caption: 'Review → Confirm (Ledger: approve on the device) → Sent',
        startAt: 1,
        steps: [
          step('review', 'Review · STX', ['review']),
          step('review-btc', 'Review · BTC', ['review-btc']),
          step('ledger-approve', 'Ledger · approve', ['ledger-approve'], {
            kept: 'unchanged in every variant',
          }),
          step('ledger-rejected', 'Ledger · rejected', ['ledger-rejected']),
          step('sent-btc', 'Sent · BTC', ['sent-btc']),
          step('sent-stx', 'Sent · STX', ['sent-stx', 'sent-confirmed', 'sent-failed'], {
            note: 'One screen; the Status badge changes while it is open',
          }),
          step('sent-sip10', 'Sent · SIP-10', ['sent-sip10']),
          step('sent-sbtc-sponsored', 'Sent · sBTC, fee in sBTC', ['sent-sbtc-sponsored']),
        ],
      },
      {
        id: 'errors',
        label: 'When sending fails',
        caption: 'BTC: a page with no way out. Stacks: a sheet over the form',
        startAt: 9,
        steps: [
          step('error-btc', 'BTC broadcast error', ['error-btc']),
          step('error-stx', 'Stacks broadcast error', ['error-stx']),
          step('status-unknown', 'Transaction status unknown', ['status-unknown']),
        ],
      },
      {
        id: 'vault',
        label: 'Propose from a vault account',
        caption: 'Review → Propose transaction → Proposal submitted',
        startAt: 12,
        steps: [
          step('review-vault', 'Review · vault account', ['review-vault']),
          step(
            'proposal-submitted',
            'Proposal submitted',
            ['proposal-submitted', 'proposal-queued', 'proposal-btc'],
            { note: 'Status reads "Awaiting co-signers" even when queued' }
          ),
          step('proposal-error', 'Propose error', ['proposal-error']),
        ],
      },
      {
        id: 'activity',
        label: 'Afterwards',
        caption: 'Home → Activity; a row opens the block explorer in a new tab',
        startAt: 15,
        steps: [step('home-activity', 'Home · Activity', ['activity', 'activity-opens-details'])],
      },
    ],
    image: captureUrl,
  },
  concepts: {
    today: {
      title: 'Current flow',
      builtFrom: ['FramePage', 'ReviewRow', 'AmountDisplay', 'Badge', 'ListItemBox', 'SheetHeader'],
      bet: {
        text: 'Each route built its own end screen: /sent/btc/:txId, /sent/:symbol/:txid and /sent/proposal share a wax seal and little else.',
        source: 'brief #3052',
      },
      why: [
        {
          text: 'BTC has no Status row and its Fee row is the rate (12 sats/vB), not an amount. Its data lives in location state, so a reload fails.',
          source: 'baseline btc-sent-summary.tsx L67-92',
        },
        {
          text: 'STX shows Status, Total spend, Sending, Fee, Memo and Nonce with fiat; a regular SIP-10 only Status, Fee, Memo and Nonce, with no fiat.',
          source: 'baseline stacks-chain-tx-summary.tsx L55-62',
        },
        {
          text: 'A failed transaction reads as the raw API status, capitalised: "Abort by response".',
          source: 'baseline tx-status-badge.tsx L33-34',
        },
        {
          text: 'The footer is two solid buttons, View details and Copy ID. Neither returns Home; only the header close does.',
          source: 'baseline summary-footer.tsx L13-16',
        },
        {
          text: 'Proposal submitted ends at Done: a fixed "Awaiting co-signers", an ID truncated to 6 + 6, no link and no copy.',
          source: 'baseline proposal-sent-summary.tsx L55-86',
        },
        {
          text: 'A BTC error is a page with no header and no buttons. A Stacks error is a sheet whose Close lands on the form. Nothing offers a retry.',
          source: 'baseline broadcast-error.tsx L29-44',
        },
        {
          text: 'There is no transaction details screen on dev (one exists in open PR #2775): an Activity row opens the block explorer in a new tab.',
          source: 'baseline activity-row.tsx L54-73',
        },
      ],
      tradeOff: {
        text: 'Once the summary is closed, the extension has no screen that shows these facts again.',
        source: 'our read',
      },
      openQuestions: [],
    },
    a: {
      title: 'A · One Sent summary',
      builtFrom: ['FramePage', 'AmountDisplay', 'ReviewRow', 'CopyRow', 'FeeRow', 'HandOff'],
      bet: {
        text: 'Axis: a dedicated end screen stays. One layout and one row order for all three routes; a fact an asset lacks is left out, never moved.',
        source: 'brief #3052',
      },
      why: [
        {
          text: 'A short sent state that links onward is the common shipped pattern: Phantom shows "Sent!" with a View transaction link.',
          source: 'inspiration',
        },
        {
          text: 'Status on every asset, BTC included, and it leads the facts so it is read without scrolling at 600px.',
          source: 'baseline btc-sent-summary.tsx L86-92',
        },
        {
          text: 'A failed send says "Failed", with the raw reason as supporting text.',
          source: 'baseline tx-status-badge.tsx L33-34',
        },
        {
          text: 'SIP-10 gets Sending and Total spend like STX, and the sponsored sBTC send keeps the Review\'s "Sponsored" marker on its Fee row.',
          source: 'baseline sponsored-fee-badge.tsx L5-7',
        },
        {
          text: 'One solid Done returns Home, as #3052 requires, beside an outline View in explorer. Copy ID moves from the footer to the Transaction ID row.',
          source: 'brief #3052',
        },
        {
          text: 'Proposal submitted is the same layout with the status the coordinator returned, a full copyable ID, View in Multisig and a copy-link action.',
          source: 'brief #2998',
        },
        {
          text: 'Errors become one page with a header, a way back to review and Close. Status unknown points to Activity, since retrying could send twice.',
          source: 'baseline broadcast-error-dialog.tsx L57-61',
        },
      ],
      tradeOff: {
        text: 'Confirmed and Failed are this screen only while it stays open. Once closed there is no way back to these facts except the block explorer, and the pending actions stay behind the Activity row menu.',
        source: 'our read',
      },
      openQuestions: [
        {
          text: 'A or B: keep a dedicated Sent screen, or land on transaction details?',
          source: 'our read',
        },
        {
          text: 'Ship the #2998 link on today’s layout first, or with this layout?',
          source: 'brief #3052',
        },
        {
          text: 'Link label: "View in Multisig" or "Open in web app"?',
          source: 'brief #2998',
        },
        {
          text: 'Copy link is an icon beside the link because two labelled buttons do not fit at 390px. Is that enough for the action #2998 settled on?',
          source: 'our read',
        },
        {
          text: '"Awaiting co-signers" (extension) or "Collecting signatures" (web) for a pending proposal?',
          source: 'baseline transaction-status.ts L12',
        },
        {
          text: 'BTC errors: the transaction was signed at fee selection. Does Back to review resend the same signed transaction, or must it be rebuilt?',
          source: 'baseline broadcast-error.tsx L29-44',
        },
        {
          text: 'The wax seal is gone so Status fits above the fold. Keep a smaller success mark?',
          source: 'our read',
        },
      ],
    },
    b: {
      title: 'B · Land on transaction details',
      builtFrom: ['FramePage', 'SectionHeader', 'ReviewRow', 'CopyRow', 'InlineToast', 'HandOff'],
      bet: {
        text: 'Axis: no dedicated end screen. After Confirm the user lands on transaction details, the same screen an Activity row opens.',
        source: 'our read',
      },
      why: [
        {
          text: 'One screen for pending, confirmed and failed, reachable again from Activity. Today a row opens the block explorer in a new tab.',
          source: 'baseline activity-row.tsx L54-73',
        },
        {
          text: 'Increase fee and Cancel transaction sit on the transaction they act on, instead of a menu on the Activity row.',
          source: 'baseline activity-row-actions.tsx L15-18',
        },
        {
          text: 'A sponsored send shows the shipped reason its fee cannot be increased, instead of offering the action and failing with a toast.',
          source: 'baseline use-stacks-transaction-action.ts L73-78',
        },
        {
          text: "Field names follow the web app's activity detail: To, From, Amount, Fee, Memo, Nonce, Broadcast date, Network, Transaction ID.",
          source: 'baseline vault-activity-detail.tsx L148-216',
        },
        {
          text: 'A proposal lands on Proposal details in the same layout, honest about being a snapshot: status and signatures "when submitted", no pending actions, the hand-off as the next step.',
          source: 'brief #2998',
        },
      ],
      tradeOff: {
        text: 'Needs a new route plus data to seed it before the activity feed catches up. A proposal’s details cannot be reopened: proposals are not listed in Activity (#3000), so a vault account’s Activity does not change.',
        source: 'our read',
      },
      openQuestions: [
        {
          text: 'No shipped product on the reference board lands on the transaction detail right after a send. Phantom shows "Sent!" and links to it; Rainbow and MetaMask return to Activity with a pending row. Is landing on details worth being the exception?',
          source: 'inspiration',
        },
        {
          text: 'A or B: keep a dedicated Sent screen, or land on transaction details?',
          source: 'our read',
        },
        {
          text: 'Should Done stay if B wins? #3052 says Done returns Home; from Activity the screen has only Back.',
          source: 'brief #3052',
        },
        {
          text: 'Seeding: BTC summary data lives only in location state. What persists it until the feed returns the transaction?',
          source: 'baseline btc-sent-summary.tsx L21-48',
        },
        {
          text: 'Should the row appear in Activity optimistically? The feed polls every 15s, so a just-sent transaction can be missing for a few seconds.',
          source: 'our read',
        },
        {
          text: 'Can a sponsored send be cancelled? Only the fee increase is refused today.',
          source: 'baseline use-stacks-transaction-action.ts L73-78',
        },
        {
          text: 'Failed: can the screen say whether funds moved and whether the fee was paid? Needs a check per status.',
          source: 'our read',
        },
        {
          text: 'Proposal details has no Done; the hand-off is its solid action and close returns Home. Right call?',
          source: 'our read',
        },
      ],
    },
    c: {
      title: 'C · Activity details (#2775)',
      builtFrom: [
        'DetailsScreen',
        'DetailsSection',
        'DetailsRow',
        'DetailsCopyValue',
        'DetailsPillButton',
        'InlineToast',
        'HandOff',
      ],
      bet: {
        text: 'Axis: no dedicated end screen, and no new details screen either. Confirm lands on the activity details screen already built in open PR #2775, drawn here as the PR renders it.',
        source: 'baseline #2775 activity-details.layout.tsx L179-240',
      },
      why: [
        {
          text: 'The screen is built: a /activity/:chain/:txid route with a hero, "Transaction details" rows and "Balance changes", and every Activity row opens it instead of the block explorer.',
          source: 'baseline #2775 activity-row.tsx L57-61',
        },
        {
          text: 'It survives a reload. The item is read by chain and txid from the URL, seeded from the cached feed and refetched every 15s while pending, so the open screen moves to confirmed or failed by itself.',
          source: 'baseline #2775 blockchain-activity.query.ts L79-101',
        },
        {
          text: 'Pending actions are pills in the hero: Increase fee and Cancel on Stacks, Increase fee on BTC. Their sheets open with replace and return to this screen on close or cancel; a BTC fee bump reopens details for the new transaction.',
          source: 'baseline #2775 use-btc-increase-fee.ts L139-145',
        },
        {
          text: 'A transaction the API does not know yet shows a spinner, then "Transaction not found" with a View in explorer pill, while the query retries every 15s (four fetches, about 45s) and then stops.',
          source: 'baseline #2775 blockchain-activity.query.ts L95-99',
        },
        {
          text: 'Ledger, the broadcast and propose errors and Status unknown are the shared screens B draws. The PR does not touch them.',
          source: 'our read',
        },
      ],
      tradeOff: {
        text: 'It is a screen for browsing Activity, not for the moment after a send: the hero has no amount and no status word, there is no Memo, no failure reason and no Done, and a pending SIP-10 or sponsored sBTC send reads as a contract call with no amount or recipient.',
        source: 'baseline #2775 activity-details.layout.tsx L122-229',
      },
      openQuestions: [
        {
          text: 'No shipped product on the reference board lands on the transaction detail right after a send. Phantom shows "Sent!" and links to it; Rainbow and MetaMask return to Activity with a pending row. Is landing on details worth being the exception?',
          source: 'inspiration',
        },
        {
          text: 'Who rebases #2775? Last updated 21 Sep 2026, it is 148 commits behind dev and conflicts in 19 files, the details components and the route table among them.',
          source: 'our read',
        },
        {
          text: 'Nothing in the PR navigates from the send flow to details. Back is history back (Activity only after a reload), so the send has to navigate with replace or Back returns into the send flow.',
          source: 'baseline #2775 activity-details.tsx L24-34',
        },
        {
          text: 'For up to 45s after Confirm the screen can read "Transaction not found", then it stops retrying. Seed the query from the send flow’s data?',
          source: 'baseline #2775 activity-details.tsx L52-55',
        },
        {
          text: 'A pending SIP-10 send reads "TRANSFER" and a sponsored sBTC send "TRANSFER-MANY", with no amount, recipient or Balance changes. Read from the code, not captured. Classify pending transfers, or seed from the send?',
          source: 'baseline #2775 stacks-activity.utils.ts L225-238',
        },
        {
          text: 'A sponsored send still gets the Increase fee pill; the sheet then fails with the "cannot be increased" toast. Cancel would need STX the user may not hold. Hide both?',
          source: 'baseline #2775 activity-details-actions.tsx L62-67',
        },
        {
          text: 'A successful Stacks fee increase or cancel still ends on Activity with a toast, not back on details. Only the sheet’s close and cancel return here.',
          source: 'baseline #2775 use-stacks-broadcast-transaction.tsx L75-79',
        },
        {
          text: 'Vault proposals: the PR reads an on-chain item by txid, and a proposal has none. The Proposal screens here are our extension of its components. Build them, or keep Proposal submitted (A) for vault accounts?',
          source: 'baseline #2775 blockchain-activity.query.ts L79-101',
        },
        {
          text: '#3052 asks for Done returning Home. The PR’s screen has Back only and no footer. Add one for the send hand-off, or accept Back?',
          source: 'brief #3052',
        },
        {
          text: 'Is the "Transaction sent" toast enough? It is our addition and the only word that the send worked: the hero reads "SEND STX" before and after.',
          source: 'our read',
        },
        {
          text: 'The Activity row keeps its Options menu, so Increase fee and Cancel live in two places. Keep both?',
          source: 'baseline #2775 activity-row.tsx L85-90',
        },
      ],
    },
    d: {
      title: 'D · Transaction details, actions in footer',
      builtFrom: [...detailsBuiltFrom, 'PageActions'],
      bet: {
        text: 'Axis: the transaction details screen wins, built on #2775. D and E are one layout and differ only in where the pending actions sit. D puts Increase fee and Cancel transaction in the footer.',
        source: 'notes',
      },
      why: [
        {
          text: 'The designer picked D over E for the actions (in the footer, not under the status), then F over D for the status. F is this layout with a banner; D stays as its plain-row sibling.',
          source: 'notes',
        },
        {
          text: 'Footer actions are always in reach while the details scroll, and they sit where every other page puts its actions. Two outline buttons: neither finishes the screen.',
          source: 'baseline page-actions.tsx L64-82',
        },
        ...detailsWhy,
      ],
      tradeOff: {
        text: 'The footer exists only while a transaction is pending: it disappears on confirmation, and a sponsored send, a confirmed one and a failed one have none. The actions are also far from the status they act on.',
        source: 'our read',
      },
      openQuestions: [...detailsOpenQuestions],
    },
    e: {
      title: 'E · Actions under status (not chosen)',
      builtFrom: [...detailsBuiltFrom, 'Button'],
      bet: {
        text: 'Not chosen, kept for comparison: the designer picked D. Axis: the same screen as D, differing only in action placement. E puts Increase fee and Cancel transaction as a compact pair directly under the Status row, and has no footer.',
        source: 'notes',
      },
      why: [
        {
          text: 'The actions sit next to the state they act on, as MetaMask, Zerion and BlueWallet place Speed up and Cancel with the pending status, and as the PR’s own pills sit in the hero. Here they sit under the Status row.',
          source: 'inspiration',
        },
        ...detailsWhy,
      ],
      tradeOff: {
        text: 'The pair pushes the details down by a row while pending and scrolls away with the Status row. Small outline buttons are a quieter target than footer buttons, and the page never has a footer, so nothing marks the end of the task.',
        source: 'our read',
      },
      openQuestions: [
        {
          text: 'While pending this variant has no footer at all, so a footer appears only when Done does. Is that odd, next to D where the footer is there from the start?',
          source: 'brief #3052',
        },
        ...detailsOpenQuestions,
      ],
    },
    f: {
      title: 'F · Details with status banner',
      builtFrom: [...detailsBuiltFrom, 'PageActions', 'StatusBanner'],
      bet: {
        text: 'Chosen direction. Axis: how much weight the status gets. Status is the one thing that changes on this screen, so it earns a component that can carry it: a banner under the hero in place of D’s Status row.',
        source: 'notes',
      },
      why: [
        {
          text: 'From the designer’s sketch of 4 Dec 2026: a tinted band with a thick strip along its top edge and one line whose first word is the state, in the state’s colour. Yellow and striped while pending, green once confirmed, red on failure.',
          source: 'notes',
        },
        {
          text: 'The pending strip moves: diagonal stripes travelling at a constant, slow pace, so "still in progress" is visible without reading. Confirmed and failed strips are solid and still.',
          source: 'notes',
        },
        {
          text: 'The banner has room for guidance the row has not: "Your transaction is taking a while. Increase fee for faster confirmation", the BTC arrival estimate, the failure reason, the sponsored-fee reason.',
          source: 'notes',
        },
        {
          text: 'The line states the date ("Pending since", "Confirmed on", "Failed on"), so the Date row is dropped here. The explorer link sits at the right of that line as "Explorer".',
          source: 'our read',
        },
        {
          text: 'It enters on Confirm the way D’s Status row does: it expands in under the hero while the rows are pushed down.',
          source: 'our read',
        },
        {
          text: 'A proposal gets the pending colours with the stripes travelling three times slower than a pending transaction, and the hand-off sentence inside the band: it reads as waiting on others, not as processing. The extension still cannot see a proposal’s progress.',
          source: 'our read',
        },
        {
          text: 'Callout cannot carry it: it has no strip, its body is fixed at caption.01 and it reserves an icon column. The banner is composed in the area and proposed as a ui component.',
          source: 'baseline callout.web.tsx L14-35',
        },
        ...fWhy,
      ],
      tradeOff: {
        text: 'More emphasis and room for guidance, against more height (57px, or 77px with a second line, where D’s row takes 40px), colour and constant motion on a screen that is otherwise quiet, and a new component to build and maintain. With the hero icon’s indicator it also says the status twice.',
        source: 'our read',
      },
      openQuestions: [
        {
          text: '"Pending" (the sketch, drawn) or the shipped "In mempool"?',
          source: 'baseline tx-status-badge.tsx L24',
        },
        {
          text: 'What makes a transaction "taking long"? Nothing in the extension measures it today: no threshold, no stale flag on a pending transaction. A time since broadcast, a number of blocks, or a fee below the current estimate?',
          source: 'our read',
        },
        {
          text: 'On the taking-long screen "Increase fee" is in two places, the banner link and the Options menu. Keep both?',
          source: 'our read',
        },
        {
          text: 'Explorer link: at the right of the banner’s first line as "Explorer" (drawn; it fits in every state at 390px), or with the Transaction ID?',
          source: 'our read',
        },
        {
          text: 'Does the banner replace the status indicator on the hero icon, or keep both (drawn: both)?',
          source: 'our read',
        },
        {
          text: 'The coloured word needs 4.5:1 on the band. Red has no mid-strength text token, so "Failed" uses red.text-primary, which reads as dark maroon in light mode. Add a red text token like green.text-secondary?',
          source: 'baseline colors.ts L86-90',
        },
        {
          text: 'The band uses the pale *.background-primary tokens, as the sketch shows. Callout uses *.background-secondary, which is much stronger in light mode. Which should a status banner use?',
          source: 'baseline callout.web.tsx L19-30',
        },
        ...fOpenQuestions,
      ],
    },
  },
  journey: [
    {
      label: 'Brief',
      lines: [
        '#3052: one layout for /sent/btc/:txId, /sent/:symbol/:txid and /sent/proposal; Done returns Home.',
        '#2998: Proposal submitted links to the proposal in the web app, with a copy-link action.',
      ],
    },
    {
      label: 'Today',
      lines: [
        'Recreated from the extension source at edefd20e5. No captures are hosted, so today steps read "Not captured".',
      ],
    },
    {
      label: 'The choice',
      lines: [
        'A keeps a dedicated end screen. B routes Confirm to a transaction details screen that Activity also opens.',
        'The Ledger step and the error screens are the same in A, B and C.',
        'C takes B’s route with the screen an engineer already built: the extension has no details screen on dev; one exists in open PR #2775 (feat/activity-list-details-screen, head b8a6ad789).',
      ],
    },
    {
      label: 'Inspiration',
      lines: [
        'From the designer’s reference board: a short sent state that links onward (Phantom) or a return to Activity with a pending row (Rainbow, MetaMask) is what ships. None lands on the detail.',
        'Pending details put the status and its Speed up and Cancel actions in one block at the top (MetaMask, Zerion, BlueWallet). B takes that block.',
      ],
    },
    {
      label: 'Round 2',
      lines: [
        'The designer’s review: the details approach is the one to pursue, with the amount on top and a title that carries the state.',
        'D and E are #2775’s screen with those changes. They differ only in where Increase fee and Cancel transaction sit: the footer (D) or under the status (E).',
        'Settled in both: View in explorer is a row, the proposal hand-off is two footer buttons, Ledger · rejected has Close in the sheet footer, and sections are divided by a hairline.',
        'A swap screen joins the area so the details screen is checked against an activity with two assets.',
      ],
    },
    {
      label: 'Round 3',
      lines: [
        'The stateful title moves into the header, the hero is the icon, the amount and its fiat value, and the amount to fiat gap is tighter.',
        'Status becomes the first details row with the shipped badge; the "Transaction details" label and both arrival toasts are gone.',
        'E’s pair moves from under the hero to under the Status row.',
        'The shipped Review joins the flow as the first screen of every variant, unchanged, so the step before the end state is visible.',
      ],
    },
    {
      label: 'Round 4',
      lines: [
        'Scope confirmed: the in-wallet send flow. Review and details should lead into each other.',
        'In D and E the three Reviews (STX, BTC, vault) are redrawn on the details layout: title in the header, the same hero, a hairline, the same rows. Each sits directly before the screen it leads to.',
        'On Confirm the hero does not move: the title changes, the icon gains its indicator and Status appears as the first row.',
        'The proposal screen drops its "When submitted" block for the same Status-first rows, so it follows its Review like a transaction does. Today, A, B and C keep the shipped Reviews.',
      ],
    },
    {
      label: 'Round 5',
      lines: [
        'D is chosen: the pending actions sit in the footer. E stays for comparison.',
        'Status is plain text with an indicator, with View in explorer in its second line. IDs are shown in full, and copy icons are woven into the text.',
        'The hairline under the hero is gone, and the swap hero shows the received token bigger.',
        'Pressing Confirm on a Review now plays the change to details in place.',
      ],
    },
    {
      label: 'Round 6',
      lines: [
        'A more emphasised status, tried as its own variant: F is D with the Status row replaced by a status banner from the designer’s sketch.',
        'The banner is a tinted band with a strip on top; the pending strip’s stripes move. It also has a "taking long" state, drawn on a new screen.',
        'D is unchanged and stays the default; E stays as it is.',
      ],
    },
    {
      label: 'Round 7',
      lines: [
        'F’s strip is 4px, and second lines everywhere sit as close as the From row’s two lines.',
        'Transaction ID and Proposal ID are stacked: label, then the full ID across the page.',
        'The exchange callout is a callout again, neutral, above the hero; it collapses on Confirm and the hero rises with it.',
        'The footer depends on the entry: Done once a just-sent transaction settles, no footer when opened from Activity. A new screen shows it, and ?live=1 plays pending turning into confirmed.',
      ],
    },
    {
      label: 'Round 8',
      lines: [
        'F is the chosen direction: it leads the navigator, and the earlier explorations fold under Other explorations.',
        'F gets a walkable prototype: Home → Transfer → Send → asset → form → Review → Confirm → details → Done, for STX and BTC, with no typing.',
        'The prototype also walks a vault: Select account with #3096’s vault rows, vault Home, the propose Reviews for STX and BTC, and the proposal details they turn into. A second STX proposal in one walk comes back queued.',
        'Details open from every real entry: after a send, from a Home · Activity row and from a token details row. Back returns to where the screen was opened from.',
        'The shipped screens around the send are recreated from the extension source: Home · Tokens, the Transfer sheet, choose asset, both send forms, the BTC fee choice and token details.',
      ],
    },
  ],
  references: {
    byVariant: {
      today: [],
      a: [
        {
          references: [
            {
              app: 'Leather web app · transaction status',
              took: 'Status words (Queued, Failed, Confirmed) and "n of m signed" → the Status row',
              screens: ['proposal', 'proposal-queued', 'proposal-btc', 'failed'],
            },
          ],
        },
        {
          label: 'Reference board',
          references: [
            {
              app: 'Phantom (iOS, ideas only)',
              took: '"Sent!" state with a View transaction link, a short sent moment that links onward → the Sent summary with View in explorer',
              screens: ['btc', 'stx', 'sip10', 'sbtc-sponsored'],
            },
            {
              app: 'PayPal (iOS, avoided)',
              took: 'A headline and Done only, which hides fee, ID and pending → A keeps Status, Fee and Transaction ID',
              screens: ['btc', 'stx', 'sip10', 'sbtc-sponsored'],
            },
            {
              app: 'Bitcoin Design Guide (mobile reference, ideas only)',
              took: 'An error that says funds stayed and offers next steps → the Not sent screens with Back to review',
              screens: ['error-btc', 'error-stx', 'proposal-error'],
            },
          ],
        },
      ],
      b: [
        {
          references: [
            {
              app: 'Leather web app · VaultActivityDetail',
              took: 'Field vocabulary and order (To, Memo, Fee, Nonce, Broadcast date, Network, Transaction ID) → the details groups',
              screens: ['btc', 'stx', 'sip10', 'sbtc-sponsored', 'confirmed', 'failed', 'proposal'],
            },
          ],
        },
        {
          label: 'Reference board',
          references: [
            {
              app: 'MetaMask mobile (iOS, ideas only)',
              took: 'A status card with a time estimate and Cancel / Speed up inside it, at the top of the pending detail → the status block',
              screens: ['btc', 'stx', 'sip10', 'sbtc-sponsored'],
            },
            {
              app: 'Zerion (extension)',
              took: 'A compact pending detail with explorer and hash as inline actions → the status block above a copyable Transaction ID row',
              screens: ['btc', 'stx', 'sip10'],
            },
            {
              app: 'BlueWallet (iOS, ideas only)',
              took: 'One status card that changes by state above a quiet details list → the same block for pending, confirmed and failed',
              screens: ['stx', 'confirmed', 'failed'],
            },
            {
              app: 'Rainbow (extension)',
              took: 'Pending shown as a row in Activity after a send → the pending Activity row that opens details',
              screens: ['activity'],
            },
            {
              app: 'Safe and Squads (web)',
              took: 'A count against the threshold as the proposal status → "0 of 2 signed when submitted" as the Status caption',
              screens: ['proposal', 'proposal-queued', 'proposal-btc'],
            },
          ],
        },
      ],
      c: [
        {
          label: 'Open PR #2775',
          references: [
            {
              app: `leather-io/mono #2775 · Activity details (${pr2775})`,
              image: pr2775Details,
              took: 'The whole screen, type for type: header, hero, pending pills, View in explorer, "Transaction details" rows, "Balance changes" → every details screen in C',
              screens: ['btc', 'stx', 'sip10', 'sbtc-sponsored', 'confirmed', 'failed'],
            },
            {
              app: `leather-io/mono #2775 · Activity list (${pr2775})`,
              image: pr2775Row,
              wide: true,
              took: 'Rows open details instead of the block explorer and keep their row action → Home · Activity',
              screens: ['activity'],
            },
            {
              app: `leather-io/mono #2775 · details components (${pr2775})`,
              took: 'DetailsScreen, DetailsSection, DetailsRow and DetailsCopyValue, fed by the propose response → the Proposal screens, which are not in the PR',
              screens: ['proposal', 'proposal-queued', 'proposal-btc'],
            },
          ],
        },
        {
          label: 'Reference board',
          references: [
            {
              app: 'Rainbow (extension)',
              took: 'Pending shown as a row in Activity after a send → the pending Activity row that opens details',
              screens: ['activity'],
            },
          ],
        },
      ],
      d: detailsReferences,
      e: detailsReferences,
      f: [
        {
          label: 'Designer’s sketch',
          references: [
            {
              app: 'Fab’s status banner sketch, 4 Dec 2026',
              took: 'Four banners (pending, confirmed, pending and taking long, failed): a tinted band, a thick top strip (striped while pending), one line with a coloured first word → the status banner, with the same four states plus a still one for proposals',
              screens: [
                'stx',
                'stx-stuck',
                'confirmed',
                'failed',
                'btc',
                'sip10',
                'sbtc-sponsored',
                'swap',
                'proposal',
                'proposal-queued',
                'proposal-btc',
              ],
            },
          ],
        },
        {
          label: 'Shipped extension',
          references: [
            {
              app: 'Leather ui · Callout',
              took: 'Edge to edge at the top of its region, with its text on the page gutter → the banner’s placement and alignment. It could not carry the strip or the coloured line',
              screens: ['stx', 'confirmed', 'failed'],
            },
          ],
        },
        ...detailsReferences,
      ],
    },
  },
  assumptions: [
    'The worktree is 11 commits behind origin/dev. The vault account screens (Select account, the vault icon, vault Home) were recreated from origin/dev at 255b7b324 (#3096), read with git show, not from the worktree’s extension source.',
    'No implementation of #2998 exists on dev or on an origin branch (checked 10 Dec 2026): the shipped Proposal submitted summary has no link to the web app. The footer’s Copy link and View in Multisig, and their URL, remain this area’s proposal.',
    'Queued: the walk returns "queued" for a second STX proposal while the first is open. That follows the web app’s copy ("Queued behind an active transaction"); the coordinator’s exact rule was not verified, and BTC proposals always come back pending here.',
    'Fixture data is made up: amounts, addresses, IDs, dates, error payloads and the sample rates (1 STX ≈ $0.75, 1 BTC ≈ $65,000, 1 USDCx ≈ $1).',
    'No hosted captures of today exist. Today is recreated from the source; its spacing reuses measurements a prior exploration checked against real 390×600 captures.',
    'Dapp-initiated sends show no summary: the approver button turns "Submitted" or "Signed" and the window closes. Out of scope, not drawn.',
    'Deep link: the proposal link depends on #2999 (proposed shape /multisig?tx=<id>&network=<network>). Until it ships the link lands on /multisig.',
    '#2998’s acceptance line still says https://app.leather.io/multisig; dev moved LEATHER_APP_URL to https://leather.io (#3014), so links here read https://leather.io/multisig.',
    'The "n of m signed" count right after proposing is unconfirmed. The proposer signs a commitment, not the transaction, so it likely reads 0 of m.',
    'B needs a new details route plus data seeding: the screen is drawn from the send flow’s own data until the activity feed returns the transaction.',
    'Fiat on the SIP-10 and sponsored sBTC screens assumes a rate is available; today those summaries pass no fiat value.',
    'The failed example uses abort_by_response, as briefed. "Failed" is the label for every failed status; no copy here claims what happened to funds or the fee.',
    'docs.stacks.co does not state whether a failed (aborted) Stacks transaction still pays its fee, or what a dropped one costs (checked 3 Dec 2026). The failed screens make no claim about funds or fee; confirm with engineering before writing that copy.',
    'Review, the fee editor, and the Increase fee and Cancel sheets are not drawn; Back to review and the pending actions have no target in this area.',
    '#2998 also adds an entry to the vault account menu. It is not drawn here.',
    'C is read from PR #2775 at head b8a6ad789 and its three screenshots, which show confirmed transactions only. Pending, failed, sponsored and SIP-10 states are derived from the PR’s code; the block height and the contract IDs on those screens are fixture values.',
    'Scope: the in-wallet send flow only (Home → Send → form → Review → Confirm). The dapp approval window, where an app asks the wallet to send, is a different surface and stays with #2741.',
    'Today, A, B and C draw the three shipped Reviews (STX, BTC, vault STX), recreated from the source. D and E redraw them. The BTC fee choice that precedes the BTC Review, where the transaction is signed, is drawn in variant F only. The Taproot spend-source rows and callout on the BTC Review are not drawn either.',
    'Variant F’s "taking long" state is hypothetical: the extension has no signal for it. Dates in the banner use the fixtures’ date format.',
    'How Ledger appears: there are no Ledger screens to navigate to. Confirming with a Ledger account opens one sheet over the screen you are on (Review for STX and SIP-10; the fee choice for BTC). In the popup that sheet is as tall as the window, so it hides the screen under it; in a full tab it is a dialog over the page. It steps through connect, checking the app version, Connected, verify on the device and Approved, then closes and the flow continues. Rejecting on the device shows "The operation on device was rejected" with Close, which returns to the screen underneath.',
    'The swap fixture is made up: 1,000 STX for 0.0115 sBTC via Bitflow at the sample rates, with a made-up contract, function and block. Home · Activity does not draw the swap row that opens it.',
    'D and E draw pending SIP-10 and sponsored sBTC sends as sends. On #2775 today they render as contract calls (variant c), so the PR needs its classifier fixed or the screen seeded from the send.',
    'Vault accounts cannot use sBTC fee sponsorship, so there is no sponsored proposal. Vault plus Ledger signs the commitment on the device and lands on the same proposal screens.',
  ],
  flow: { order: sendOrder, transitions: todayTransitions, entries },
};
