import { type ReactNode } from 'react';

import { Box, Stack, styled } from 'leather-styles/jsx';
import { CompactWarningNotice } from '~/components/compact-warning-notice';
import { TestnetNetworkBadge } from '~/components/network-status';
import { WhenClient } from '~/components/when-client';
import { Page } from '~/layouts/page/page';
import { useStacksAccount } from '~/store/addresses';

import { QuantumVaultCallout } from './components/quantum-vault-callout';
import { QuantumVaultFlowView } from './components/quantum-vault-flow';
import { quantumVaultContent } from './quantum-vault-content';
import { isMainnetAddress } from './utils/quantum-vault-amount';

interface QuantumVaultGateProps {
  owner: string | undefined;
  children: ReactNode;
}

export function QuantumVaultGate({ owner, children }: QuantumVaultGateProps) {
  if (!owner) {
    return (
      <styled.p maxWidth="60ch" textStyle="body.02" color="ink.text-secondary">
        {quantumVaultContent.connectPrompt}
      </styled.p>
    );
  }

  if (isMainnetAddress(owner)) {
    return (
      <QuantumVaultCallout variant="warning" data-testid="quantum-vault-mainnet">
        {quantumVaultContent.mainnetMessage}
      </QuantumVaultCallout>
    );
  }

  return children;
}

export function QuantumVaultNetworkNotice() {
  return (
    <CompactWarningNotice label={quantumVaultContent.testnetBadge} size="sm">
      {quantumVaultContent.testnetNotice}
    </CompactWarningNotice>
  );
}

interface QuantumVaultPageProps extends QuantumVaultGateProps {
  contentMaxWidth?: number;
}

export function QuantumVaultPage({ owner, children, contentMaxWidth }: QuantumVaultPageProps) {
  const isTestnetConnected = Boolean(owner && !isMainnetAddress(owner));

  return (
    <Page color="ink.text-primary">
      <Page.Header
        title={quantumVaultContent.title}
        titleAccessory={
          <Box display={['none', null, null, 'block']} flexShrink={0} ml="space.01">
            <QuantumVaultNetworkNotice />
          </Box>
        }
      >
        <TestnetNetworkBadge
          connected={isTestnetConnected}
          label={quantumVaultContent.testnetBadge}
          display={['none', 'none', 'inline-flex']}
          mr="space.03"
        />
      </Page.Header>
      <Box style={{ maxWidth: contentMaxWidth }} pb="space.09">
        <Box display={['block', null, null, 'none']}>
          <QuantumVaultNetworkNotice />
        </Box>
        <Page.Content mt={['space.04', null, 'space.02', 'space.07']}>
          <Stack gap="space.04">
            <TestnetNetworkBadge
              connected={isTestnetConnected}
              label={quantumVaultContent.testnetBadge}
              display={['inline-flex', 'inline-flex', 'none']}
              alignSelf="flex-start"
            />
            <WhenClient>
              <QuantumVaultGate owner={owner}>{children}</QuantumVaultGate>
            </WhenClient>
          </Stack>
        </Page.Content>
      </Box>
    </Page>
  );
}

export function QuantumVault() {
  const owner = useStacksAccount()?.address;

  return (
    <QuantumVaultPage owner={owner}>
      {owner && <QuantumVaultFlowView key={owner} owner={owner} />}
    </QuantumVaultPage>
  );
}
