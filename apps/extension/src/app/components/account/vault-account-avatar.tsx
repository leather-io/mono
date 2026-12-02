import { Flex } from 'leather-styles/jsx';

import { Avatar, VaultIcon } from '@leather.io/ui';

interface VaultAccountAvatarProps {
  compact?: boolean;
}

export function VaultAccountAvatar({ compact }: VaultAccountAvatarProps) {
  return (
    <Flex
      boxSize={compact ? '32px' : '48px'}
      align="center"
      justify="center"
      flexShrink={0}
      role="img"
      aria-label="Vault account"
    >
      <Avatar
        size={compact ? 'md' : 'lg'}
        variant="square"
        bg="ink.component-background-default"
        icon={
          <VaultIcon
            variant={compact ? 'small' : 'medium'}
            color="ink.text-primary"
            transform="translate(0 1)"
            aria-hidden
          />
        }
      />
    </Flex>
  );
}
