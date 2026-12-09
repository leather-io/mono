import type { Ref } from 'react';

import { Box, Flex, HStack, Stack, styled } from 'leather-styles/jsx';

import { BulletSeparator, Caption, ItemLayout, LedgerIcon } from '@leather.io/ui';

import { truncateMiddle } from './approval-format';
import { AccountAvatar, ApprovalAccountPicker } from './approval-identity';
import { ApprovalTray } from './approval-tray';
import type { ApprovalAccount } from './approval-types';

interface ApprovalAccountPickerButtonProps {
  account: ApprovalAccount;
  caption?: string;
  isConnected?: boolean;
  isOpen: boolean;
  onClick(): void;
  triggerRef?: Ref<HTMLButtonElement>;
}

export function ApprovalAccountPickerButton({
  account,
  caption,
  isConnected,
  isOpen,
  onClick,
  triggerRef,
}: ApprovalAccountPickerButtonProps) {
  return (
    <styled.button
      ref={triggerRef}
      type="button"
      width="100%"
      textAlign="left"
      aria-label={`Change account, currently ${account.name}`}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      onClick={onClick}
    >
      <ApprovalAccountPicker account={account} caption={caption} isConnected={isConnected} />
    </styled.button>
  );
}

const pickerSheetMaxHeight = 'calc(100% - 64px)';

const softwareWalletName = 'Wallet 1';
const ledgerWalletName = 'Ledger wallet';

interface AccountWalletGroup {
  name: string;
  isLedger: boolean;
  accounts: ApprovalAccount[];
}

function groupAccountsByWallet(accounts: ApprovalAccount[]): AccountWalletGroup[] {
  const groups: AccountWalletGroup[] = [
    {
      name: softwareWalletName,
      isLedger: false,
      accounts: accounts.filter(option => option.signer === 'software'),
    },
    {
      name: ledgerWalletName,
      isLedger: true,
      accounts: accounts.filter(option => option.signer === 'ledger'),
    },
  ];
  return groups.filter(group => group.accounts.length > 0);
}

interface AccountWalletHeaderProps {
  name: string;
  isLedger: boolean;
}

function AccountWalletHeader({ name, isLedger }: AccountWalletHeaderProps) {
  return (
    <Flex alignItems="center" gap="space.02" minHeight="32px" px="space.05" py="space.03">
      <styled.span
        color="ink.text-primary"
        textStyle="label.01"
        minWidth={0}
        overflow="hidden"
        whiteSpace="nowrap"
        textOverflow="ellipsis"
      >
        {name}
      </styled.span>
      {isLedger && (
        <styled.span
          display="inline-flex"
          alignItems="center"
          gap="space.01"
          flexShrink={0}
          px="space.02"
          py="2px"
          borderRadius="round"
          bg="ink.text-primary"
          color="ink.background-primary"
          textStyle="label.03"
        >
          <LedgerIcon variant="small" color="ink.background-primary" />
          Ledger
        </styled.span>
      )}
    </Flex>
  );
}

interface AccountAddressesProps {
  account: ApprovalAccount;
  bitcoinAddress?: string;
}

function AccountAddresses({ account, bitcoinAddress }: AccountAddressesProps) {
  return (
    <HStack alignItems="center" color="ink.text-subdued" gap="space.02" whiteSpace="nowrap">
      <BulletSeparator>
        <Caption title={account.address}>{truncateMiddle(account.address, 4)}</Caption>
        {bitcoinAddress ? (
          <Caption title={bitcoinAddress}>{truncateMiddle(bitcoinAddress, 4)}</Caption>
        ) : null}
      </BulletSeparator>
    </HStack>
  );
}

interface AccountListItemProps {
  account: ApprovalAccount;
  bitcoinAddress?: string;
  isSelected: boolean;
  onSelect(): void;
}

function AccountListItem({ account, bitcoinAddress, isSelected, onSelect }: AccountListItemProps) {
  return (
    <Box px="space.05" py="space.03">
      <styled.button
        type="button"
        display="block"
        width="100%"
        textAlign="left"
        cursor="pointer"
        aria-current={isSelected || undefined}
        onClick={onSelect}
      >
        <ItemLayout
          isSelected={isSelected}
          img={<AccountAvatar account={account} size="lg" hasTile />}
          titleLeft={account.name}
          titleRight={account.balance?.fiat}
          captionLeft={<AccountAddresses account={account} bitcoinAddress={bitcoinAddress} />}
        />
      </styled.button>
    </Box>
  );
}

interface ApprovalAccountPickerSheetProps {
  accounts: ApprovalAccount[];
  account: ApprovalAccount;
  bitcoinAddresses?: string[];
  onSelect(account: ApprovalAccount): void;
  onDismiss(): void;
}

export function ApprovalAccountPickerSheet({
  accounts,
  account,
  bitcoinAddresses,
  onSelect,
  onDismiss,
}: ApprovalAccountPickerSheetProps) {
  return (
    <ApprovalTray
      title="Select account"
      maxHeight={pickerSheetMaxHeight}
      isTall
      onDismiss={onDismiss}
    >
      <Stack gap="0">
        {groupAccountsByWallet(accounts).map(group => (
          <Box key={group.name}>
            <AccountWalletHeader name={group.name} isLedger={group.isLedger} />
            {group.accounts.map(option => (
              <AccountListItem
                key={option.address}
                account={option}
                bitcoinAddress={bitcoinAddresses?.[option.index]}
                isSelected={option.address === account.address}
                onSelect={() => onSelect(option)}
              />
            ))}
          </Box>
        ))}
      </Stack>
    </ApprovalTray>
  );
}
