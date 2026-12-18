import { Box, Stack, styled } from 'leather-styles/jsx';
import { WhenClient } from '~/components/when-client';
import { Page } from '~/layouts/page/page';
import { useLeatherConnect } from '~/store/addresses';

import { Callout, NetworkModeBadge } from '@leather.io/ui';

import { QuantumVaultFlowView } from './components/quantum-vault-flow';
import { quantumVaultContent } from './quantum-vault-content';
import { isMainnetAddress } from './utils/quantum-vault-amount';

function QuantumVaultBody() {
  const { stacksAccount } = useLeatherConnect();
  const owner = stacksAccount?.address;

  if (!owner) {
    return (
      <styled.p textStyle="body.02" color="ink.text-secondary">
        {quantumVaultContent.connectPrompt}
      </styled.p>
    );
  }

  if (isMainnetAddress(owner)) {
    return (
      <Callout variant="warning" data-testid="quantum-vault-mainnet">
        {quantumVaultContent.mainnetMessage}
      </Callout>
    );
  }

  return <QuantumVaultFlowView key={owner} owner={owner} />;
}

export function QuantumVault() {
  return (
    <Page>
      <Page.Header title={quantumVaultContent.title}>
        <NetworkModeBadge isVisible name={quantumVaultContent.testnetBadge} mr="space.03" />
      </Page.Header>
      <Box maxWidth="720px" mt="space.05" pb="space.09">
        <Stack gap="space.05">
          <Callout variant="info">{quantumVaultContent.testnetCallout}</Callout>
          <WhenClient>
            <QuantumVaultBody />
          </WhenClient>
        </Stack>
      </Box>
    </Page>
  );
}
