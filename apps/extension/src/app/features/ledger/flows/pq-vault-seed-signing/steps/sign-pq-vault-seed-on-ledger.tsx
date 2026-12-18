import { pqVaultSeedMessage } from '@leather.io/stacks';

import { ApproveLedgerOperationLayout } from '../../../generic-steps/approve-ledger-operation/approve-ledger-operation.layout';
import { useHasApprovedOperation } from '../../../hooks/use-has-approved-transaction';

interface SignPqVaultSeedOnLedgerProps {
  isNextKey: boolean;
}
export function SignPqVaultSeedOnLedger({ isNextKey }: SignPqVaultSeedOnLedgerProps) {
  const hasApprovedOperation = useHasApprovedOperation();
  return (
    <ApproveLedgerOperationLayout
      description={
        isNextKey
          ? `Approve ${pqVaultSeedMessage} on your Ledger again to derive the next vault key`
          : `Approve ${pqVaultSeedMessage} on your Ledger to derive the vault key`
      }
      details={[['Text', pqVaultSeedMessage]]}
      status={hasApprovedOperation ? 'approved' : 'awaiting-approval'}
    />
  );
}
