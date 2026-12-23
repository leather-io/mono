import { assertUnreachable } from '@leather.io/utils';

export type VaultAction = 'create' | 'deposit' | 'withdraw' | 'rotate';

export type VaultRequestKind =
  | 'vault-key'
  | 'vault-key-check'
  | 'vault-signature-withdraw'
  | 'vault-signature-rotate'
  | 'register-tx'
  | 'deposit-tx'
  | 'withdraw-tx'
  | 'rotate-tx';

type StoredVaultAction = 'withdraw-stx' | 'rotate-key';

interface GetVaultRequestPlanArgs {
  action: VaultAction;
  isKeyVerified: boolean;
  hasRegisterSubmitted: boolean;
  unsentSignatureAction: StoredVaultAction | null;
}

export function getVaultRequestPlan({
  action,
  isKeyVerified,
  hasRegisterSubmitted,
  unsentSignatureAction,
}: GetVaultRequestPlanArgs): VaultRequestKind[] {
  if (unsentSignatureAction === 'withdraw-stx') return ['withdraw-tx'];
  if (unsentSignatureAction === 'rotate-key') return ['rotate-tx'];
  switch (action) {
    case 'create':
      if (hasRegisterSubmitted) return ['deposit-tx'];
      return ['vault-key', 'register-tx', 'deposit-tx'];
    case 'deposit':
      if (isKeyVerified || hasRegisterSubmitted) return ['deposit-tx'];
      return ['vault-key-check', 'deposit-tx'];
    case 'withdraw':
      return ['vault-signature-withdraw', 'withdraw-tx'];
    case 'rotate':
      return ['vault-signature-rotate', 'rotate-tx'];
    default:
      return assertUnreachable(action);
  }
}

export function getVaultActionForStoredSignature(action: StoredVaultAction): VaultAction {
  return action === 'withdraw-stx' ? 'withdraw' : 'rotate';
}

export function formatRequestCount(count: number): string {
  return count === 1 ? '1 request' : `${count} requests`;
}

interface VaultActionAvailabilityArgs {
  hasVault: boolean | null;
  hasRegisterSubmitted: boolean;
  isVaultCallPending: boolean;
  isPendingVaultCallUnknown: boolean;
  leaf: number | null;
}

export const lastVaultLeaf = 31;
export const vaultLeavesPerKey = 32;

export function getVaultActionAvailability({
  hasVault,
  hasRegisterSubmitted,
  isVaultCallPending,
  isPendingVaultCallUnknown,
  leaf,
}: VaultActionAvailabilityArgs): { deposit: boolean; withdraw: boolean; rotate: boolean } {
  if (hasVault === null) return { deposit: false, withdraw: false, rotate: false };
  const canRequestVaultSignature = !isVaultCallPending && !isPendingVaultCallUnknown;
  if (!hasVault) {
    return {
      deposit: hasRegisterSubmitted || canRequestVaultSignature,
      withdraw: false,
      rotate: false,
    };
  }
  return {
    deposit: true,
    withdraw: canRequestVaultSignature && leaf !== null && leaf < lastVaultLeaf,
    rotate: canRequestVaultSignature,
  };
}
