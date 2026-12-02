import { SettingsSelectors } from '@tests/selectors/settings.selectors';
import { Box, Flex, styled } from 'leather-styles/jsx';

import { BasicTooltip, Caption, InfoCircleIcon, InlineIcon } from '@leather.io/ui';
import { truncateMiddle } from '@leather.io/utils';

import { useAccountDisplayName } from '@app/common/hooks/account/use-account-names';
import { useSwitchAccount } from '@app/common/hooks/account/use-switch-account';
import { AccountListItemLayout } from '@app/components/account/account-list-item.layout';
import { AccountNameLayout } from '@app/components/account/account-name';
import { PolicyTotalBalance } from '@app/components/account/policy-total-balance';
import { VaultAccountAvatar } from '@app/components/account/vault-account-avatar';
import { useStacksAccount } from '@app/store/accounts/blockchain/stacks/stacks-account.hooks';
import { type PolicyStore, parsePolicyParent } from '@app/store/policy/policy-store.utils';
import { usePolicyDisplayName } from '@app/store/policy/policy.selectors';

interface PolicyListItemProps {
  policy: PolicyStore;
  nonInteractive?: boolean;
  handleClose(): void;
  hideBalance?: boolean;
  unavailable?: boolean;
  showVaultConnection: boolean;
}
export function PolicyListItem({
  policy,
  nonInteractive,
  handleClose,
  hideBalance,
  unavailable,
  showVaultConnection,
}: PolicyListItemProps) {
  const { handleSwitchToPolicy, getIsPolicyActive } = useSwitchAccount(handleClose);
  const parent = parsePolicyParent(policy.parentAccountId);
  const signerAccount = useStacksAccount(parent);
  const { data: signerName } = useAccountDisplayName({
    address: signerAccount?.address,
    index: parent.accountIndex,
    fingerprint: parent.fingerprint,
  });
  const displayName = usePolicyDisplayName(policy);

  const avatar = <VaultAccountAvatar policy={policy} />;
  const balance = <PolicyTotalBalance policy={policy} />;

  function renderBalance() {
    if (hideBalance) return null;
    if (unavailable) return <styled.span color="ink.text-non-interactive">{balance}</styled.span>;
    return balance;
  }

  return (
    <AccountListItemLayout
      {...parent}
      selectionOverlay={{
        label: displayName ?? 'Vault account',
        contentInset: showVaultConnection ? 'space.06' : 'space.02',
      }}
      dataTestId={SettingsSelectors.SwitchAccountPolicyItem.replace('[id]', policy.id)}
      accountAddresses={
        unavailable ? (
          <Caption color="ink.text-secondary" whiteSpace="normal">
            Can't connect to this app
          </Caption>
        ) : (
          <Caption>{truncateMiddle(policy.address, 5)}</Caption>
        )
      }
      accountName={
        <Flex align="center" minWidth={0} textStyle="label.02">
          <AccountNameLayout color={unavailable ? 'ink.text-non-interactive' : undefined}>
            {displayName}
          </AccountNameLayout>
          <BasicTooltip label={`${signerName} is a signer for this vault.`} side="top" asChild>
            <InlineIcon
              icon={InfoCircleIcon}
              tone="subdued"
              placement="end"
              role="img"
              aria-label="Vault signer information"
              pointerEvents="auto"
              tabIndex={0}
            />
          </BasicTooltip>
        </Flex>
      }
      avatar={unavailable ? <Box opacity={0.5}>{avatar}</Box> : avatar}
      balanceLabel={renderBalance()}
      nonInteractive={nonInteractive}
      isLoading={false}
      isSelected={!unavailable && getIsPolicyActive(policy.id)}
      onSelectAccount={() => handleSwitchToPolicy(policy)}
    />
  );
}
