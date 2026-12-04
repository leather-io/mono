import { Box, Flex } from 'leather-styles/jsx';

import { Avatar, VaultIcon } from '@leather.io/ui';
import alien from '@leather.io/ui/assets/icons/account-avatars/alien-24-24.svg?url';
import bank from '@leather.io/ui/assets/icons/account-avatars/bank-24-24.svg?url';
import inbox from '@leather.io/ui/assets/icons/account-avatars/box-24-24.svg?url';
import car from '@leather.io/ui/assets/icons/account-avatars/car-24-24.svg?url';
import code from '@leather.io/ui/assets/icons/account-avatars/code-24-24.svg?url';
import palette from '@leather.io/ui/assets/icons/account-avatars/color-palette-24-24.svg?url';
import flag from '@leather.io/ui/assets/icons/account-avatars/flag-24-24.svg?url';
import folder from '@leather.io/ui/assets/icons/account-avatars/folder-24-24.svg?url';
import gift from '@leather.io/ui/assets/icons/account-avatars/gift-24-24.svg?url';
import heart from '@leather.io/ui/assets/icons/account-avatars/heart-24-24.svg?url';
import home from '@leather.io/ui/assets/icons/account-avatars/home-24-24.svg?url';
import orange from '@leather.io/ui/assets/icons/account-avatars/orange-24-24.svg?url';
import person from '@leather.io/ui/assets/icons/account-avatars/person-24-24.svg?url';
import piggybank from '@leather.io/ui/assets/icons/account-avatars/piggybank-24-24.svg?url';
import pizza from '@leather.io/ui/assets/icons/account-avatars/pizza-24-24.svg?url';
import rocket from '@leather.io/ui/assets/icons/account-avatars/rocket-24-24.svg?url';
import saturn from '@leather.io/ui/assets/icons/account-avatars/saturn-24-24.svg?url';
import smile from '@leather.io/ui/assets/icons/account-avatars/smile-24-24.svg?url';
import space from '@leather.io/ui/assets/icons/account-avatars/space-24-24.svg?url';
import sparkles from '@leather.io/ui/assets/icons/account-avatars/sparkles-24-24.svg?url';
import zap from '@leather.io/ui/assets/icons/account-avatars/zap-24-24.svg?url';

import { type PolicyStore } from '@app/store/policy/policy-store.utils';

import { AccountTypeBadge } from './account-type-badge';
import blueTheme from './vault-themes/blue.jpg';
import bronzeTheme from './vault-themes/bronze.jpg';
import greenTheme from './vault-themes/green.jpg';
import orangeTheme from './vault-themes/orange.jpg';

const icons = new Map(
  Object.entries({
    alien,
    bank,
    car,
    code,
    flag,
    folder,
    gift,
    heart,
    home,
    inbox,
    orange,
    palette,
    person,
    piggybank,
    pizza,
    rocket,
    saturn,
    smile,
    space,
    sparkles,
    zap,
  })
);
const themes = new Map([
  ['Blue', blueTheme],
  ['Bronze', bronzeTheme],
  ['Green', greenTheme],
  ['Orange', orangeTheme],
]);

interface VaultAccountAvatarProps {
  policy: Pick<PolicyStore, 'icon' | 'theme'>;
  compact?: boolean;
}

export function VaultAccountAvatar({ policy, compact }: VaultAccountAvatarProps) {
  const icon = (policy.icon && icons.get(policy.icon)) || piggybank;
  const theme = (policy.theme && themes.get(policy.theme)) || blueTheme;
  const indicatorSize = compact ? 10 : 12;

  return (
    <Flex boxSize={compact ? '32px' : '48px'} align="center" justify="center" flexShrink={0}>
      <Box position="relative">
        <Avatar
          size={compact ? 'md' : 'lg'}
          variant="square"
          image={theme}
          imageAlt=""
          bg="ink.text-secondary"
          outlineColor="ink.component-background-hover"
        />
        <Flex position="absolute" inset={0} align="center" justify="center" aria-hidden>
          <Box
            boxSize={compact ? '16px' : '22px'}
            bg="white"
            style={{ mask: `url("${icon}") center / contain no-repeat` }}
          />
        </Flex>
        <AccountTypeBadge label="Vault account" compact={compact}>
          <VaultIcon
            variant="small"
            width={indicatorSize}
            height={indicatorSize}
            color="ink.background-primary"
            aria-hidden
          />
        </AccountTypeBadge>
      </Box>
    </Flex>
  );
}
