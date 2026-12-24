import {
  LEATHER_APP_URL,
  SBTC_ASSET_ID_MAINNET,
  USDCX_ASSET_ID_MAINNET,
  btcAsset,
  stxAsset,
} from '@leather.io/constants';
import type { CryptoAsset, Sip10Asset } from '@leather.io/models';

// Fixture data only. Amounts, fiat values, addresses, transaction and proposal IDs,
// dates and error payloads are made up. Fiat uses sample rates (1 STX ≈ $0.75,
// 1 BTC ≈ $65,000, 1 USDCx ≈ $1), not quotes.

// Screens only variant f draws: the walkable send prototype and the shipped
// screens around it. The other variants show a placeholder for them.
const flowScreenIds = [
  'flow',
  'home',
  'transfer',
  'choose-asset',
  'form-stx',
  'form-btc',
  'fee-btc',
  'token-stx',
  'token-btc',
  'accounts',
  'vault-home',
  'vault-form-stx',
  'review-vault-btc',
  'address-layout-a',
  'address-layout-b',
  'address-layout-c',
  'address-layout-d',
] as const;

export type FlowScreenId = (typeof flowScreenIds)[number];

export const screenIds = [
  ...flowScreenIds,
  'btc-confirmed',
  'btc-confirmed-after-send',
  'review',
  'review-btc',
  'review-vault',
  'stx-stuck',
  'confirmed-after-send',
  'btc',
  'stx',
  'sip10',
  'sbtc-sponsored',
  'ledger',
  'ledger-rejected',
  'confirmed',
  'failed',
  'error-btc',
  'error-stx',
  'status-unknown',
  'proposal',
  'proposal-queued',
  'proposal-btc',
  'proposal-error',
  'activity',
  'swap',
] as const;

export type ScreenId = (typeof screenIds)[number];

export type AssetId = 'btc' | 'stx' | 'usdcx' | 'sbtc';

// The on-chain status model the extension has today: pending | success | failed.
export type ChainStatus = 'pending' | 'success' | 'failed';

export interface ProposalFacts {
  id: string;
  // What the coordinator returned in the propose response.
  status: 'pending' | 'queued';
  // signatures.length in the propose response, and the threshold the local
  // policy record holds (STX: threshold; BTC: parsed from the descriptor).
  signed: number;
  threshold: number;
  submitted: string;
}

export interface SendScenario {
  kind: 'sent' | 'proposal';
  chain: 'bitcoin' | 'stacks';
  asset: AssetId;
  amount: string;
  symbol: string;
  // Sample-rate fiat for the amount. `todayFiat` says whether today's summary
  // shows it (regular SIP-10 and sponsored sBTC summaries pass no fiat value).
  fiat?: string;
  todayFiat: boolean;
  account: { name: string; address: string };
  recipient: string;
  // Set on a received transaction: the address it came from. `account` is then
  // the receiver.
  sender?: string;
  sending: string;
  fee: string;
  feeFiat?: string;
  // BTC only: today's Fee row shows the rate, not the total.
  feeRate?: string;
  total: string;
  // Stacks only. `memo` undefined means no memo was entered.
  memo?: string;
  nonce?: string;
  // BTC only.
  arrivesIn?: string;
  sponsored?: boolean;
  status: ChainStatus;
  // Raw API status of a failed Stacks transaction.
  failureStatus?: string;
  // Pending for a long time. The extension has no such signal today; variant f
  // draws what the banner would say if it had one.
  takingLong?: boolean;
  txid?: string;
  date: string;
  network: string;
  proposal?: ProposalFacts;
}

const softwareAccount = {
  name: 'Account 1',
  address: 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7',
};
const softwareBtcAccount = {
  name: 'Account 1',
  address: 'bc1q530dz4h80kwlzywlhx2qn0k6vdtftd93c499yq',
};
const stacksVault = { name: 'Treasury', address: 'SM3VDXK3WZZSA84XXFKAFAF15NNZX32CTSG82JFQ4' };
const bitcoinVault = {
  name: 'Treasury BTC',
  address: 'bc1qwqdg6squsna38e46795at95yu9atm8azzmyvckulcc7kytlcckxswvvzej',
};

const stacksRecipient = 'SP3FBR2AGK5H9QBDH3EEN6DF8EK8JY7RX8QJ5SVTE';
const bitcoinRecipient = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
const stxTxid = '0x8f2a61c0d94e7b35a1f6c8d20e4b97a3c5d1f08e6b2a4c79d3e5f1a0b8c6d4e2';

const stx: SendScenario = {
  kind: 'sent',
  chain: 'stacks',
  asset: 'stx',
  amount: '250',
  symbol: 'STX',
  fiat: '$187.50',
  todayFiat: true,
  account: softwareAccount,
  recipient: stacksRecipient,
  sending: '250 STX',
  fee: '0.003 STX',
  feeFiat: '$0.01',
  total: '250.003 STX',
  memo: 'Invoice 2041',
  nonce: '14',
  status: 'pending',
  txid: stxTxid,
  date: 'Dec 3, 2026, 14:02',
  network: 'Stacks mainnet',
};

const stxProposal: SendScenario = {
  ...stx,
  kind: 'proposal',
  account: stacksVault,
  memo: undefined,
  nonce: undefined,
  txid: undefined,
  proposal: {
    id: '7f3c9a2e-5b1d-4e8a-9c6f-2d4b8e1a0f57',
    status: 'pending',
    signed: 0,
    threshold: 2,
    submitted: 'Dec 3, 2026, 14:02',
  },
};

export type ScenarioId =
  | 'btc'
  | 'stx'
  | 'stx-stuck'
  | 'sip10'
  | 'sbtc-sponsored'
  | 'confirmed'
  | 'btc-confirmed'
  | 'failed'
  | 'proposal'
  | 'proposal-queued'
  | 'proposal-btc';

const btc: SendScenario = {
  kind: 'sent',
  chain: 'bitcoin',
  asset: 'btc',
  amount: '0.0125',
  symbol: 'BTC',
  fiat: '$812.50',
  todayFiat: true,
  account: softwareBtcAccount,
  recipient: bitcoinRecipient,
  sending: '0.0125 BTC',
  fee: '0.00001692 BTC',
  feeFiat: '$1.10',
  feeRate: '12 sats/vB',
  total: '0.01251692 BTC',
  arrivesIn: '~10 – 20min',
  status: 'pending',
  txid: '4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b',
  date: 'Dec 3, 2026, 14:02',
  network: 'Bitcoin mainnet',
};

export const scenarios: Record<ScenarioId, SendScenario> = {
  btc,
  'btc-confirmed': { ...btc, status: 'success' },
  stx,
  sip10: {
    ...stx,
    asset: 'usdcx',
    amount: '500',
    symbol: 'USDCx',
    fiat: '$500.00',
    todayFiat: false,
    sending: '500 USDCx',
    total: '500 USDCx + 0.003 STX',
    memo: undefined,
    nonce: '15',
    txid: '0x1c7e94b2a6d05f38e9a1c4b7d2f60a85c3e9b1d47f6a2c80e5d3b9a17c4f6e20',
  },
  'sbtc-sponsored': {
    ...stx,
    asset: 'sbtc',
    amount: '0.015',
    symbol: 'sBTC',
    fiat: '$975.00',
    todayFiat: false,
    sending: '0.015 sBTC',
    fee: '0.00000085 sBTC',
    feeFiat: '$0.06',
    total: '0.01500085 sBTC',
    memo: undefined,
    nonce: '16',
    sponsored: true,
    txid: '0x63b0d8a1f47c2e95b6a3d0c8e1f72a49d5c6b3e08a1f94d7c2b5e60a3d8f1c47',
  },
  'stx-stuck': { ...stx, takingLong: true },
  confirmed: { ...stx, status: 'success' },
  failed: { ...stx, status: 'failed', failureStatus: 'abort_by_response' },
  proposal: stxProposal,
  'proposal-queued': {
    ...stxProposal,
    proposal: {
      id: 'c41e0b77-92d3-4f5a-8e21-6a0d93b7f218',
      status: 'queued',
      signed: 0,
      threshold: 2,
      submitted: 'Dec 3, 2026, 14:02',
    },
  },
  'proposal-btc': {
    kind: 'proposal',
    chain: 'bitcoin',
    asset: 'btc',
    amount: '0.0125',
    symbol: 'BTC',
    fiat: '$812.50',
    todayFiat: true,
    account: bitcoinVault,
    recipient: bitcoinRecipient,
    sending: '0.0125 BTC',
    fee: '0.00002538 BTC',
    feeFiat: '$1.65',
    feeRate: '12 sats/vB',
    total: '0.01252538 BTC',
    status: 'pending',
    date: 'Dec 3, 2026, 14:02',
    network: 'Bitcoin mainnet',
    proposal: {
      id: '2b9d47e1-63fa-4c05-b8d2-91e7a03c5f64',
      status: 'pending',
      signed: 0,
      threshold: 2,
      submitted: 'Dec 3, 2026, 14:02',
    },
  },
};

export type ErrorId = 'error-btc' | 'error-stx' | 'status-unknown' | 'proposal-error';

export interface ErrorScenario {
  chain: 'bitcoin' | 'stacks';
  mode: 'broadcast' | 'propose' | 'unknown';
  // The raw message the node or coordinator returned. Undefined for the unknown
  // outcome, where there is no response to show.
  raw?: string;
}

export const errors: Record<ErrorId, ErrorScenario> = {
  'error-btc': {
    chain: 'bitcoin',
    mode: 'broadcast',
    raw: 'sendrawtransaction RPC error: {"code":-26,"message":"min relay fee not met, 141 < 153"}',
  },
  'error-stx': { chain: 'stacks', mode: 'broadcast', raw: 'Not enough funds' },
  'status-unknown': { chain: 'stacks', mode: 'unknown' },
  'proposal-error': { chain: 'stacks', mode: 'propose', raw: 'Coordinator unavailable' },
};

// Shipped copy, shared by today and the concepts.
export const sponsoredFeeTooltip =
  'A Leather sponsor pays the STX network fee for this transaction. In return, the sBTC fee shown is included in your transfer and goes to the sponsor.';
export const sponsoredFeeLocked =
  'The fee of a sponsored transaction is paid by its sponsor and cannot be increased';

export function failureLabel(status: string) {
  const words = status.replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function signatureCount(proposal: ProposalFacts) {
  return `${proposal.signed} of ${proposal.threshold} signed`;
}

export function fiatLine(fiat: string) {
  return `~ ${fiat} USD`;
}

const multisigUrl = `${LEATHER_APP_URL}/multisig`;

// The link shape #2999 proposes (a query on /multisig the web app resolves to
// /multisig/vault/:vaultId/tx/:txId). The extension holds no vault ID, so until
// #2999 ships the web app ignores `tx` and the link lands on /multisig.
export function proposalUrl(scenario: SendScenario) {
  const network = scenario.chain === 'bitcoin' ? 'btc:mainnet' : 'stx:mainnet';
  const id = scenario.proposal?.id;
  return id ? `${multisigUrl}?tx=${id}&network=${network}` : multisigUrl;
}

// The Playground does not leave the page for the block explorer or for sheets it
// does not draw.
export function stayOnPage() {
  return undefined;
}

export function openInNewTab(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

// The Home account and its Activity, for the `activity` screen. Captions and
// amounts follow the shipped row: "Sending to SP3FB…5SVTE", "− 250.00" over fiat.
export const home = { accountName: 'Account 1', balance: '$1,804.13' };

export interface ActivityItem {
  // Set on the rows of variant f's walkable flow: what the row opens.
  id?: string;
  // The row's token icon. STX when absent.
  asset?: AssetId;
  group: string;
  title: string;
  status: ChainStatus;
  direction: 'sent' | 'received';
  caption: string;
  amount: string;
  fiat: string;
  // The user started it and it is still pending: the row gets its actions.
  manageable?: boolean;
}

export const activity: ActivityItem[] = [
  {
    group: 'Today',
    title: 'STX',
    status: 'pending',
    direction: 'sent',
    caption: 'Sending to SP3FB…5SVTE',
    amount: '− 250.00',
    fiat: '$187.50',
    manageable: true,
  },
  {
    group: 'November 18th, 2026',
    title: 'STX',
    status: 'success',
    direction: 'sent',
    caption: 'Sent to SP1HT…JS8QE',
    amount: '− 1,000.00',
    fiat: '$750.00',
  },
  {
    group: 'November 12th, 2026',
    title: 'STX',
    status: 'success',
    direction: 'received',
    caption: 'Received from SPWEC…QMWXT',
    amount: '+ 3,655.50',
    fiat: '$2,741.63',
  },
];

// Asset models for the ui package's activity avatar (single and pair), which
// takes a CryptoAsset. The SIP-10 fixtures carry the mainnet contract IDs so the
// avatar resolves to the sBTC and USDCx token icons.
function sip10Fixture(assetId: string, name: string, symbol: string, decimals: number): Sip10Asset {
  return {
    chain: 'stacks',
    category: 'fungible',
    protocol: 'sip10',
    name,
    symbol,
    decimals,
    hasMemo: true,
    canTransfer: true,
    assetId,
    contractId: assetId.split('::')[0] ?? assetId,
    imageCanonicalUri: '',
  };
}

export const cryptoAssets: Record<AssetId, CryptoAsset> = {
  btc: btcAsset,
  stx: stxAsset,
  sbtc: sip10Fixture(SBTC_ASSET_ID_MAINNET, 'sBTC', 'sBTC', 8),
  usdcx: sip10Fixture(USDCX_ASSET_ID_MAINNET, 'USDCx', 'USDCx', 6),
};

// A confirmed swap opened from Activity, for the `swap` screen. Made up, at the
// sample rates (1 STX ≈ $0.75, 1 BTC ≈ $65,000). Rows follow what PR #2775
// renders for a swap: Contract, Function, Protocol, Fee, Nonce, Block.
export interface SwapSide {
  asset: AssetId;
  symbol: string;
  amount: string;
  fiat: string;
}

export interface SwapScenario {
  sent: SwapSide;
  received: SwapSide;
  protocol: string;
  contractId: string;
  functionName: string;
  account: { name: string; address: string };
  fee: string;
  feeFiat: string;
  nonce: string;
  block: string;
  date: string;
  txid: string;
}

export const swap: SwapScenario = {
  sent: { asset: 'stx', symbol: 'STX', amount: '1,000', fiat: '$750.00' },
  received: { asset: 'sbtc', symbol: 'sBTC', amount: '0.0115', fiat: '$747.50' },
  protocol: 'Bitflow',
  contractId: 'SM1793C4R5PZ4NS4VQ4WMP7SKKYVH8JZEWSZ9HCCR.xyk-swap-helper-v-1-3',
  functionName: 'swap-helper-a',
  account: softwareAccount,
  fee: '0.003 STX',
  feeFiat: '$0.01',
  nonce: '12',
  block: '9,401,877',
  date: 'Nov 24, 2026, 09:41',
  txid: '0x5fdf1a2c94b07e63d18f5a0c7b249e3d6f81a05c2e7b94d360a1f8c5e2d7c791',
};

export function explorerTxUrl(txid: string) {
  return `https://explorer.hiro.so/txid/${txid}?chain=mainnet`;
}

// ── Variant f's walkable flow ───────────────────────────────────────────────

// Home · Tokens. Made-up balances that add up to `home.balance` at the sample
// rates and cover both prefilled sends.
export interface TokenFixture {
  asset: AssetId;
  name: string;
  symbol: string;
  balance: string;
  fiat: string;
}

export const tokens: TokenFixture[] = [
  { asset: 'btc', name: 'Bitcoin', symbol: 'BTC', balance: '0.0131', fiat: '$851.50' },
  { asset: 'stx', name: 'Stacks', symbol: 'STX', balance: '1,204.50', fiat: '$903.38' },
  { asset: 'sbtc', name: 'sBTC', symbol: 'sBTC', balance: '0.0005', fiat: '$32.50' },
  { asset: 'usdcx', name: 'USDCx', symbol: 'USDCx', balance: '16.75', fiat: '$16.75' },
];

// The three tiers of the BTC fee choice (labels and times as shipped:
// packages/models/src/fees/bitcoin-fees.model.ts L9-19). Made-up rates for a
// 141 vB transaction; High is the tier the BTC Review fixture was signed with.
interface FeeTier {
  label: string;
  time: string;
  fiat: string;
  rate: number;
  amount: string;
}

export const btcFeeTiers: FeeTier[] = [
  { label: 'High', time: '~10 – 20min', fiat: '~ $1.10', rate: 12, amount: '0.00001692 BTC' },
  { label: 'Standard', time: '~30 min', fiat: '~ $0.73', rate: 8, amount: '0.00001128 BTC' },
  { label: 'Low', time: '~1 hour+', fiat: '~ $0.46', rate: 5, amount: '0.00000705 BTC' },
];

// Transactions that are in Activity before the walk starts: one pending and one
// confirmed per chain, so both details footers can be opened.
type EarlierTxId = 'stx-pending' | 'stx-confirmed' | 'btc-pending' | 'btc-confirmed';

export const earlierTransactions: Record<EarlierTxId, SendScenario> = {
  'stx-pending': {
    ...stx,
    amount: '40',
    fiat: '$30.00',
    recipient: 'SP1P72Z3704VMT3DMHPP2CB8TGQWGDBHD3RPR9GZS',
    sending: '40 STX',
    total: '40.003 STX',
    memo: undefined,
    nonce: '13',
    txid: '0x2d9b7c04e1a85f63b0c9d4a7e2f18b56c3a0d9e47f1b62c85a3e9d0f4b7c1a68',
    date: 'Dec 3, 2026, 13:40',
  },
  'stx-confirmed': {
    ...stx,
    amount: '1,000',
    fiat: '$750.00',
    recipient: 'SP1HTBVD3JG9C05J7HBJTHGR0GGW7KXW28M5JS8QE',
    sending: '1,000 STX',
    total: '1,000.003 STX',
    memo: undefined,
    nonce: '11',
    status: 'success',
    txid: '0x7a1c5e92d04b8f36a9e2c7d15f08b4a63d9c2e71f5a80b4c96d3e1f27a5c8b04',
    date: 'Nov 18, 2026, 10:15',
  },
  'btc-pending': {
    ...btc,
    amount: '0.002',
    fiat: '$130.00',
    recipient: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
    sending: '0.002 BTC',
    total: '0.00201692 BTC',
    txid: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    date: 'Dec 3, 2026, 13:12',
  },
  'btc-confirmed': {
    ...btc,
    amount: '0.05',
    fiat: '$3,250.00',
    recipient: 'bc1q34aq5drpuwy3wgl9lhup9892qp6svr8ldzyy7c',
    sending: '0.05 BTC',
    total: '0.05001692 BTC',
    status: 'success',
    txid: '9b0fc92260312ce44e74ef369f5c66bbb85848f2eddd5a7a1cde251e54ccfdd5',
    date: 'Nov 20, 2026, 08:31',
  },
};

// The Activity rows for those, newest first, in the shipped row format.
export const flowActivity: ActivityItem[] = [
  {
    id: 'stx-pending',
    group: 'Today',
    title: 'STX',
    status: 'pending',
    direction: 'sent',
    caption: 'Sending to SP1P7…R9GZS',
    amount: '− 40.00',
    fiat: '$30.00',
    manageable: true,
  },
  {
    id: 'btc-pending',
    asset: 'btc',
    group: 'Today',
    title: 'BTC',
    status: 'pending',
    direction: 'sent',
    caption: 'Sending to bc1qw…8f3t4',
    amount: '− 0.002',
    fiat: '$130.00',
  },
  {
    id: 'btc-confirmed',
    asset: 'btc',
    group: 'November 20th, 2026',
    title: 'BTC',
    status: 'success',
    direction: 'sent',
    caption: 'Sent to bc1q3…zyy7c',
    amount: '− 0.05',
    fiat: '$3,250.00',
  },
  {
    id: 'stx-confirmed',
    group: 'November 18th, 2026',
    title: 'STX',
    status: 'success',
    direction: 'sent',
    caption: 'Sent to SP1HT…JS8QE',
    amount: '− 1,000.00',
    fiat: '$750.00',
  },
];

// The row a send made during the walk adds to the top of Activity.
export function sentActivityRow(chain: 'bitcoin' | 'stacks', status: ChainStatus): ActivityItem {
  const pending = status === 'pending';
  if (chain === 'bitcoin')
    return {
      id: 'sent-btc',
      asset: 'btc',
      group: 'Today',
      title: 'BTC',
      status,
      direction: 'sent',
      caption: `${pending ? 'Sending' : 'Sent'} to bc1qa…f5mdq`,
      amount: '− 0.0125',
      fiat: '$812.50',
    };
  return {
    id: 'sent-stx',
    group: 'Today',
    title: 'STX',
    status,
    direction: 'sent',
    caption: `${pending ? 'Sending' : 'Sent'} to SP3FB…5SVTE`,
    amount: '− 250.00',
    fiat: '$187.50',
    manageable: pending,
  };
}

type ProposalRowId = 'proposal' | 'proposal-queued' | 'proposal-btc';

function proposedCaption(id: ProposalRowId) {
  const scenario = scenarios[id];
  const submitted = scenario.proposal?.submitted ?? scenario.date;
  return `Proposed ${submitted.split(', ')[0] ?? submitted}`;
}

const proposedStxRow: ActivityItem = {
  id: 'proposal',
  group: 'Today',
  title: 'STX',
  status: 'pending',
  direction: 'sent',
  caption: proposedCaption('proposal'),
  amount: '− 250.00',
  fiat: '$187.50',
};

export const proposedActivityRows: Record<ProposalRowId, ActivityItem> = {
  proposal: proposedStxRow,
  'proposal-queued': {
    ...proposedStxRow,
    id: 'proposal-queued',
    caption: proposedCaption('proposal-queued'),
  },
  'proposal-btc': {
    id: 'proposal-btc',
    asset: 'btc',
    group: 'Today',
    title: 'BTC',
    status: 'pending',
    direction: 'sent',
    caption: proposedCaption('proposal-btc'),
    amount: '− 0.0125',
    fiat: '$812.50',
  },
};

// ── Accounts of the walkable flow ───────────────────────────────────────────

// A vault (policy) account holds one chain: the extension lists only that
// chain's token for it (features/asset-list/policy-token-list.tsx L33-50). So
// the fixture wallet has two vaults under Account 1, the signer of both.
export type AccountKey = 'account-1' | 'account-2' | 'treasury' | 'treasury-btc';

export interface AccountFixture {
  key: AccountKey;
  name: string;
  balance: string;
  // The caption in the account switcher.
  addresses: string;
  // A vault's chain. Absent on a standard account.
  vault?: 'stacks' | 'bitcoin';
  tokens: TokenFixture[];
  // On-chain items only: a proposal is not in Activity until it is broadcast.
  activity: ActivityItem[];
}

export const accounts: Record<AccountKey, AccountFixture> = {
  'account-1': {
    key: 'account-1',
    name: 'Account 1',
    balance: home.balance,
    addresses: 'SP2J6…V9EJ7 • bc1q5…499yq',
    tokens,
    activity: flowActivity,
  },
  'account-2': {
    key: 'account-2',
    name: 'Account 2',
    balance: '$0.00',
    addresses: 'SP1Q4…7M2KD • bc1qm…k3v9a',
    tokens: [],
    activity: [],
  },
  treasury: {
    key: 'treasury',
    name: 'Treasury',
    balance: '$3,750.00',
    addresses: 'SM3VD…2JFQ4',
    vault: 'stacks',
    tokens: [
      { asset: 'stx', name: 'Stacks', symbol: 'STX', balance: '5,000.00', fiat: '$3,750.00' },
    ],
    activity: [
      {
        group: 'November 26th, 2026',
        title: 'STX',
        status: 'success',
        direction: 'sent',
        caption: 'Sent to SP1HT…JS8QE',
        amount: '− 500.00',
        fiat: '$375.00',
      },
      {
        group: 'November 12th, 2026',
        title: 'STX',
        status: 'success',
        direction: 'received',
        caption: 'Received from SP2J6…V9EJ7',
        amount: '+ 5,500.00',
        fiat: '$4,125.00',
      },
    ],
  },
  'treasury-btc': {
    key: 'treasury-btc',
    name: 'Treasury BTC',
    balance: '$16,250.00',
    addresses: 'bc1qw…vvzej',
    vault: 'bitcoin',
    tokens: [{ asset: 'btc', name: 'Bitcoin', symbol: 'BTC', balance: '0.25', fiat: '$16,250.00' }],
    activity: [
      {
        asset: 'btc',
        group: 'November 14th, 2026',
        title: 'BTC',
        status: 'success',
        direction: 'received',
        caption: 'Received from bc1q5…499yq',
        amount: '+ 0.25',
        fiat: '$16,250.00',
      },
    ],
  },
};

// The switcher's rows, in order: each account, then the vaults it signs for.
export const walletName = 'Wallet 1';
export const switcherRows: { account: AccountKey; signer?: AccountKey }[] = [
  { account: 'account-1' },
  { account: 'treasury', signer: 'account-1' },
  { account: 'treasury-btc', signer: 'account-1' },
  { account: 'account-2' },
];

// The fee choice for the Bitcoin vault: a multisig spend is larger (about
// 211 vB here), so each tier costs more. High matches the proposal fixture.
export const vaultBtcFeeTiers: FeeTier[] = [
  { label: 'High', time: '~10 – 20min', fiat: '~ $1.65', rate: 12, amount: '0.00002538 BTC' },
  { label: 'Standard', time: '~30 min', fiat: '~ $1.10', rate: 8, amount: '0.00001692 BTC' },
  { label: 'Low', time: '~1 hour+', fiat: '~ $0.69', rate: 5, amount: '0.00001058 BTC' },
];

// ── Address layout options (variant f) ──────────────────────────────────────

// The cases the `address-layout-*` screens can show, picked with the case
// buttons over the frame or `?case=` in the URL. They cover the address shapes
// that stress a layout: a 41-character Stacks address, a 62-character taproot
// address, a received transaction (the counterparty is the sender) and a
// contract principal.
export type AddressCaseId = 'stx' | 'btc-taproot' | 'received' | 'contract' | 'review';

export const addressCases: Record<
  AddressCaseId,
  { scenario: SendScenario; stage: 'review' | 'details' }
> = {
  stx: { scenario: scenarios.confirmed, stage: 'details' },
  'btc-taproot': {
    scenario: {
      ...btc,
      recipient: 'bc1p5d7rjq7g6rdk2yhzks9smlaqtedr4dekq08ge8ztwac72sfr9rusxg3297',
    },
    stage: 'details',
  },
  received: {
    scenario: {
      ...stx,
      amount: '3,655.50',
      fiat: '$2,741.63',
      sender: 'SPWEC7K3J3Z5T1C2H9N8B6V4X0D7F5G3A1QMWXT',
      sending: '3,655.50 STX',
      total: '3,655.50 STX',
      memo: undefined,
      nonce: '208',
      status: 'success',
      txid: '0x3e7d1a95c0b46f28d7e3a1c59b0f64d2a8c7e31f95b0d6a42c8e1f73b5d9a0c6',
      date: 'Nov 12, 2026, 16:20',
    },
    stage: 'details',
  },
  contract: {
    scenario: {
      ...scenarios.sip10,
      status: 'success',
      recipient: 'SP3K8BC0PPEVCV7NZ6QSRWPQ2JE9E5B6N3PA0KBR9.amm-vault-v2-01',
    },
    stage: 'details',
  },
  review: { scenario: stx, stage: 'review' },
};
