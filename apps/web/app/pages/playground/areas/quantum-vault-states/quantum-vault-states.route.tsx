import { WhenClient } from '~/components/when-client';

import { QuantumVaultStatesPage } from './quantum-vault-states.page';

export default function QuantumVaultStatesRoute() {
  return (
    <WhenClient>
      <QuantumVaultStatesPage />
    </WhenClient>
  );
}
