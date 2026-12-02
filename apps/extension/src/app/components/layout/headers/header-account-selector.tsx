import { SettingsSelectors } from '@tests/selectors/settings.selectors';
import { Box, Flex } from 'leather-styles/jsx';

import { ChevronDownIcon, Link } from '@leather.io/ui';

import { AccountNameLayout } from '@app/components/account/account-name';
import { VaultAccountAvatar } from '@app/components/account/vault-account-avatar';
import { useHomePageState } from '@app/pages/home/use-home-page-state';
import { useCurrentPolicy } from '@app/store/policy/policy.selectors';

export function HeaderAccountSelector() {
  const policy = useCurrentPolicy();
  const { isFetchingBnsName, name, toggleSwitchAccount } = useHomePageState();
  return (
    <Flex flexDir="row" justify="space-between" align="center" minWidth={0}>
      <Link
        _before={{ bg: 'transparent' }}
        _hover={{ color: 'ink.action-primary-hover' }}
        data-testid={SettingsSelectors.SigningAccountCard}
        onClick={toggleSwitchAccount}
        variant="text"
        maxWidth="100%"
        minWidth={0}
        overflow={policy ? undefined : 'hidden'}
      >
        <Flex align="center" minWidth={0} overflow={policy ? undefined : 'hidden'}>
          {policy && (
            <Box mr="space.02" flexShrink={0}>
              <VaultAccountAvatar policy={policy} compact />
            </Box>
          )}
          <AccountNameLayout
            isLoading={isFetchingBnsName}
            data-testid={SettingsSelectors.CurrentAccountDisplayName}
            textStyle="label.01"
          >
            {name}
          </AccountNameLayout>

          <Box mt="space.01" ml="space.02" flexShrink={0}>
            <ChevronDownIcon variant="small" />
          </Box>
        </Flex>
      </Link>
    </Flex>
  );
}
