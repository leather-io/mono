import { Stack } from 'leather-styles/jsx';

import { Tabs } from '@leather.io/ui';
import { assertUnreachable } from '@leather.io/utils';

import { type QuantumVaultFlow, useQuantumVaultFlow } from '../hooks/use-quantum-vault-flow';
import { QuantumVaultAbout } from './quantum-vault-about';
import { QuantumVaultAmountStep } from './quantum-vault-amount-step';
import { QuantumVaultBalances, type VaultBalanceAppearance } from './quantum-vault-balances';
import { QuantumVaultManageStep } from './quantum-vault-manage-step';
import { QuantumVaultReviewStep } from './quantum-vault-review-step';
import {
  QuantumVaultStepRail,
  type VaultStepAppearance,
  getVaultStep,
} from './quantum-vault-step-rail';
import { QuantumVaultVaultStep } from './quantum-vault-vault-step';

interface QuantumVaultFlowViewProps {
  owner: string;
}

export function QuantumVaultFlowView({ owner }: QuantumVaultFlowViewProps) {
  const flow = useQuantumVaultFlow(owner);
  return <QuantumVaultFlowContent flow={flow} />;
}

interface QuantumVaultFlowContentProps {
  flow: QuantumVaultFlow;
  balanceAppearance?: VaultBalanceAppearance;
  stepAppearance?: VaultStepAppearance;
}

export function QuantumVaultFlowContent({
  flow,
  balanceAppearance = 'divided',
  stepAppearance = 'numbered',
}: QuantumVaultFlowContentProps) {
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
    <Stack gap="space.05">
      <QuantumVaultBalances
        appearance={balanceAppearance}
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
      <Tabs.Root
        value={String(flow.step)}
        activationMode="manual"
        onValueChange={value => {
          const next = getVaultStep(value);
          if (next !== undefined && flow.reachedSteps.includes(next)) flow.selectStep(next);
        }}
      >
        <Stack
          gap="0"
          borderWidth={1}
          borderStyle="solid"
          borderColor="ink.border-default"
          borderRadius="md"
          overflow="hidden"
          bg="ink.background-primary"
        >
          <QuantumVaultStepRail
            currentStep={flow.step}
            reachedSteps={flow.reachedSteps}
            isLocked={!!flow.signing}
            appearance={stepAppearance}
          />
          {renderStep()}
        </Stack>
      </Tabs.Root>
      <QuantumVaultAbout step={flow.step} />
    </Stack>
  );
}
