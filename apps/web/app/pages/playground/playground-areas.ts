// Registry of playground areas. Each area contributes exactly two things in
// its own PR: a folder under areas/, and one entry here — so parallel area
// PRs only ever conflict on single adjacent lines.
//
// Lifecycle ('status'):
// - 'exploration': tied to an initiative or issue. Deleted when the winning
//   variant is promoted into real app code (ideally in the promoting PR).
// - 'living': permanent reference surfaces (component galleries, token
//   sheets) that are curated, not pruned.
//
// 'appShell': opt-in. By default an area renders on a bare canvas with no app
// chrome; set appShell: true when the area should sit inside the real website
// container (nav sidebar, page padding, footer).
//
// 'section': the part of the product an area belongs to. Sections without
// areas render disabled in the dock — present to hint at where this is going.
// 'web-app' covers the rest of the website (portfolio, stacking, sBTC, …).
// Extension UI is browser-renderable web tech, so it can plausibly get
// playground areas later; mobile (Expo/React Native) can't render here and is
// deliberately absent.
export const playgroundSections = [
  { id: 'multisig', label: 'Multisig' },
  { id: 'web-app', label: 'Web App' },
  { id: 'extension', label: 'Extension' },
] as const;

export type PlaygroundSectionId = (typeof playgroundSections)[number]['id'];

export interface PlaygroundArea {
  slug: string;
  title: string;
  description: string;
  status: 'exploration' | 'living';
  section: PlaygroundSectionId;
  issue?: number;
  appShell?: boolean;
}

export const playgroundAreas: PlaygroundArea[] = [
  {
    slug: 'recipes',
    title: 'Leather recipes',
    description: 'Reusable Leather compositions with live examples.',
    status: 'living',
    section: 'extension',
  },
  {
    slug: 'receive-example',
    title: 'Receive example',
    description: 'Complete fixture-only receive flow using the Leather Design Toolkit.',
    status: 'living',
    section: 'extension',
  },
  {
    slug: 'sent-summary',
    title: 'Send flow and transaction details',
    description:
      'The extension’s in-wallet send, walkable from Home to Done for STX and BTC. F is the chosen direction: Review turns into transaction details in place on Confirm, with a status banner under the amount, and the same screen opens from Activity and token details. D is its plain-row sibling. Today, D and the earlier explorations (A, B, C and E) are kept under Other explorations.',
    status: 'exploration',
    section: 'extension',
    issue: 3052,
  },
  {
    slug: 'staking-acknowledgment',
    title: 'Staking acknowledgment',
    description: 'Review the start-staking and switch-pool acknowledgment across payout models.',
    status: 'exploration',
    section: 'web-app',
    issue: 2605,
    appShell: true,
  },
  {
    slug: 'component-gallery',
    title: 'Component gallery',
    description:
      'Every multisig view-surface and component permutation on one page, with mock data.',
    status: 'living',
    section: 'multisig',
    appShell: true,
  },
  {
    slug: 'page-gallery',
    title: 'Page gallery',
    description:
      'Every multisig page reconstructed with mock data and the real presentational components.',
    status: 'living',
    section: 'multisig',
    appShell: true,
  },
  {
    slug: 'staking-states',
    title: 'Staking states',
    description:
      'Every pox-5 staking screen stacked in journey order — discovery, the form, bring-your-own signer manager, an active position, updates — each in the states that change the design.',
    status: 'exploration',
    section: 'web-app',
    issue: 2550,
    appShell: true,
  },
  {
    slug: 'update-stake-switch',
    title: 'Update stake: switch signer manager',
    description:
      'Proposal for switching signer managers through the update-stake form: a Switch action on the pool table, a signer-manager picker in the form, and a summary card that narrates the change.',
    status: 'exploration',
    section: 'web-app',
    issue: 2643,
    appShell: true,
  },
  {
    slug: 'compliance-states',
    title: 'Compliance states',
    description:
      'Every extension screen from the compliance gate spec: the whole-app lockout and its two exits, and the send review and dApp approval when screening comes back clean, flagged or with no answer.',
    status: 'exploration',
    section: 'extension',
  },
  {
    slug: 'compliance-ui',
    title: 'Compliance UI',
    description:
      'Static handoff board of the new compliance UI: lockout, why locked, refusals, screening and no answer, every variant for extension and mobile on one page, with the copy deck and build notes.',
    status: 'exploration',
    section: 'extension',
  },
];
