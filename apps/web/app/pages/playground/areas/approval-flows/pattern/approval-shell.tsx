import {
  Children,
  type ReactNode,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { css } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import {
  type DirectionIntentProps,
  type DirectionSectionProps,
  isWhatMovesLabel,
  useApprovalDirection,
} from './approval-direction';
import { truncateMiddle } from './approval-format';
import { AccountAvatar } from './approval-identity';
import { ApprovalInteractionIndicator } from './approval-interaction-indicator';
import {
  type ApprovalIdentity,
  ApprovalLaunchOverlay,
  ApprovalLaunchStateProvider,
} from './approval-launch';
import { useApprovalOptions } from './approval-options';
import { ExactAmount } from './approval-rows';
import { approvalDivider, approvalInteractiveTrigger } from './approval-surface';
import type { ApprovalAccount } from './approval-types';
import { usePreviewSheetViewport } from './use-preview-sheet-viewport';

interface ApprovalSignerValue {
  signer?: ApprovalAccount;
  hasAccountSlot: boolean;
  identity?: ApprovalIdentity;
  intent?: DirectionIntentProps;
  setSigner(account: ApprovalAccount | undefined): void;
  setIdentity(identity: ApprovalIdentity): void;
  setIntent(intent: DirectionIntentProps): void;
}

const ApprovalSignerContext = createContext<ApprovalSignerValue>({
  hasAccountSlot: false,
  setSigner() {
    return undefined;
  },
  setIdentity() {
    return undefined;
  },
  setIntent() {
    return undefined;
  },
});

function isSameAccount(a: ApprovalAccount | undefined, b: ApprovalAccount | undefined) {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.address === b.address &&
    a.name === b.name &&
    a.signer === b.signer &&
    a.vault?.name === b.vault?.name
  );
}

export function useApprovalSigner() {
  return useContext(ApprovalSignerContext).signer;
}

export function useApprovalAccountSlot() {
  return useContext(ApprovalSignerContext).hasAccountSlot;
}

function isAccountSlotSection(child: ReactNode) {
  return (
    isValidElement<ApprovalSectionProps>(child) &&
    child.type === ApprovalSection &&
    isWhatMovesLabel(child.props.label)
  );
}

export function useRegisterApprovalSigner(account: ApprovalAccount | undefined) {
  const { setSigner } = useContext(ApprovalSignerContext);
  useEffect(() => {
    setSigner(account);
  }, [account, setSigner]);
}

function isSameIdentity(a: ApprovalIdentity | undefined, b: ApprovalIdentity) {
  return a !== undefined && a.origin === b.origin && isSameAccount(a.account, b.account);
}

function isSameIntent(a: DirectionIntentProps | undefined, b: DirectionIntentProps) {
  return a !== undefined && a.title === b.title && a.kind === b.kind && a.icon === b.icon;
}

export function useRegisterApprovalIdentity(origin: string, account: ApprovalAccount | undefined) {
  const { setIdentity } = useContext(ApprovalSignerContext);
  useLayoutEffect(() => {
    setIdentity({ origin, account });
  }, [origin, account, setIdentity]);
}

export function useRegisterApprovalIntent({ title, kind, icon }: DirectionIntentProps) {
  const { setIntent } = useContext(ApprovalSignerContext);
  useLayoutEffect(() => {
    setIntent({ title, kind, icon });
  }, [title, kind, icon, setIntent]);
}

export function useApprovalRegisteredIntent() {
  return useContext(ApprovalSignerContext).intent;
}

export function useApprovalHasHeader() {
  return useContext(ApprovalSignerContext).identity !== undefined;
}

export const hiddenScrollbar = css({
  scrollbarWidth: 'none',
  '&::-webkit-scrollbar': { display: 'none' },
});

interface ApprovalShellProps {
  children: ReactNode;
  footer?: ReactNode;
  overlay?: ReactNode;
  isBackgroundInert?: boolean;
}

export function ApprovalShell({
  children,
  footer,
  overlay,
  isBackgroundInert,
}: ApprovalShellProps) {
  const [signer, setSignerState] = useState<ApprovalAccount | undefined>();
  const [identity, setIdentityState] = useState<ApprovalIdentity | undefined>();
  const [intent, setIntentState] = useState<DirectionIntentProps | undefined>();
  const { hasLaunch, containers, isConnect } = useApprovalOptions();
  const [isLaunchDone, setLaunchDone] = useState(false);
  const shellRef = usePreviewSheetViewport(Boolean(overlay));
  const hasAccountSlot = Children.toArray(children).some(isAccountSlotSection);
  const isLaunching = hasLaunch && !isLaunchDone;
  return (
    <ApprovalSignerContext.Provider
      value={{
        signer,
        hasAccountSlot,
        identity,
        intent,
        setSigner(account) {
          setSignerState(current => (isSameAccount(current, account) ? current : account));
        },
        setIdentity(next) {
          setIdentityState(current => (isSameIdentity(current, next) ? current : next));
        },
        setIntent(next) {
          setIntentState(current => (isSameIntent(current, next) ? current : next));
        },
      }}
    >
      <ApprovalLaunchStateProvider isLaunching={isLaunching}>
        <Flex
          ref={shellRef}
          direction="column"
          height="100%"
          position="relative"
          bg="ink.background-primary"
          color="ink.text-primary"
          data-approval-containers={containers}
          data-approval-shell=""
        >
          <Box
            flex="1"
            minHeight={0}
            overflowY="auto"
            className={hiddenScrollbar}
            data-approval-scroll-area=""
            inert={isBackgroundInert}
            aria-hidden={isBackgroundInert || undefined}
          >
            {children}
          </Box>
          <Box
            flexShrink={0}
            inert={isBackgroundInert}
            aria-hidden={isBackgroundInert || undefined}
          >
            {footer}
          </Box>
          {overlay}
          {isLaunching && (
            <ApprovalLaunchOverlay
              identity={identity}
              isConnect={isConnect}
              onDone={() => setLaunchDone(true)}
            />
          )}
        </Flex>
      </ApprovalLaunchStateProvider>
    </ApprovalSignerContext.Provider>
  );
}

export function useApprovalTitleFocus() {
  const { isSolo } = useApprovalOptions();
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (isSolo) ref.current?.focus({ preventScroll: true });
  }, [isSolo]);
  return ref;
}

interface ApprovalIntentProps {
  title: string;
  kind?: ReactNode;
  icon?: ReactNode;
}

export function ApprovalIntent({ title, kind, icon }: ApprovalIntentProps) {
  const Intent = useApprovalDirection()?.Intent;
  if (Intent) return <Intent title={title} kind={kind} icon={icon} />;
  return <BaselineIntent title={title} kind={kind} icon={icon} />;
}

interface ApprovalTitleProps {
  title: string;
}

function approvalTitleLines(title: string) {
  const words = title.trim().split(/ +/);
  if (words.length === 3 && /^(Claim|Deploy|Review|Sign|Verify) /.test(title)) {
    return [words[0], words.slice(1).join(' ')];
  }
  if (words.length < 4) return;

  const candidates = words.slice(2, -1).map((word, index) => {
    const first = words.slice(0, index + 2).join(' ');
    const second = words.slice(index + 2).join(' ');
    const endsWithConnector = /\b(a|an|the|to|in|of|for|from|with|on|and|your|this)$/i.test(first);
    const startsPhrase = /^(to|in|for|from|with|on|and)$/i.test(word);
    return { first, second, endsWithConnector, startsPhrase };
  });
  const natural = candidates.filter(candidate => !candidate.endsWithConnector);
  const preferred = natural.filter(candidate => candidate.startsPhrase);
  const choices = preferred.length ? preferred : natural;
  const [best] = (choices.length ? choices : candidates).sort(
    (a, b) =>
      Math.abs(a.first.length - a.second.length) - Math.abs(b.first.length - b.second.length)
  );
  return best && [best.first, best.second];
}

export function ApprovalTitle({ title }: ApprovalTitleProps) {
  const titleRef = useApprovalTitleFocus();
  const phrases = approvalTitleLines(title);
  return (
    <styled.h1
      ref={titleRef}
      tabIndex={-1}
      outline="none"
      textStyle="heading.03"
      textWrap="balance"
      overflowWrap="anywhere"
    >
      {phrases ? (
        <>
          <styled.span display="block">{phrases[0]}</styled.span>{' '}
          <styled.span display="block">{phrases[1]}</styled.span>
        </>
      ) : (
        title
      )}
    </styled.h1>
  );
}

function BaselineIntent({ title, kind, icon }: ApprovalIntentProps) {
  return (
    <Stack gap="space.03" px="space.05" pt="space.05" pb="space.04" data-approval-zone="intent">
      {icon}
      <Stack gap="space.01">
        <ApprovalTitle title={title} />
        {kind && (
          <styled.p textStyle="caption.01" color="ink.text-subdued">
            {kind}
          </styled.p>
        )}
      </Stack>
    </Stack>
  );
}

interface ApprovalSectionProps {
  isSwap?: boolean;
  label?: string;
  trailing?: ReactNode;
  children: ReactNode;
  divided?: boolean;
  collapsible?: boolean;
  summary?: ReactNode;
}

function BaselineSection({
  label,
  trailing,
  children,
  divided,
  collapsible,
  summary,
  isOpen,
  onToggle,
}: DirectionSectionProps) {
  return (
    <styled.section
      data-approval-section={label}
      px="space.05"
      py="space.03"
      className={divided ? approvalDivider : undefined}
    >
      {label && collapsible && (
        <styled.button
          type="button"
          display="flex"
          width="100%"
          alignItems="center"
          justifyContent="space-between"
          gap="space.03"
          pb={isOpen ? 'space.02' : '0'}
          minHeight="28px"
          cursor="pointer"
          textAlign="left"
          aria-expanded={isOpen}
          onClick={onToggle}
          className={approvalInteractiveTrigger}
        >
          <styled.h2 textStyle="label.03" color="ink.text-subdued" flexShrink={0}>
            {label}
          </styled.h2>
          <Flex alignItems="center" gap="space.02" minWidth={0}>
            {!isOpen && summary && (
              <styled.span textStyle="caption.01" color="ink.text-subdued" truncate>
                {summary}
              </styled.span>
            )}
            <ApprovalInteractionIndicator presentation="inline" isExpanded={isOpen} />
          </Flex>
        </styled.button>
      )}
      {label && !collapsible && (
        <Flex alignItems="center" justifyContent="space-between" gap="space.02" pb="space.02">
          <styled.h2 textStyle="label.03" color="ink.text-subdued">
            {label}
          </styled.h2>
          {trailing}
        </Flex>
      )}
      {isOpen && <Stack gap="0">{children}</Stack>}
    </styled.section>
  );
}

const detailsPreviewHeight = 120;
const detailsFocusInset = 4;

function revealExpandedDetails(trigger: HTMLButtonElement) {
  const section = trigger.closest('[data-approval-section]');
  const scrollArea = trigger.closest('[data-approval-scroll-area]');
  if (!section || !(scrollArea instanceof HTMLElement) || !scrollArea.offsetHeight) return;

  const viewport = scrollArea.getBoundingClientRect();
  const scale = viewport.height / scrollArea.offsetHeight;
  if (scale <= 0) return;

  const { top, bottom } = trigger.getBoundingClientRect();
  const previewBottom = Math.min(
    section.getBoundingClientRect().bottom,
    bottom + detailsPreviewHeight * scale
  );
  const visibleTriggerSpace = top - viewport.top - detailsFocusInset * scale;
  const scrollDistance = Math.min(previewBottom - viewport.bottom, visibleTriggerSpace);
  if (scrollDistance <= 0) return;

  scrollArea.scrollBy({
    top: scrollDistance / scale,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
}

const detailsSectionLabel = 'Details';

export function ApprovalSection({
  isSwap,
  label,
  trailing,
  children,
  divided,
  collapsible,
  summary,
}: ApprovalSectionProps) {
  const { isDetailsOpen, setDetailsOpen, accountPlacement } = useApprovalOptions();
  const { signer, hasAccountSlot } = useContext(ApprovalSignerContext);
  const direction = useApprovalDirection();
  const Section = direction?.Section ?? BaselineSection;
  const [isSectionOpen, setSectionOpen] = useState(false);
  const followsDetails = label === detailsSectionLabel;
  const isOpen = !collapsible || (followsDetails ? isDetailsOpen : isSectionOpen);
  const openingTrigger = useRef<HTMLButtonElement | null>(null);
  const showAccount =
    accountPlacement === 'body' && hasAccountSlot && isWhatMovesLabel(label) && signer;

  useLayoutEffect(() => {
    const trigger = openingTrigger.current;
    openingTrigger.current = null;
    if (isOpen && trigger) revealExpandedDetails(trigger);
  }, [isOpen]);

  return (
    <>
      <Section
        isSwap={isSwap}
        label={label}
        trailing={trailing}
        divided={divided}
        collapsible={collapsible}
        summary={summary}
        isOpen={isOpen}
        onToggle={event => {
          openingTrigger.current = isOpen ? null : event.currentTarget;
          if (followsDetails) setDetailsOpen(!isOpen);
          else setSectionOpen(!isOpen);
        }}
      >
        {children}
      </Section>
      {showAccount && <ApprovalAccountBlock account={signer} />}
    </>
  );
}

interface ApprovalAccountBlockProps {
  account: ApprovalAccount;
}

function BaselineAccountBlock({ account }: ApprovalAccountBlockProps) {
  const caption = account.vault ? `signing as ${account.name}` : truncateMiddle(account.address, 4);
  return (
    <styled.section px="space.05" py="space.03" data-approval-zone="account">
      <styled.h2 textStyle="label.03" color="ink.text-subdued" pb="space.02">
        With account
      </styled.h2>
      <Flex alignItems="center" gap="space.03" py="space.02">
        <AccountAvatar account={account} size="md" />
        <Stack gap="0" flex="1" minWidth={0}>
          <styled.span textStyle="label.02" truncate>
            {account.vault ? account.vault.name : account.name}
          </styled.span>
          <styled.span textStyle="caption.01" color="ink.text-subdued" truncate>
            {account.signer === 'ledger' ? `${caption} · Ledger` : caption}
          </styled.span>
        </Stack>
        {account.balance && (
          <Stack gap="0" alignItems="flex-end" textAlign="right" flexShrink={0}>
            <styled.span textStyle="label.02">
              <ExactAmount value={account.balance.amount} symbol={account.balance.symbol} />
            </styled.span>
            <styled.span textStyle="caption.01" color="ink.text-subdued">
              {account.balance.fiat ? `Balance · ${account.balance.fiat}` : 'Balance'}
            </styled.span>
          </Stack>
        )}
      </Flex>
    </styled.section>
  );
}

function ApprovalAccountBlock({ account }: ApprovalAccountBlockProps) {
  const Block = useApprovalDirection()?.AccountBlock ?? BaselineAccountBlock;
  return <Block account={account} />;
}
