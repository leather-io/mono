import { useQuery } from '@tanstack/react-query';
import {
  type QuantumVaultFlow,
  type VaultActivity,
  type VaultRequestActivity,
} from '~/features/quantum-vault/hooks/use-quantum-vault-flow';
import { type VaultState } from '~/features/quantum-vault/queries/quantum-vault-clarity';
import {
  type VaultTxKind,
  type VaultTxOutcome,
} from '~/features/quantum-vault/transactions/quantum-vault-tx-status';
import {
  type StxAmountCheck,
  checkStxAmount,
  isTestnetPrincipal,
} from '~/features/quantum-vault/utils/quantum-vault-amount';
import {
  type VaultAction,
  getVaultActionAvailability,
  getVaultActionForStoredSignature,
  getVaultRequestPlan,
} from '~/features/quantum-vault/utils/quantum-vault-plan';
import { type StoredVaultSignature } from '~/features/quantum-vault/utils/quantum-vault-signature-storage';

type VaultStep = QuantumVaultFlow['step'];

type ReadFixture<T> = { status: 'ready'; data: T } | { status: 'loading' } | { status: 'error' };

export type ActivityFixture =
  | { type: 'request'; request: VaultRequestActivity }
  | {
      type: 'transaction';
      kind: VaultTxKind;
      outcome: VaultTxOutcome;
      amountMicroStx: bigint | null;
      recipient: string | null;
    };

export interface QuantumVaultFixture {
  owner: string;
  step: VaultStep;
  reachedSteps: VaultStep[] | null;
  action: VaultAction | null;
  vault: ReadFixture<VaultState | null>;
  stxBalance: ReadFixture<{ availableMicroStx: bigint; lockedMicroStx: bigint | null }>;
  vaultedBalance: ReadFixture<bigint>;
  pendingVaultCall: ReadFixture<boolean>;
  readAt: number | null;
  hasPendingTx: boolean;
  hasRegisterSubmitted: boolean;
  isKeyVerified: boolean;
  unsentSignature: StoredVaultSignature | null;
  amountInput: string;
  recipientInput: string;
  signingAnswered: number | null;
  error: string | null;
  activities: ActivityFixture[];
}

const allSteps: VaultStep[] = [1, 2, 3, 4];

function noop() {
  return undefined;
}

function describeRead(read: unknown) {
  return JSON.stringify(read, (_key, value: unknown) =>
    typeof value === 'bigint' ? value.toString() : value
  );
}

function useReadFixture<T>(key: string, read: ReadFixture<T>) {
  return useQuery({
    queryKey: ['quantum-vault-fixture', key, describeRead(read)],
    queryFn() {
      if (read.status === 'error') return Promise.reject(new Error('Read failed'));
      if (read.status === 'ready') return Promise.resolve(read.data);
      return new Promise<T>(noop);
    },
    initialData: () => (read.status === 'ready' ? read.data : undefined),
    networkMode: 'always',
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
}

function getFixtureTxId(index: number) {
  return `0x${(index + 1).toString(16).padStart(2, '0').repeat(32)}`;
}

function createActivities(fixtures: ActivityFixture[]) {
  const activities: VaultActivity[] = [];
  const txOutcomes = new Map<string, VaultTxOutcome>();
  fixtures.forEach((fixture, index) => {
    const id = `fixture-activity-${index}`;
    if (fixture.type === 'request') {
      activities.push({ type: 'request', id, request: fixture.request });
      return;
    }
    const txId = getFixtureTxId(index);
    txOutcomes.set(txId, fixture.outcome);
    activities.push({
      type: 'transaction',
      id,
      kind: fixture.kind,
      txId,
      amountMicroStx: fixture.amountMicroStx,
      recipient: fixture.recipient,
      startedAt: 0,
    });
  });
  return { activities, txOutcomes };
}

export function useQuantumVaultFlowFixture(
  id: string,
  fixture: QuantumVaultFixture
): QuantumVaultFlow {
  const stxBalance = useReadFixture(`${id}:stx-balance`, fixture.stxBalance);
  const vault = useReadFixture(`${id}:vault`, fixture.vault);
  const vaultedBalance = useReadFixture(`${id}:vaulted-balance`, fixture.vaultedBalance);
  const pendingVaultCall = useReadFixture(`${id}:pending-vault-call`, fixture.pendingVaultCall);

  const reads = {
    stxBalance,
    vault,
    vaultedBalance,
    pendingVaultCall,
    readAt: fixture.readAt,
    refresh: () => Promise.resolve(),
  };

  const { unsentSignature, hasRegisterSubmitted, isKeyVerified } = fixture;
  const vaultState = vault.data;
  const hasVault = vault.isError || vaultState === undefined ? null : vaultState !== null;
  const isVaultCallPending =
    pendingVaultCall.data === true || fixture.hasPendingTx || unsentSignature !== null;
  const isPendingVaultCallUnknown = pendingVaultCall.isError || pendingVaultCall.data === undefined;
  const availability = getVaultActionAvailability({
    hasVault,
    hasRegisterSubmitted,
    isVaultCallPending,
    isPendingVaultCallUnknown,
    leaf: vaultState?.leaf ?? null,
  });

  function getEffectiveAction(): VaultAction | null {
    if (unsentSignature) return getVaultActionForStoredSignature(unsentSignature.action);
    if (fixture.action === 'create' && hasRegisterSubmitted) return 'deposit';
    return fixture.action;
  }
  const action = getEffectiveAction();
  function getPlanFor(planAction: VaultAction) {
    return getVaultRequestPlan({
      action: planAction,
      isKeyVerified,
      hasRegisterSubmitted,
      unsentSignatureAction: unsentSignature?.action ?? null,
    });
  }
  const plan = action ? getPlanFor(action) : [];

  const isDepositAction = action === 'create' || action === 'deposit';
  const availableMicroStx = stxBalance.data?.availableMicroStx ?? null;
  const vaultedMicroStx = vaultedBalance.data ?? null;

  function getAmountCheck(): StxAmountCheck | null {
    if (unsentSignature) {
      if (unsentSignature.action !== 'withdraw-stx') return null;
      return { status: 'valid', microStx: BigInt(unsentSignature.amount) };
    }
    if (action === 'rotate' || !action) return null;
    return checkStxAmount({
      input: fixture.amountInput,
      balanceMicroStx: isDepositAction ? availableMicroStx : vaultedMicroStx,
      kind: isDepositAction ? 'available' : 'vaulted',
    });
  }
  const amountCheck = getAmountCheck();
  const amountMicroStx = amountCheck?.status === 'valid' ? amountCheck.microStx : null;

  function getRecipient(): string | null {
    if (unsentSignature) {
      return unsentSignature.action === 'withdraw-stx' ? unsentSignature.recipient : null;
    }
    return action === 'withdraw' ? fixture.recipientInput.trim() : null;
  }
  const recipient = getRecipient();
  const isRecipientValid = recipient === null || isTestnetPrincipal(recipient);
  const isAmountValid = amountCheck === null || amountCheck.status === 'valid';
  const canReview = action !== null && isAmountValid && isRecipientValid;

  const { activities, txOutcomes } = createActivities(fixture.activities);

  return {
    owner: fixture.owner,
    reads,
    step: fixture.step,
    reachedSteps: fixture.reachedSteps ?? allSteps.filter(step => step <= fixture.step),
    selectStep: noop,
    action,
    chooseAction: noop,
    continueWithStoredSignature: noop,
    unsentSignature,
    vaultState,
    hasVault,
    hasRegisterSubmitted,
    isVaultCallPending,
    availability,
    plan,
    getPlanFor,
    amountInput: fixture.amountInput,
    setAmountInput: noop,
    recipientInput: fixture.recipientInput,
    setRecipientInput: noop,
    amountCheck,
    amountMicroStx,
    recipient,
    isRecipientValid,
    canReview,
    review: noop,
    signing: fixture.signingAnswered === null ? null : { plan, answered: fixture.signingAnswered },
    signRequests: () => Promise.resolve(),
    error: fixture.error,
    activities,
    txOutcomes,
    availableMicroStx,
    vaultedMicroStx,
  };
}
