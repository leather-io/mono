import { Stack } from 'leather-styles/jsx';

import { assertUnreachable } from '@leather.io/utils';

import { useQuantumVaultFlow } from '../hooks/use-quantum-vault-flow';
import { QuantumVaultAbout } from './quantum-vault-about';
import { QuantumVaultAmountStep } from './quantum-vault-amount-step';
import { QuantumVaultBalances } from './quantum-vault-balances';
import { QuantumVaultManageStep } from './quantum-vault-manage-step';
import { QuantumVaultReviewStep } from './quantum-vault-review-step';
import { QuantumVaultStepRail } from './quantum-vault-step-rail';
import { QuantumVaultVaultStep } from './quantum-vault-vault-step';

interface QuantumVaultFlowViewProps {
  owner: string;
}

export function QuantumVaultFlowView({ owner }: QuantumVaultFlowViewProps) {
  const flow = useQuantumVaultFlow(owner);
  const { reads } = flow;

  function renderStep() {
    switch (flow.step) {
      case 1:
        return <QuantumVaultVaultStep flow={flow} />;
      case 2:
        return <QuantumVaultAmountStep flow={flow} />;
      case 3:
        return <QuantumVaultReviewStep flow={flow} />;
      case 4:
        return <QuantumVaultManageStep flow={flow} />;
      default:
        return assertUnreachable(flow.step);
    }
  }

  return (
    <Stack gap="space.07">
      <QuantumVaultBalances
        availableMicroStx={reads.stxBalance.data?.availableMicroStx}
        lockedMicroStx={reads.stxBalance.data?.lockedMicroStx}
        isStxBalanceLoading={reads.stxBalance.isLoading}
        isStxBalanceError={reads.stxBalance.isError}
        vaultedMicroStx={reads.vaultedBalance.data}
        isVaultedLoading={reads.vaultedBalance.isLoading}
        isVaultedError={reads.vaultedBalance.isError}
        readAt={reads.readAt}
        onRefresh={() => void reads.refresh()}
      />
      <Stack gap="0">
        <QuantumVaultStepRail
          currentStep={flow.step}
          reachedSteps={flow.reachedSteps}
          isLocked={!!flow.signing}
          onSelectStep={flow.selectStep}
        />
        {renderStep()}
      </Stack>
      <QuantumVaultAbout step={flow.step} />
    </Stack>
  );
}
