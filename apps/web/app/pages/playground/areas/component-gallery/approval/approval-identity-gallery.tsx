import { type ComponentProps } from 'react';

import { Flex } from 'leather-styles/jsx';

import {
  ApprovalAccountAvatar,
  ApprovalOriginName,
  ApprovalRecipientAvatar,
  ApprovalRequesterIcon,
  ApprovalStatusLabel,
} from '@leather.io/ui';

import { Section, Slot } from '../gallery-layout';
import { type GalleryAccount, softwareAccount } from './approval-gallery-fixtures';

type StatusTone = NonNullable<ComponentProps<typeof ApprovalStatusLabel>['tone']>;

const galleryAccounts: { label: string; account: GalleryAccount }[] = [
  { label: 'software', account: softwareAccount },
  { label: 'ledger', account: { icon: 'rocket', signer: 'ledger' } },
  { label: 'vault', account: { ...softwareAccount, vault: { name: 'Team Treasury' } } },
  {
    label: 'ledger vault',
    account: { icon: 'rocket', signer: 'ledger', vault: { name: 'Team Treasury' } },
  },
];

const accountIconNames: GalleryAccount['icon'][] = [
  'pizza',
  'sparkles',
  'piggyBank',
  'orange',
  'car',
  'alien',
  'saturn',
  'bank',
  'rocket',
  'folder',
  'smile',
  'code',
  'zap',
  'gift',
  'colorPalette',
  'home',
  'space',
  'box',
  'heart',
  'flag',
];

const requesterOrigins = [
  'https://app.leather.io',
  'https://www.bitflow.finance',
  'http://localhost:3000',
  'not an origin',
];

const galleryOrigins = [
  'https://app.bitflow.finance',
  'https://app.bitflow.finance:8443',
  'https://xn--lather-3of.io',
  'https://staging.preview.swap.app.very-long-subdomain.bitflow.finance:8443',
  'https://leather.io.wallet-login.example.co.uk',
  'http://localhost:3000',
  'https://leather.io@evil.com',
  'not an origin',
];

const originSlotWidths = ['280px', '200px', '120px'];

const statusTones: StatusTone[] = ['neutral', 'info', 'success', 'warning', 'error'];

export function ApprovalIdentityGallery() {
  return (
    <Section
      title="Approval identity"
      note="Account, recipient and site avatars, origin names and status labels from @leather.io/ui."
    >
      <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start" color="ink.text-primary">
        <Slot label="ApprovalAccountAvatar — md and lg: software, Ledger, vault, with tile">
          <Flex direction="column" gap="space.03">
            {galleryAccounts.map(({ label, account }) => (
              <Flex key={label} gap="space.03" alignItems="center">
                <ApprovalAccountAvatar account={account} />
                <ApprovalAccountAvatar account={account} size="lg" />
              </Flex>
            ))}
            <Flex gap="space.03" alignItems="center" p="space.03" bg="ink.background-secondary">
              <ApprovalAccountAvatar account={softwareAccount} hasTile />
              <ApprovalAccountAvatar account={softwareAccount} size="lg" hasTile />
            </Flex>
          </Flex>
        </Slot>
        <Slot label="ApprovalAccountAvatar — the twenty icons">
          <Flex gap="space.02" flexWrap="wrap">
            {accountIconNames.map(icon => (
              <ApprovalAccountAvatar key={icon} account={{ ...softwareAccount, icon }} size="lg" />
            ))}
          </Flex>
        </Slot>
        <Slot label="ApprovalRecipientAvatar — sm and md">
          <Flex gap="space.03" alignItems="center">
            <ApprovalRecipientAvatar size="sm" />
            <ApprovalRecipientAvatar />
          </Flex>
        </Slot>
        <Slot label="ApprovalRequesterIcon — Leather, https site, not https, unknown">
          <Flex gap="space.03" alignItems="center">
            {requesterOrigins.map(origin => (
              <ApprovalRequesterIcon key={origin} origin={origin} />
            ))}
          </Flex>
        </Slot>
        {originSlotWidths.map(width => (
          <Slot
            key={width}
            label={`ApprovalOriginName at ${width} — short, port, IDN, long, look-alike, not https, user info, unknown`}
          >
            <Flex direction="column" gap="space.02" style={{ width }}>
              {galleryOrigins.map(origin => (
                <ApprovalOriginName key={origin} origin={origin} />
              ))}
            </Flex>
          </Slot>
        ))}
        <Slot label="ApprovalStatusLabel — five tones">
          <Flex gap="space.04" flexWrap="wrap">
            {statusTones.map(tone => (
              <ApprovalStatusLabel key={tone} tone={tone}>
                {tone}
              </ApprovalStatusLabel>
            ))}
          </Flex>
        </Slot>
      </Flex>
    </Section>
  );
}
