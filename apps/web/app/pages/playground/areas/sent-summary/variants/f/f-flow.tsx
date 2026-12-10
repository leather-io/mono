import { type ComponentType, useCallback, useEffect, useReducer, useRef } from 'react';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import type { HomeTab } from '../../shared/extension-parts';
import {
  type AccountKey,
  type ActivityItem,
  type ChainStatus,
  type SendScenario,
  accounts,
  earlierTransactions,
  flowActivity,
  scenarios,
  sentActivityRow,
} from '../../shared/fixtures';
import { SendScreen } from '../d/d-layout';
import {
  BtcFeeScreen,
  ChooseAssetScreen,
  HomeScreen,
  SelectAccountSheet,
  type SendChain,
  SendFormScreen,
  type SendableAsset,
  TokenDetailsScreen,
  TransferSheet,
} from './f-shipped-screens';

// Variant f's walkable flow: a small router inside the device frame, with a
// history stack. The exploration template's transitions name one target per
// trigger, so they cannot say "Back returns to wherever this screen was opened
// from". Here Back pops the stack, as the extension's header Back does
// (navigate(-1), features/container/headers/page.header.tsx L34), and the
// details screen takes its footer from how it was entered. NOTES.md has the
// flow map.

type Route =
  | { name: 'home'; tab: HomeTab }
  | { name: 'transfer' }
  // The Select account sheet, over Home.
  | { name: 'accounts' }
  | { name: 'choose-asset' }
  | { name: 'form'; chain: SendChain }
  | { name: 'fee' }
  // Review, which turns into details in place on Confirm.
  // From a vault account it is the propose Review, and `proposal` names the
  // response the coordinator will give.
  | { name: 'send'; chain: SendChain; proposal?: ProposalKind }
  // Details opened from an Activity row, on Home or on token details.
  | { name: 'details'; tx: string }
  | { name: 'token'; asset: SendableAsset };

type ProposalKind = 'proposal' | 'proposal-queued' | 'proposal-btc';

interface SentTransaction {
  chain: SendChain;
  status: ChainStatus;
}

interface FlowState {
  stack: Route[];
  // What was sent during this walk, newest first.
  sent: SentTransaction[];
  account: AccountKey;
  // STX proposals from the vault that are still open. While one is, the next
  // comes back queued ("Queued behind an active transaction",
  // apps/web/app/pages/multisig/tx/components/signer-rollcall.tsx L105).
  openProposals: number;
}

type FlowAction =
  | { type: 'push'; route: Route }
  | { type: 'replace'; route: Route }
  | { type: 'pop' }
  | { type: 'home'; tab: HomeTab }
  | { type: 'switch'; account: AccountKey }
  | { type: 'confirm-pressed' }
  // What the details screen asks for through `onNavigate`.
  | { type: 'navigated'; target: string };

const homeTokens: Route = { name: 'home', tab: 'tokens' };
const homeActivity: Route = { name: 'home', tab: 'activity' };

function withSent(sent: SentTransaction[], chain: SendChain, status: ChainStatus) {
  return [{ chain, status }, ...sent.filter(item => item.chain !== chain)];
}

function pop(stack: Route[]) {
  return stack.length > 1 ? stack.slice(0, -1) : stack;
}

function reduce(state: FlowState, action: FlowAction): FlowState {
  const top = state.stack.at(-1);
  if (action.type === 'push') return { ...state, stack: [...state.stack, action.route] };
  if (action.type === 'replace')
    return { ...state, stack: [...state.stack.slice(0, -1), action.route] };
  if (action.type === 'pop') return { ...state, stack: pop(state.stack) };
  if (action.type === 'home') return { ...state, stack: [{ name: 'home', tab: action.tab }] };
  if (action.type === 'switch') return { ...state, account: action.account, stack: [homeTokens] };
  if (top?.name === 'send') {
    // Proposing adds nothing to Activity: the extension keeps only the id.
    if (action.type === 'confirm-pressed' && top.proposal)
      return {
        ...state,
        openProposals: state.openProposals + (top.chain === 'stacks' ? 1 : 0),
      };
    if (action.type === 'confirm-pressed')
      return { ...state, sent: withSent(state.sent, top.chain, 'pending') };
    // The transaction confirmed while its details were open.
    if (action.target.endsWith('confirmed-after-send'))
      return { ...state, sent: withSent(state.sent, top.chain, 'success') };
    // Back or Done after sending: Home, never back to Review.
    if (action.target === 'activity') return { ...state, stack: [homeActivity] };
    return state;
  }
  // Back on details opened from a row: wherever the row was.
  if (top?.name === 'details' && action.type === 'navigated' && action.target === 'activity')
    return { ...state, stack: pop(state.stack) };
  return state;
}

const sendScenarios: Record<SendChain, SendScenario> = {
  stacks: scenarios.stx,
  bitcoin: scenarios.btc,
};
const sentRowIds: Record<SendChain, string> = { stacks: 'sent-stx', bitcoin: 'sent-btc' };
const earlier = new Map<string, SendScenario>(Object.entries(earlierTransactions));

function scenarioFor(tx: string, sent: SentTransaction[]) {
  const own = sent.find(item => sentRowIds[item.chain] === tx);
  if (own) return { ...sendScenarios[own.chain], status: own.status };
  return earlier.get(tx);
}

function activityFor(sent: SentTransaction[]): ActivityItem[] {
  return [...sent.map(item => sentActivityRow(item.chain, item.status)), ...flowActivity];
}

// `?live=0` holds a sent transaction on pending. Without it the transaction
// confirms a moment after Confirm, so the walk shows pending turn into confirmed.
function holdsPending() {
  return new URLSearchParams(window.location.search).get('live') === '0';
}

// The start shortcuts beside the frame (the screen's `prototype.starts`).
const stxForm: Route[] = [homeTokens, { name: 'choose-asset' }, { name: 'form', chain: 'stacks' }];
const btcForm: Route[] = [homeTokens, { name: 'choose-asset' }, { name: 'form', chain: 'bitcoin' }];

type FlowStart = Partial<Pick<FlowState, 'stack' | 'account' | 'openProposals'>>;

const shortcuts: Partial<Record<string, FlowStart>> = {
  stx: { stack: stxForm },
  btc: { stack: btcForm },
  'vault-stx': { stack: stxForm, account: 'treasury' },
  // As if a proposal from this vault were already open.
  'vault-stx-queued': { stack: stxForm, account: 'treasury', openProposals: 1 },
  'vault-btc': { stack: btcForm, account: 'treasury-btc' },
};

interface SendFlowProps extends ScreenProps {
  initial: FlowStart;
}

function SendFlow({ frame, theme, start, initial }: SendFlowProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [state, dispatch] = useReducer(reduce, {
    stack: [homeTokens],
    sent: [],
    account: 'account-1',
    openProposals: 0,
    ...((start ? shortcuts[start] : undefined) ?? initial),
  });
  const account = accounts[state.account];
  const isVault = Boolean(account.vault);
  const activity = state.account === 'account-1' ? activityFor(state.sent) : account.activity;
  const top = state.stack.at(-1) ?? homeTokens;
  const below = state.stack.at(-2);
  const depth = state.stack.length;

  // The device frame is the scroll container: a new screen starts at its top.
  useEffect(() => {
    for (let node = rootRef.current?.parentElement; node; node = node.parentElement)
      node.scrollTop = 0;
  }, [top.name, depth]);

  const onNavigate = useCallback((target: string) => dispatch({ type: 'navigated', target }), []);
  const onConfirm = useCallback(() => dispatch({ type: 'confirm-pressed' }), []);
  const back = useCallback(() => dispatch({ type: 'pop' }), []);

  function push(route: Route) {
    dispatch({ type: 'push', route });
  }

  function openItem(item: ActivityItem) {
    if (item.id) push({ name: 'details', tx: item.id });
  }

  function formFor(chain: SendChain): Route {
    return { name: 'form', chain };
  }

  // What Continue (STX) or a fee tier (BTC) opens: Review, or for a vault the
  // propose Review with the response it will get.
  function reviewFor(chain: SendChain): Route {
    if (!isVault) return { name: 'send', chain };
    if (chain === 'bitcoin') return { name: 'send', chain, proposal: 'proposal-btc' };
    return {
      name: 'send',
      chain,
      proposal: state.openProposals > 0 ? 'proposal-queued' : 'proposal',
    };
  }

  function home(tab: HomeTab, sheet: 'transfer' | 'accounts' | undefined) {
    return (
      <>
        <HomeScreen
          frame={frame}
          tab={tab}
          account={account}
          activity={activity}
          onOpenAccounts={() => push({ name: 'accounts' })}
          onSelectTab={next => {
            if (next === 'tokens' || next === 'activity') dispatch({ type: 'home', tab: next });
          }}
          onAction={label => {
            // The popup's Transfer opens the sheet; a tab has Send itself
            // (pages/home/components/account-actions-current/transfer-buttons.tsx L46-85).
            if (label === 'Transfer') push({ name: 'transfer' });
            if (label === 'Send') push({ name: 'choose-asset' });
          }}
          onOpenToken={asset => {
            // Token details is drawn for the standard account only.
            if (state.account === 'account-1') push({ name: 'token', asset });
          }}
          onOpenItem={openItem}
        />
        {sheet === 'accounts' ? (
          <SelectAccountSheet
            frame={frame}
            current={state.account}
            onSelect={next => dispatch({ type: 'switch', account: next })}
            onClose={back}
          />
        ) : null}
        {sheet === 'transfer' ? (
          <TransferSheet
            frame={frame}
            onSend={() => dispatch({ type: 'replace', route: { name: 'choose-asset' } })}
            onClose={back}
          />
        ) : null}
      </>
    );
  }

  function screen() {
    if (top.name === 'home') return home(top.tab, undefined);
    if (top.name === 'transfer' || top.name === 'accounts')
      return home(below?.name === 'home' ? below.tab : 'tokens', top.name);
    if (top.name === 'choose-asset')
      return (
        <ChooseAssetScreen
          frame={frame}
          list={account.tokens}
          onBack={back}
          onChoose={asset => push(formFor(asset === 'btc' ? 'bitcoin' : 'stacks'))}
        />
      );
    if (top.name === 'form')
      return (
        <SendFormScreen
          frame={frame}
          chain={top.chain}
          vault={isVault}
          onBack={back}
          onContinue={() => push(top.chain === 'bitcoin' ? { name: 'fee' } : reviewFor('stacks'))}
        />
      );
    if (top.name === 'fee')
      return (
        <BtcFeeScreen
          frame={frame}
          vault={isVault}
          onBack={back}
          onChoose={() => push(reviewFor('bitcoin'))}
        />
      );
    if (top.name === 'send')
      return (
        <SendScreen
          key={`send-${top.chain}-${depth}`}
          frame={frame}
          theme={theme}
          scenario={top.proposal ? scenarios[top.proposal] : sendScenarios[top.chain]}
          placement="footer"
          status="banner"
          stage="review"
          // A proposal never changes while it is open: the extension cannot read it back.
          live={!top.proposal && !holdsPending()}
          onReviewBack={back}
          onConfirm={onConfirm}
          onNavigate={onNavigate}
        />
      );
    if (top.name === 'details') {
      const scenario = scenarioFor(top.tx, state.sent);
      return scenario ? (
        <SendScreen
          key={`details-${top.tx}`}
          frame={frame}
          theme={theme}
          scenario={scenario}
          placement="footer"
          status="banner"
          stage="details"
          entry="activity"
          onNavigate={onNavigate}
        />
      ) : null;
    }
    const asset = top.asset;
    return (
      <TokenDetailsScreen
        frame={frame}
        asset={asset}
        activity={activity.filter(item => (item.asset ?? 'stx') === asset)}
        // Token details' Back goes Home, not one step back
        // (features/token/components/token-details-header.tsx L26).
        onBack={() => dispatch({ type: 'home', tab: 'tokens' })}
        // Straight to the form for this token, no asset choice
        // (features/token/components/token-details-actions.tsx L104-108).
        onSend={() => push(formFor(asset === 'btc' ? 'bitcoin' : 'stacks'))}
        onOpenItem={openItem}
      />
    );
  }

  return (
    <>
      <div ref={rootRef} hidden data-flow-route={top.name} />
      {screen()}
    </>
  );
}

function flowScreen(stack: Route[], preset: FlowStart = {}): ComponentType<ScreenProps> {
  const initial = { ...preset, stack };
  return function FlowScreen(props: ScreenProps) {
    return <SendFlow {...props} initial={initial} />;
  };
}

// `flow` is the prototype from the start. The others are the same router opened
// on one screen, so the contact sheet has a still of each and any of them can
// be walked on from.
export const flowScreens = {
  flow: flowScreen([homeTokens]),
  home: flowScreen([homeTokens]),
  transfer: flowScreen([homeTokens, { name: 'transfer' }]),
  'choose-asset': flowScreen([homeTokens, { name: 'choose-asset' }]),
  'form-stx': flowScreen([homeTokens, { name: 'choose-asset' }, { name: 'form', chain: 'stacks' }]),
  'form-btc': flowScreen([
    homeTokens,
    { name: 'choose-asset' },
    { name: 'form', chain: 'bitcoin' },
  ]),
  'fee-btc': flowScreen([
    homeTokens,
    { name: 'choose-asset' },
    { name: 'form', chain: 'bitcoin' },
    { name: 'fee' },
  ]),
  'token-stx': flowScreen([homeTokens, { name: 'token', asset: 'stx' }]),
  'token-btc': flowScreen([homeTokens, { name: 'token', asset: 'btc' }]),
  activity: flowScreen([homeActivity]),
  accounts: flowScreen([homeTokens, { name: 'accounts' }]),
  'vault-home': flowScreen([homeTokens], { account: 'treasury' }),
  'vault-form-stx': flowScreen(stxForm, { account: 'treasury' }),
};
