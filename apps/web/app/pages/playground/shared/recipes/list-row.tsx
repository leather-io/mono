import type { ReactElement, ReactNode } from 'react';

import { Box, HStack, styled } from 'leather-styles/jsx';

import {
  Avatar,
  BasicTooltip,
  IconButton,
  InlineIcon,
  type InlineIconProps,
  ItemLayout,
  Pressable,
  UserIcon,
} from '@leather.io/ui';
import { truncateMiddle } from '@leather.io/utils';

import { defineRecipeMeta } from './recipe-meta';

export const listRowMeta = defineRecipeMeta({
  name: 'List row (AssetRow, AccountRow, AddressRow)',
  mirrors:
    'apps/extension/src/app/components/crypto-asset-item/crypto-asset-item.layout.tsx, components/account/account-list-item.layout.tsx, pages/receive/components/receive-item.tsx',
  useWhen: [
    'A pickable or openable asset, account or address in a list',
    'Default: no chevron. navigates + onClick: the row opens a deeper view that exists in the flow (token details, a contact page). Only then it shows a chevron',
    'actions: up to two icon actions (copy, QR) inside the row; the row keeps one hover',
  ],
  dontUseWhen: [
    {
      situation: 'A pick row that selects and returns',
      use: 'the same row without navigates (no chevron)',
    },
    {
      situation: 'A list whose detail view is not designed yet (address book entry)',
      use: 'no navigates until the detail screen exists; say so in NOTES.md',
    },
    {
      situation: 'An important action on a row (Save this address)',
      use: 'a labelled Button under the row, or PageActions for a screen-level action, not a bare + icon',
    },
    { situation: 'Key-value facts on a review', use: 'ReviewRow' },
    { situation: 'A primary screen action such as Add or Save', use: 'the page footer, not a row' },
  ],
});

interface RowAction {
  label: string;
  icon: ReactElement;
  onClick(): void;
}

interface ListRowProps {
  title: ReactNode;
  caption?: ReactNode;
  leading?: ReactNode;
  value?: ReactNode;
  valueCaption?: ReactNode;
  isSelected?: boolean;
  navigates?: boolean;
  actions?: RowAction[];
  onClick?(): void;
}

function actionsWidth(count: number) {
  return `calc(${count} * 40px + ${count - 1} * 4px - 8px)`;
}

function ListRow({
  title,
  caption,
  leading,
  value,
  valueCaption,
  isSelected,
  navigates = false,
  actions,
  onClick,
}: ListRowProps) {
  const rowActions = actions ?? [];
  const hasActions = rowActions.length > 0;
  const content = (
    <ItemLayout
      columnGap={value || valueCaption || navigates ? 'space.02' : 'space.00'}
      img={leading}
      titleLeft={title}
      captionLeft={caption ?? null}
      titleRight={hasActions ? null : value}
      captionRight={hasActions ? null : valueCaption}
      isSelected={isSelected}
      showChevron={navigates && Boolean(onClick) && !hasActions}
    />
  );
  if (!hasActions) {
    if (!onClick) return <Box my="space.02">{content}</Box>;
    return (
      <Pressable my="space.02" onClick={onClick}>
        {content}
      </Pressable>
    );
  }
  return (
    <Box className="group" position="relative" my="space.02">
      {onClick ? (
        <Pressable
          onClick={onClick}
          pr={actionsWidth(rowActions.length)}
          _groupHover={{ _before: { bg: 'ink.component-background-hover' } }}
        >
          {content}
        </Pressable>
      ) : (
        <Box pr={actionsWidth(rowActions.length)}>{content}</Box>
      )}
      <HStack
        gap="space.01"
        position="absolute"
        right="-space.02"
        top="50%"
        transform="translateY(-50%)"
        zIndex={1}
      >
        {rowActions.map(action => (
          <BasicTooltip key={action.label} label={action.label} asChild>
            <IconButton
              icon={action.icon}
              aria-label={action.label}
              onClick={action.onClick}
              _hover={onClick ? { bg: 'transparent' } : undefined}
            />
          </BasicTooltip>
        ))}
      </HStack>
    </Box>
  );
}

interface AssetRowProps {
  icon: ReactNode;
  name: string;
  symbol: string;
  balance: string;
  fiat: string;
  balanceIcon?: InlineIconProps['icon'];
  navigates?: boolean;
  onClick?(): void;
}

export function AssetRow({
  icon,
  name,
  symbol,
  balance,
  fiat,
  balanceIcon,
  navigates,
  onClick,
}: AssetRowProps) {
  return (
    <ListRow
      leading={icon}
      title={
        <styled.span textStyle="label.01" overflow="hidden" textOverflow="ellipsis">
          {name}
        </styled.span>
      }
      caption={
        <styled.span textStyle="label.03" color="ink.text-primary">
          {symbol}
        </styled.span>
      }
      value={<styled.span textStyle="label.01">{fiat}</styled.span>}
      valueCaption={
        <styled.span textStyle="label.03" color="ink.text-primary">
          {balanceIcon ? <InlineIcon icon={balanceIcon} placement="start" /> : null}
          {balance}
        </styled.span>
      }
      navigates={navigates}
      onClick={onClick}
    />
  );
}

interface AccountRowProps {
  avatar: ReactNode;
  name: string;
  address: string;
  balance?: string;
  isSelected?: boolean;
  onClick?(): void;
}

export function AccountRow({
  avatar,
  name,
  address,
  balance,
  isSelected,
  onClick,
}: AccountRowProps) {
  return (
    <ListRow
      leading={avatar}
      title={name}
      caption={truncateMiddle(address, 4)}
      value={balance}
      isSelected={isSelected}
      onClick={onClick}
    />
  );
}

interface AddressRowProps {
  address: string;
  name?: string;
  leading?: ReactNode;
  note?: string;
  navigates?: boolean;
  actions?: RowAction[];
  onClick?(): void;
}

export function AddressRow({
  address,
  name,
  leading,
  note,
  navigates,
  actions,
  onClick,
}: AddressRowProps) {
  const short = truncateMiddle(address, 4);
  const caption = name ? [short, note].filter(Boolean).join(' · ') : note;
  return (
    <ListRow
      leading={leading ?? <Avatar icon={<UserIcon />} />}
      title={name ?? short}
      caption={
        caption ? (
          <styled.span
            textStyle="caption.01"
            color="ink.text-secondary"
            whiteSpace="normal"
            overflowWrap="anywhere"
          >
            {caption}
          </styled.span>
        ) : null
      }
      navigates={navigates}
      actions={actions}
      onClick={onClick}
    />
  );
}
