import {
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
  memo,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
} from 'react';

import { css, cx } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { CheckmarkIcon } from '../../icons/checkmark-icon.web';
import { LedgerIcon } from '../../icons/ledger-icon.web';
import { RadioGroup } from '../radio-group/radio-group.web';
import { ApprovalBadge } from './approval-badge.web';
import { hasVisibleCharacter, isPrintableAscii } from './approval-format.shared';
import { ApprovalAccountSummary } from './approval-identity.web';
import { approvalContentInsetStyle } from './approval-spacing.web';
import { approvalInsetFocusRing } from './approval-surface.web';
import { ApprovalTray, showInTrayBody } from './approval-tray.web';
import type { ApprovalNamedAccount } from './approval.types.shared';

const pickerSheetMaxHeight = 'calc(100% - 64px)';
const pickerSheetTitle = 'Select account';
const pickerListLabel = 'Accounts';
const applyLabel = 'Use account';
const unnamedWalletLabel = 'Unnamed wallet';
const noAccountsLabel = 'No accounts to choose from';
const balanceLabel = 'Balance';
const sheetAddressSeparator = '•';
const accountTextMinWidth = '96px';
const accountSummaryStyle = { flexBasis: accountTextMinWidth };
const checkedOption = '[role=radio][aria-checked=true]';
const moveKeys = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

const accountOption = cx(
  css({
    display: 'block',
    width: '100%',
    textAlign: 'left',
    cursor: 'pointer',
    '&:not(:disabled):hover': { bg: 'ink.component-background-hover' },
    '&:disabled': { cursor: 'not-allowed', color: 'ink.text-non-interactive' },
  }),
  approvalInsetFocusRing
);

const ledgerMark = css({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 'space.01',
  flexShrink: 0,
  px: 'space.02',
  py: '2px',
  borderRadius: 'round',
  bg: 'ink.text-primary',
  color: 'ink.background-primary',
  textStyle: 'label.03',
});

interface ApprovalAccountOption {
  id: string;
  account: ApprovalNamedAccount;
  bitcoinAddress?: string;
  fiatBalance?: string;
}

interface ApprovalAccountWallet {
  name: string;
  isLedger?: boolean;
  accounts: ApprovalAccountOption[];
}

function isChoosable({ account, bitcoinAddress }: ApprovalAccountOption) {
  if (!isPrintableAscii(account.address)) return false;
  return bitcoinAddress === undefined || isPrintableAscii(bitcoinAddress);
}

interface AccountWalletHeaderProps {
  id: string;
  name: string;
  isLedger?: boolean;
}

function AccountWalletHeader({ id, name, isLedger }: AccountWalletHeaderProps) {
  return (
    <Flex
      id={id}
      alignItems="center"
      gap="space.02"
      flexWrap="wrap"
      minHeight="32px"
      py="space.03"
      style={approvalContentInsetStyle}
    >
      <styled.span
        color="ink.text-primary"
        textStyle="label.01"
        minWidth={0}
        overflowWrap="anywhere"
        unicodeBidi="isolate"
      >
        {hasVisibleCharacter(name) ? name : unnamedWalletLabel}
      </styled.span>
      {isLedger && (
        <styled.span className={ledgerMark}>
          <styled.span display="inline-flex" aria-hidden>
            <LedgerIcon variant="small" color="ink.background-primary" />
          </styled.span>
          Ledger
        </styled.span>
      )}
    </Flex>
  );
}

interface AccountListItemProps {
  option: ApprovalAccountOption;
  walletId: string;
  isSelected: boolean;
  isCurrent: boolean;
  onFocusMove(id: string): void;
}

function AccountListItem({
  option,
  walletId,
  isSelected,
  isCurrent,
  onFocusMove,
}: AccountListItemProps) {
  const nameId = useId();
  const detailId = useId();
  const addressId = useId();
  const balanceId = useId();
  const hasBalance = option.fiatBalance !== undefined && hasVisibleCharacter(option.fiatBalance);
  const describedBy = [walletId, `${addressId}-0`];
  if (option.bitcoinAddress !== undefined) describedBy.push(`${addressId}-1`);
  if (hasBalance) describedBy.push(balanceId);
  return (
    <RadioGroup.Item
      value={option.id}
      disabled={!isChoosable(option)}
      className={accountOption}
      aria-labelledby={nameId}
      aria-describedby={describedBy.join(' ')}
      aria-current={isCurrent ? 'true' : undefined}
      onFocus={() => onFocusMove(option.id)}
    >
      <Flex
        alignItems="center"
        justifyContent="flex-end"
        flexWrap="wrap"
        gap="space.03"
        py="space.03"
        style={approvalContentInsetStyle}
      >
        <Box flex="1" minWidth={0} style={accountSummaryStyle}>
          <ApprovalAccountSummary
            account={option.account}
            bitcoinAddress={option.bitcoinAddress}
            badge={
              <>
                {isSelected && (
                  <styled.span display="inline-flex" flexShrink={0} aria-hidden>
                    <CheckmarkIcon variant="small" />
                  </styled.span>
                )}
                {isCurrent && <ApprovalBadge label="Current" variant="info" />}
              </>
            }
            detailId={detailId}
            nameId={nameId}
            addressIdPrefix={addressId}
            addressSeparator={sheetAddressSeparator}
            hasDecorativeAvatar
          />
        </Box>
        {hasBalance && (
          <styled.span
            id={balanceId}
            textStyle="label.02"
            textAlign="right"
            minWidth={0}
            maxWidth="40%"
            overflowWrap="anywhere"
            unicodeBidi="isolate"
          >
            <styled.span srOnly>{balanceLabel} </styled.span>
            {option.fiatBalance}
          </styled.span>
        )}
      </Flex>
    </RadioGroup.Item>
  );
}

const AccountListRow = memo(AccountListItem);

interface ApprovalAccountPickerSheetProps {
  wallets: ApprovalAccountWallet[];
  value: string;
  currentId?: string;
  returnFocusRef: RefObject<HTMLElement | null>;
  onValueChange(id: string): void;
  onApply(id: string): void;
  onDismiss(): void;
}

export function ApprovalAccountPickerSheet({
  wallets,
  value,
  currentId,
  returnFocusRef,
  onValueChange,
  onApply,
  onDismiss,
}: ApprovalAccountPickerSheetProps) {
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const isMovingByKey = useRef(false);
  const reported = useRef(value);
  const latestOnValueChange = useRef(onValueChange);
  const shownWallets = wallets.filter(wallet => wallet.accounts.length > 0);
  const hasChoice = shownWallets.some(wallet =>
    wallet.accounts.some(option => option.id === value && isChoosable(option))
  );

  useLayoutEffect(() => {
    reported.current = value;
    latestOnValueChange.current = onValueChange;
  });

  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const checked = listRef.current?.querySelector(checkedOption);
      if (checked) showInTrayBody(checked);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const report = useCallback((id: string) => {
    if (id === reported.current) return;
    reported.current = id;
    latestOnValueChange.current(id);
  }, []);

  const selectFocused = useCallback(
    (id: string) => {
      if (!isMovingByKey.current) return;
      isMovingByKey.current = false;
      report(id);
    },
    [report]
  );

  return (
    <ApprovalTray
      title={pickerSheetTitle}
      maxHeight={pickerSheetMaxHeight}
      isTall
      returnFocusRef={returnFocusRef}
      action={{
        label: applyLabel,
        isDisabled: !hasChoice,
        onClick() {
          onApply(value);
        },
      }}
      onDismiss={onDismiss}
    >
      {shownWallets.length === 0 && (
        <styled.p
          textStyle="body.02"
          color="ink.text-secondary"
          py="space.03"
          style={approvalContentInsetStyle}
        >
          {noAccountsLabel}
        </styled.p>
      )}
      <RadioGroup.Root
        asChild
        value={value}
        orientation="vertical"
        aria-label={pickerListLabel}
        onValueChange={report}
      >
        <Stack
          ref={listRef}
          gap="0"
          onKeyDownCapture={(event: KeyboardEvent) => {
            isMovingByKey.current = moveKeys.has(event.key);
          }}
          onPointerDownCapture={() => {
            isMovingByKey.current = false;
          }}
          onBlurCapture={(event: FocusEvent) => {
            if (!event.currentTarget.contains(event.relatedTarget)) isMovingByKey.current = false;
          }}
        >
          {shownWallets.map((wallet, walletIndex) => (
            <Box key={walletIndex}>
              <AccountWalletHeader
                id={`${listId}-wallet-${walletIndex}`}
                name={wallet.name}
                isLedger={wallet.isLedger}
              />
              {wallet.accounts.map((option, index) => (
                <AccountListRow
                  key={index}
                  option={option}
                  walletId={`${listId}-wallet-${walletIndex}`}
                  isSelected={option.id === value}
                  isCurrent={option.id === currentId}
                  onFocusMove={selectFocused}
                />
              ))}
            </Box>
          ))}
        </Stack>
      </RadioGroup.Root>
    </ApprovalTray>
  );
}
