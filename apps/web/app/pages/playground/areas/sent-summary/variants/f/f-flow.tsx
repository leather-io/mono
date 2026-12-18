import { type ComponentType, useCallback, useEffect, useReducer, useRef } from 'react';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { ScreenPlaceholder } from '../../../../shared/exploration/screen-placeholder';
import type { HomeTab } from '../../shared/extension-parts';
import {
  type AccountFixture,
  type AccountKey,
  type ActivityItem,
  type ChainStatus,
  type SendScenario,
  accounts,
  earlierTransactions,
  flowActivity,
  proposedActivityRows,
  scenarios,
  sentActivityRow,
} from '../../shared/fixtures';
import { ReviewScreen } from '../../shared/ledger-screens';
import { BtcReviewScreen, VaultReviewScreen } from '../../shared/review-screens';
import { SendScreen } from '../d/d-layout';
import { TodaySummary } from '../today/today-layout';
import { LedgerDevice, type LedgerOperation, LedgerSheet, type LedgerSheetStep } from './f-ledger';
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
  | {
      name: 'send';
      chain: SendChain;
      proposal?: ProposalKind;
      pressed?: boolean;
      opened?: 'details';
      ledger?: LedgerSheetStep | undefined;
    }
  // Details opened from an Activity row, on Home or on token details.
  | { name: 'details'; tx: string }
  | { name: 'explorer' }
  | { name: 'token'; asset: SendableAsset };

type ProposalKind = 'proposal' | 'proposal-queued' | 'proposal-btc';

interface SentTransaction {
  chain: SendChain;
  status: ChainStatus;
}

interface ProposedTransaction {
  account: AccountKey;
  kind: ProposalKind;
}

interface FlowState {
  stack: Route[];
  proposed: ProposedTransaction[];
  // What was sent during this walk, newest first.
  sent: SentTransaction[];
  account: AccountKey;
  // STX proposals from the vault that are still open. While one is, the next
  // comes back queued ("Queued behind an active transaction",
  // apps/web/app/pages/multisig/tx/components/signer-rollcall.tsx L105).
  openProposals: number;
  confirmRequests: number;
  ledger: boolean;
  baseline: Baseline | undefined;
  signing: LedgerSheetStep | undefined;
}

type Baseline = 'today';

type FlowAction =
  | { type: 'script'; id: string; instant: boolean }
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

function withProposed(proposed: ProposedTransaction[], account: AccountKey, kind: ProposalKind) {
  return [{ account, kind }, ...proposed.filter(item => item.kind !== kind)];
}

function exitTarget(top: Route | undefined) {
  return top?.name === 'send' && !top.proposal ? 'home' : 'activity';
}

function pop(stack: Route[]) {
  return stack.length > 1 ? stack.slice(0, -1) : stack;
}

function reviewFor(state: FlowState, chain: SendChain): Route {
  if (!accounts[state.account].vault) return { name: 'send', chain };
  if (chain === 'bitcoin') return { name: 'send', chain, proposal: 'proposal-btc' };
  return {
    name: 'send',
    chain,
    proposal: state.openProposals > 0 ? 'proposal-queued' : 'proposal',
  };
}

const accountKeys: AccountKey[] = ['account-1', 'account-2', 'treasury', 'treasury-btc'];
const itemPrefix = 'open-item:';
const switchPrefix = 'switch:';

function withDetailsOpen(state: FlowState): FlowState {
  const top = state.stack.at(-1);
  if (top?.name !== 'send') return state;
  return { ...state, stack: [...state.stack.slice(0, -1), { ...top, opened: 'details' }] };
}

function withLedgerSheet(state: FlowState, ledger: LedgerSheetStep | undefined): FlowState {
  const top = state.stack.at(-1);
  if (top?.name !== 'send') return state;
  return { ...state, stack: [...state.stack.slice(0, -1), { ...top, ledger }] };
}

function ledgerScript(state: FlowState, id: string, instant: boolean): FlowState | undefined {
  const top = state.stack.at(-1);
  if (!state.ledger || top?.name !== 'send') return undefined;
  if (id === 'confirm')
    return top.ledger || top.pressed ? state : withLedgerSheet(state, 'approve');
  if (id === 'ledger-approve' && top.ledger === 'approve')
    return instant
      ? withDetailsOpen(reduce(withLedgerSheet(state, undefined), { type: 'confirm-pressed' }))
      : {
          ...withLedgerSheet(state, 'approved'),
          confirmRequests: state.confirmRequests + 1,
        };
  if (id === 'ledger-reject' && top.ledger === 'approve') return withLedgerSheet(state, 'rejected');
  if (id === 'ledger-close' && (top.ledger === 'approve' || top.ledger === 'rejected'))
    return withLedgerSheet(state, undefined);
  if (id === 'ledger-approved' && top.ledger === 'approved')
    return withLedgerSheet(state, undefined);
  return id.startsWith('ledger-') ? state : undefined;
}

function signedChain(top: Route | undefined): SendChain | undefined {
  if (top?.name === 'form') return top.chain;
  return top?.name === 'fee' ? 'bitcoin' : undefined;
}

function todayLedgerScript(state: FlowState, id: string, instant: boolean): FlowState | undefined {
  const chain = signedChain(state.stack.at(-1));
  if (!state.ledger || !chain) return undefined;
  const reviewed: FlowState = {
    ...state,
    signing: undefined,
    stack: [...state.stack, reviewFor(state, chain)],
  };
  if (id === 'continue' && chain === 'stacks') return { ...state, signing: 'approve' };
  if (id === 'choose-fee') return { ...state, signing: 'approve' };
  if (id === 'ledger-approve' && state.signing === 'approve')
    return instant ? reviewed : { ...state, signing: 'approved' };
  if (id === 'ledger-reject' && state.signing === 'approve')
    return { ...state, signing: 'rejected' };
  if (id === 'ledger-close' && state.signing !== 'approved')
    return { ...state, signing: undefined };
  if (id === 'ledger-approved' && state.signing === 'approved') return reviewed;
  if (id.startsWith('ledger-') || state.signing) return state;
  return undefined;
}

function todayScript(state: FlowState, id: string, instant: boolean): FlowState | undefined {
  const top = state.stack.at(-1);
  const signed = todayLedgerScript(state, id, instant);
  if (signed) return signed;
  if (id.startsWith('ledger-')) return state;
  if (id === 'confirm' && top?.name === 'send')
    return top.pressed ? state : withDetailsOpen(reduce(state, { type: 'confirm-pressed' }));
  if (id.startsWith(itemPrefix))
    return reduce(state, { type: 'push', route: { name: 'explorer' } });
  return undefined;
}

function ledgerOperation(chain: SendChain, proposal: ProposalKind | undefined): LedgerOperation {
  if (chain === 'bitcoin') return proposal ? 'btc-commitment' : 'btc';
  return proposal ? 'stx-commitment' : 'stx';
}

function script(state: FlowState, id: string, instant: boolean): FlowState {
  const top = state.stack.at(-1);
  function push(route: Route) {
    return reduce(state, { type: 'push', route });
  }
  const baseline = state.baseline === 'today' ? todayScript(state, id, instant) : undefined;
  if (baseline) return baseline;
  const signed = ledgerScript(state, id, instant);
  if (signed) return signed;
  if (id === 'open-transfer') return push({ name: 'transfer' });
  if (id === 'open-send') return push({ name: 'choose-asset' });
  if (id === 'choose-send')
    return reduce(state, { type: 'replace', route: { name: 'choose-asset' } });
  if (id === 'choose-stx') return push({ name: 'form', chain: 'stacks' });
  if (id === 'choose-btc') return push({ name: 'form', chain: 'bitcoin' });
  if (id === 'continue' && top?.name === 'form')
    return push(top.chain === 'bitcoin' ? { name: 'fee' } : reviewFor(state, 'stacks'));
  if (id === 'choose-fee') return push(reviewFor(state, 'bitcoin'));
  if (id === 'confirm' && top?.name === 'send')
    return instant
      ? withDetailsOpen(reduce(state, { type: 'confirm-pressed' }))
      : { ...state, confirmRequests: state.confirmRequests + 1 };
  if (id === 'settled' && top?.name === 'send')
    return withDetailsOpen(reduce(state, { type: 'navigated', target: 'confirmed-after-send' }));
  const leavesDetails = top?.name === 'details' || (top?.name === 'send' && top.pressed);
  if (id === 'done' || (id === 'back' && leavesDetails))
    return reduce(state, { type: 'navigated', target: exitTarget(top) });
  if (id === 'back') return reduce(state, { type: 'pop' });
  if (id === 'open-accounts') return push({ name: 'accounts' });
  if (id === 'open-tab:tokens') return reduce(state, { type: 'home', tab: 'tokens' });
  if (id === 'open-tab:activity') return reduce(state, { type: 'home', tab: 'activity' });
  if (id === 'open-token:stx') return push({ name: 'token', asset: 'stx' });
  if (id === 'open-token:btc') return push({ name: 'token', asset: 'btc' });
  if (id.startsWith(itemPrefix)) return push({ name: 'details', tx: id.slice(itemPrefix.length) });
  if (id.startsWith(switchPrefix)) {
    const account = accountKeys.find(key => key === id.slice(switchPrefix.length));
    return account ? reduce(state, { type: 'switch', account }) : state;
  }
  return state;
}

function reduce(state: FlowState, action: FlowAction): FlowState {
  const top = state.stack.at(-1);
  if (action.type === 'script') return script(state, action.id, action.instant);
  if (action.type === 'push') return { ...state, stack: [...state.stack, action.route] };
  if (action.type === 'replace')
    return { ...state, stack: [...state.stack.slice(0, -1), action.route] };
  if (action.type === 'pop') return { ...state, stack: pop(state.stack) };
  if (action.type === 'home') return { ...state, stack: [{ name: 'home', tab: action.tab }] };
  if (action.type === 'switch') return { ...state, account: action.account, stack: [homeTokens] };
  if (top?.name === 'send') {
    // Proposing adds nothing to Activity: the extension keeps only the id.
    const pressed = [...state.stack.slice(0, -1), { ...top, pressed: true }];
    if (action.type === 'confirm-pressed' && top.proposal)
      return {
        ...state,
        stack: pressed,
        proposed: state.baseline
          ? state.proposed
          : withProposed(state.proposed, state.account, top.proposal),
        openProposals: state.openProposals + (top.chain === 'stacks' ? 1 : 0),
      };
    if (action.type === 'confirm-pressed')
      return { ...state, stack: pressed, sent: withSent(state.sent, top.chain, 'pending') };
    // The transaction confirmed while its details were open.
    if (action.target.endsWith('confirmed-after-send'))
      return { ...state, sent: withSent(state.sent, top.chain, 'success') };
    // Back or Done after sending: Home, never back to Review.
    if (action.target === 'home') return { ...state, stack: [homeTokens] };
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

const proposalKinds: ProposalKind[] = ['proposal', 'proposal-queued', 'proposal-btc'];

function scenarioFor(tx: string, sent: SentTransaction[]) {
  const own = sent.find(item => sentRowIds[item.chain] === tx);
  if (own) return { ...sendScenarios[own.chain], status: own.status };
  const proposed = proposalKinds.find(kind => kind === tx);
  if (proposed) return scenarios[proposed];
  return earlier.get(tx);
}

function vaultActivityFor(
  account: AccountFixture,
  proposed: ProposedTransaction[]
): ActivityItem[] {
  const own = proposed.filter(item => item.account === account.key);
  return [...own.map(item => proposedActivityRows[item.kind]), ...account.activity];
}

function activityFor(sent: SentTransaction[]): ActivityItem[] {
  return [...sent.map(item => sentActivityRow(item.chain, item.status)), ...flowActivity];
}

// `?live=0` holds a sent transaction on pending. Without it the transaction
// confirms a moment after Confirm, so the walk shows pending turn into confirmed.
function holdsPending() {
  return new URLSearchParams(window.location.search).get('live') === '0';
}

const ledgerApprovedMs = 1200;

const stxForm: Route[] = [homeTokens, { name: 'choose-asset' }, { name: 'form', chain: 'stacks' }];

type FlowStart = Partial<
  Pick<FlowState, 'stack' | 'account' | 'openProposals' | 'proposed' | 'ledger'>
>;

// Where a flow of the Prototype view starts (`start` on a flow in the config).
const starts: Partial<Record<string, FlowStart>> = {
  // As if a proposal from this vault were already open.
  'vault-queued': {
    stack: [homeTokens],
    account: 'treasury',
    openProposals: 1,
    proposed: [{ account: 'treasury', kind: 'proposal' }],
  },
  ledger: { stack: [homeTokens], ledger: true },
  'vault-ledger': { stack: [homeTokens], account: 'treasury', ledger: true },
  vault: { stack: [homeTokens], account: 'treasury' },
};

function openingState(
  initial: FlowStart,
  start: string | undefined,
  performed: readonly string[],
  baseline: Baseline | undefined
): FlowState {
  const base: FlowState = {
    stack: [homeTokens],
    proposed: [],
    sent: [],
    account: 'account-1',
    openProposals: 0,
    confirmRequests: 0,
    ledger: false,
    signing: undefined,
    ...((start ? starts[start] : undefined) ?? initial),
    baseline,
  };
  return performed.reduce((state, id) => script(state, id, true), base);
}

interface SendFlowProps extends ScreenProps {
  initial: FlowStart;
  baseline?: Baseline | undefined;
}

function SendFlow({ frame, theme, start, initial, baseline, prototype }: SendFlowProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [state, dispatch] = useReducer(reduce, undefined, () =>
    openingState(initial, start, prototype?.initialActions ?? [], baseline)
  );
  const account = accounts[state.account];
  const isVault = Boolean(account.vault);
  const activity =
    state.account === 'account-1'
      ? activityFor(state.sent)
      : vaultActivityFor(account, state.proposed);
  const top = state.stack.at(-1) ?? homeTokens;
  const below = state.stack.at(-2);
  const depth = state.stack.length;

  // The device frame is the scroll container: a new screen starts at its top.
  useEffect(() => {
    for (let node = rootRef.current?.parentElement; node; node = node.parentElement)
      node.scrollTop = 0;
  }, [top.name, depth]);

  // What the canvas's flow runner needs: scripted steps come in through
  // `perform`, and everything pressed by hand is reported back by its id.
  const linkRef = useRef(prototype);
  const topRef = useRef(top.name);
  const scriptedConfirm = useRef(false);
  const ledgerRef = useRef(state.ledger);
  useEffect(() => {
    linkRef.current = prototype;
    topRef.current = top.name;
    ledgerRef.current = state.ledger;
  });
  const reviewSheetStep = top.name === 'send' ? top.ledger : undefined;
  const sheetStep = baseline ? state.signing : reviewSheetStep;
  useEffect(() => {
    if (sheetStep !== 'approved') return;
    const timer = window.setTimeout(
      () => dispatch({ type: 'script', id: 'ledger-approved', instant: false }),
      ledgerApprovedMs
    );
    return () => window.clearTimeout(timer);
  }, [sheetStep]);
  useEffect(
    () =>
      prototype?.connect({
        perform(id, options) {
          const instant = Boolean(options?.instant);
          if (id === 'confirm' && !instant) scriptedConfirm.current = true;
          dispatch({ type: 'script', id, instant });
        },
      }),
    [prototype]
  );

  const act = useCallback((id: string) => {
    dispatch({ type: 'script', id, instant: false });
    linkRef.current?.onAction(id, 'user');
  }, []);
  const onNavigate = useCallback((target: string) => {
    dispatch({ type: 'navigated', target });
    if (target === 'activity' || target === 'home')
      linkRef.current?.onAction(topRef.current === 'send' ? 'done' : 'back', 'user');
    if (target.endsWith('confirmed-after-send')) linkRef.current?.onAction('settled', 'auto');
  }, []);
  const onConfirm = useCallback(() => {
    dispatch({ type: 'confirm-pressed' });
    if (!scriptedConfirm.current && !ledgerRef.current)
      linkRef.current?.onAction('confirm', 'user');
    scriptedConfirm.current = false;
  }, []);
  const back = useCallback(() => act('back'), [act]);
  const requestSignature = useCallback(() => act('confirm'), [act]);
  const todayConfirm = useCallback(() => act('confirm'), [act]);
  const todayLeave = useCallback(() => act('done'), [act]);

  function openItem(item: ActivityItem) {
    if (item.id) act(`${itemPrefix}${item.id}`);
  }

  function home(tab: HomeTab, sheet: 'transfer' | 'accounts' | undefined) {
    return (
      <>
        <HomeScreen
          frame={frame}
          tab={tab}
          account={account}
          activity={activity}
          onOpenAccounts={() => act('open-accounts')}
          onSelectTab={next => {
            if (next === 'tokens' || next === 'activity') act(`open-tab:${next}`);
          }}
          onAction={label => {
            // The popup's Transfer opens the sheet; a tab has Send itself
            // (pages/home/components/account-actions-current/transfer-buttons.tsx L46-85).
            if (label === 'Transfer') act('open-transfer');
            if (label === 'Send') act('open-send');
          }}
          onOpenToken={asset => {
            // Token details is drawn for the standard account only.
            if (state.account === 'account-1') act(`open-token:${asset}`);
          }}
          onOpenItem={openItem}
        />
        {sheet === 'accounts' ? (
          <SelectAccountSheet
            frame={frame}
            current={state.account}
            onSelect={next => act(`${switchPrefix}${next}`)}
            onClose={back}
          />
        ) : null}
        {sheet === 'transfer' ? (
          <TransferSheet frame={frame} onSend={() => act('choose-send')} onClose={back} />
        ) : null}
      </>
    );
  }

  function todayScreen(route: Extract<Route, { name: 'send' }>) {
    if (route.opened)
      return (
        <TodaySummary
          frame={frame}
          theme={theme}
          scenario={route.proposal ? scenarios[route.proposal] : sendScenarios[route.chain]}
          onNavigate={todayLeave}
        />
      );
    if (route.proposal === 'proposal' || route.proposal === 'proposal-queued')
      return <VaultReviewScreen frame={frame} theme={theme} onNavigate={todayConfirm} />;
    if (route.chain === 'bitcoin')
      return <BtcReviewScreen frame={frame} theme={theme} onNavigate={todayConfirm} />;
    return <ReviewScreen frame={frame} theme={theme} onNavigate={todayConfirm} />;
  }

  function screen() {
    if (top.name === 'home') return home(top.tab, undefined);
    if (top.name === 'explorer')
      return (
        <ScreenPlaceholder
          title="Opens the block explorer in a new tab"
          note="Stand-in, not a screen. Today a row on Activity leaves the wallet for the explorer; the extension has no details screen."
        />
      );
    if (top.name === 'send' && baseline) return todayScreen(top);
    if (top.name === 'transfer' || top.name === 'accounts')
      return home(below?.name === 'home' ? below.tab : 'tokens', top.name);
    if (top.name === 'choose-asset')
      return (
        <ChooseAssetScreen
          frame={frame}
          list={account.tokens}
          onBack={back}
          onChoose={asset => act(asset === 'btc' ? 'choose-btc' : 'choose-stx')}
        />
      );
    if (top.name === 'form')
      return (
        <SendFormScreen
          frame={frame}
          chain={top.chain}
          vault={isVault}
          onBack={back}
          onContinue={() => act('continue')}
        />
      );
    if (top.name === 'fee')
      return (
        <BtcFeeScreen
          frame={frame}
          vault={isVault}
          onBack={back}
          onChoose={() => act('choose-fee')}
        />
      );
    if (top.name === 'send' && top.opened) {
      const sent = state.sent.find(item => item.chain === top.chain);
      const status = sent?.status ?? 'pending';
      return (
        <SendScreen
          key={`send-${top.chain}-${depth}-${status}`}
          frame={frame}
          theme={theme}
          scenario={
            top.proposal ? scenarios[top.proposal] : { ...sendScenarios[top.chain], status }
          }
          placement="footer"
          status="banner"
          exit="close"
          stage="details"
          entry="send"
          onNavigate={onNavigate}
        />
      );
    }
    if (top.name === 'send')
      return (
        <SendScreen
          key={`send-${top.chain}-${depth}`}
          frame={frame}
          theme={theme}
          scenario={top.proposal ? scenarios[top.proposal] : sendScenarios[top.chain]}
          placement="footer"
          status="banner"
          exit="close"
          stage="review"
          // A proposal never changes while it is open: the extension cannot read it back.
          live={!top.proposal && !holdsPending()}
          confirmRequest={state.confirmRequests}
          onReviewBack={back}
          onConfirm={onConfirm}
          onNavigate={onNavigate}
          {...(state.ledger ? { onRequestSignature: requestSignature } : {})}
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
          exit="close"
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
        onBack={() => act('open-tab:tokens')}
        // Straight to the form for this token, no asset choice
        // (features/token/components/token-details-actions.tsx L104-108).
        onSend={() => act(asset === 'btc' ? 'choose-btc' : 'choose-stx')}
        onOpenItem={openItem}
      />
    );
  }

  const signing = signedChain(top);
  const reviewStep = top.name === 'send' && !top.opened ? top.ledger : undefined;

  return (
    <>
      <div ref={rootRef} hidden data-flow-route={top.name} />
      {screen()}
      {top.name === 'send' && top.ledger && !top.opened ? (
        <LedgerSheet
          frame={frame}
          step={top.ledger}
          operation={ledgerOperation(top.chain, top.proposal)}
          onClose={() => act('ledger-close')}
        />
      ) : null}
      {state.signing && signing ? (
        <LedgerSheet
          frame={frame}
          step={state.signing}
          operation={ledgerOperation(signing, isVault ? 'proposal' : undefined)}
          onClose={() => act('ledger-close')}
        />
      ) : null}
      {state.ledger ? (
        <LedgerDevice
          step={baseline ? state.signing : reviewStep}
          onApprove={() => act('ledger-approve')}
          onReject={() => act('ledger-reject')}
        />
      ) : null}
    </>
  );
}

function flowScreen(
  stack: Route[],
  preset: FlowStart = {},
  baseline?: Baseline
): ComponentType<ScreenProps> {
  const initial = { ...preset, stack };
  return function FlowScreen(props: ScreenProps) {
    return <SendFlow {...props} initial={initial} baseline={baseline} />;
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

export const todayFlowScreens = {
  flow: flowScreen([homeTokens], {}, 'today'),
  home: flowScreen([homeTokens], {}, 'today'),
  transfer: flowScreen([homeTokens, { name: 'transfer' }], {}, 'today'),
  'choose-asset': flowScreen([homeTokens, { name: 'choose-asset' }], {}, 'today'),
  'form-stx': flowScreen(stxForm, {}, 'today'),
  'form-btc': flowScreen(
    [homeTokens, { name: 'choose-asset' }, { name: 'form', chain: 'bitcoin' }],
    {},
    'today'
  ),
  'fee-btc': flowScreen(
    [homeTokens, { name: 'choose-asset' }, { name: 'form', chain: 'bitcoin' }, { name: 'fee' }],
    {},
    'today'
  ),
  'token-stx': flowScreen([homeTokens, { name: 'token', asset: 'stx' }], {}, 'today'),
  'token-btc': flowScreen([homeTokens, { name: 'token', asset: 'btc' }], {}, 'today'),
  accounts: flowScreen([homeTokens, { name: 'accounts' }], {}, 'today'),
  'vault-home': flowScreen([homeTokens], { account: 'treasury' }, 'today'),
  'vault-form-stx': flowScreen(stxForm, { account: 'treasury' }, 'today'),
};
