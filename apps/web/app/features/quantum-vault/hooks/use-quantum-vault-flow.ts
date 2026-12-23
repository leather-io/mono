import { useEffect, useRef, useState } from 'react';

import { useMutation, useQueries } from '@tanstack/react-query';
import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';
import { type StxCallContractParams } from '~/utils/leather-sdk';
import { wallet } from '~/utils/wallet';

import {
  stxSignPqVaultActionRegisterResultSchema,
  stxSignPqVaultActionRotateKeyResultSchema,
  stxSignPqVaultActionWithdrawStxResultSchema,
} from '@leather.io/rpc';
import { assertUnreachable } from '@leather.io/utils';

import { type VaultStep } from '../components/quantum-vault-step-rail';
import { quantumVaultContent } from '../quantum-vault-content';
import { createVaultTxQueryOptions } from '../queries/quantum-vault-query-options';
import {
  getDepositOptions,
  getRegisterOptions,
  getRotateKeyOptions,
  getWithdrawOptions,
} from '../transactions/quantum-vault-calls';
import {
  type VaultTxKind,
  type VaultTxOutcome,
  getVaultTxState,
  isFinalVaultTxOutcome,
  isResendableVaultTxOutcome,
  readBroadcastTxId,
} from '../transactions/quantum-vault-tx-status';
import {
  type StxAmountCheck,
  checkStxAmount,
  isTestnetPrincipal,
} from '../utils/quantum-vault-amount';
import {
  type VaultAction,
  type VaultRequestKind,
  getVaultActionAvailability,
  getVaultActionForStoredSignature,
  getVaultRequestPlan,
} from '../utils/quantum-vault-plan';
import {
  type StoredSignatureTxState,
  type StoredVaultSignature,
  getStoredSignatureState,
} from '../utils/quantum-vault-signature-storage';
import { getVaultWalletErrorMessage } from '../utils/quantum-vault-wallet-error';
import { useQuantumVaultClient, useQuantumVaultReads } from './use-quantum-vault-reads';
import { useStoredVaultSignature } from './use-stored-vault-signature';

const { walletRpcNetwork } = quantumVaultNetworkConfig;

export type VaultRequestActivity = 'vault-key' | 'vault-key-check' | 'vault-signature';

export type VaultActivity =
  | { type: 'request'; id: string; request: VaultRequestActivity }
  | {
      type: 'transaction';
      id: string;
      kind: VaultTxKind;
      txId: string;
      amountMicroStx: bigint | null;
      recipient: string | null;
      startedAt: number;
    };

interface RequestContext {
  leatherKey: string | null;
  signature: StoredVaultSignature | null;
}

interface SigningState {
  plan: VaultRequestKind[];
  answered: number;
}

type NewVaultActivity =
  | Omit<Extract<VaultActivity, { type: 'request' }>, 'id'>
  | Omit<Extract<VaultActivity, { type: 'transaction' }>, 'id' | 'startedAt'>;

function getStoredTxKind(stored: StoredVaultSignature): VaultTxKind {
  return stored.action === 'withdraw-stx' ? 'withdraw' : 'rotate';
}

function getStoredSignatureTxState(outcome: VaultTxOutcome | null): StoredSignatureTxState | null {
  if (!outcome) return null;
  if (isResendableVaultTxOutcome(outcome)) return 'resend';
  if (isFinalVaultTxOutcome(outcome)) return 'final';
  return 'pending';
}

export function useQuantumVaultFlow(owner: string) {
  const reads = useQuantumVaultReads(owner);
  const client = useQuantumVaultClient();
  const storedSignature = useStoredVaultSignature(owner);
  const [pageLoadedAt] = useState(() => Date.now());

  const [step, setStep] = useState<VaultStep>(1);
  const [action, setAction] = useState<VaultAction | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [recipientInput, setRecipientInput] = useState('');
  const [hasReviewed, setHasReviewed] = useState(false);
  const [activities, setActivities] = useState<VaultActivity[]>([]);
  const [isKeyVerified, setIsKeyVerified] = useState(false);
  const [hasRegisterSubmitted, setHasRegisterSubmitted] = useState(false);
  const [signing, setSigning] = useState<SigningState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const callContract = useMutation({
    mutationFn: (options: StxCallContractParams) => wallet.stxCallContract(options),
  });

  const { stored } = storedSignature;
  const transactions = activities.filter(activity => activity.type === 'transaction');
  const trackedTxs = [
    ...transactions.map(tx => ({ txId: tx.txId, kind: tx.kind, startedAt: tx.startedAt })),
    ...(stored?.txId && !transactions.some(tx => tx.txId === stored.txId)
      ? [{ txId: stored.txId, kind: getStoredTxKind(stored), startedAt: pageLoadedAt }]
      : []),
  ];
  const txQueries = useQueries({
    queries: trackedTxs.map(tx =>
      createVaultTxQueryOptions({ txId: tx.txId, kind: tx.kind, client })
    ),
  });
  const txOutcomes = new Map<string, VaultTxOutcome>(
    trackedTxs.map((tx, index) => {
      const query = txQueries[index];
      return [
        tx.txId,
        getVaultTxState({
          outcome: query?.data,
          startedAt: tx.startedAt,
          now: query?.dataUpdatedAt || tx.startedAt,
        }),
      ];
    })
  );

  const storedOutcome = stored?.txId ? (txOutcomes.get(stored.txId) ?? null) : null;
  const storedState = stored
    ? getStoredSignatureState(stored, getStoredSignatureTxState(storedOutcome))
    : null;
  const unsentSignature = storedState === 'unsent' ? stored : null;

  const removeStoredSignature = storedSignature.remove;
  const refresh = reads.refresh;
  useEffect(() => {
    if (stored && storedState === null) removeStoredSignature();
  }, [stored, storedState, removeStoredSignature]);

  const finalTxIds = trackedTxs
    .filter(tx => {
      const outcome = txOutcomes.get(tx.txId);
      return outcome && isFinalVaultTxOutcome(outcome);
    })
    .map(tx => tx.txId);
  const finalTxKey = finalTxIds.join(',');
  const refreshedFinalTxKey = useRef('');
  useEffect(() => {
    if (finalTxKey === '' || finalTxKey === refreshedFinalTxKey.current) return;
    refreshedFinalTxKey.current = finalTxKey;
    void refresh();
  }, [finalTxKey, refresh]);

  const vaultState = reads.vault.data;
  const hasVault = reads.vault.isError || vaultState === undefined ? null : vaultState !== null;
  const isOwnTxPending = transactions.some(tx => txOutcomes.get(tx.txId)?.status === 'pending');
  const isVaultCallPending =
    reads.pendingVaultCall.data === true || isOwnTxPending || storedState !== null;
  const isPendingVaultCallUnknown =
    reads.pendingVaultCall.isError || reads.pendingVaultCall.data === undefined;
  const availability = getVaultActionAvailability({
    hasVault,
    hasRegisterSubmitted,
    isVaultCallPending,
    isPendingVaultCallUnknown,
    leaf: vaultState?.leaf ?? null,
  });

  function getEffectiveAction(): VaultAction | null {
    if (unsentSignature) return getVaultActionForStoredSignature(unsentSignature.action);
    if (action === 'create' && hasRegisterSubmitted) return 'deposit';
    return action;
  }
  const effectiveAction = getEffectiveAction();
  function getPlanFor(planAction: VaultAction) {
    return getVaultRequestPlan({
      action: planAction,
      isKeyVerified,
      hasRegisterSubmitted,
      unsentSignatureAction: unsentSignature?.action ?? null,
    });
  }
  const plan = effectiveAction ? getPlanFor(effectiveAction) : [];

  const isDepositAction = effectiveAction === 'create' || effectiveAction === 'deposit';
  const availableMicroStx = reads.stxBalance.data?.availableMicroStx ?? null;
  const vaultedMicroStx = reads.vaultedBalance.data ?? null;

  function getAmountCheck(): StxAmountCheck | null {
    if (unsentSignature) {
      if (unsentSignature.action !== 'withdraw-stx') return null;
      return { status: 'valid', microStx: BigInt(unsentSignature.amount) };
    }
    if (effectiveAction === 'rotate' || !effectiveAction) return null;
    return checkStxAmount({
      input: amountInput,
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
    return effectiveAction === 'withdraw' ? recipientInput.trim() : null;
  }
  const recipient = getRecipient();
  const isRecipientValid = recipient === null || isTestnetPrincipal(recipient);
  const isAmountValid = amountCheck === null || amountCheck.status === 'valid';
  const canReview = effectiveAction !== null && isAmountValid && isRecipientValid;

  const reachedSteps: VaultStep[] = [1];
  if (effectiveAction) reachedSteps.push(2);
  if (effectiveAction && hasReviewed && canReview) reachedSteps.push(3);
  if (transactions.length > 0) reachedSteps.push(4);

  function addActivity(activity: NewVaultActivity) {
    const id = crypto.randomUUID();
    const next: VaultActivity =
      activity.type === 'transaction'
        ? { ...activity, id, startedAt: Date.now() }
        : { ...activity, id };
    setActivities(current => [next, ...current]);
  }

  function chooseAction(next: VaultAction) {
    setAction(next);
    setAmountInput('');
    setRecipientInput('');
    setHasReviewed(false);
    setError(null);
    setStep(2);
  }

  function continueWithStoredSignature() {
    setError(null);
    setStep(2);
  }

  function review() {
    if (!canReview) return;
    setHasReviewed(true);
    setError(null);
    setStep(3);
  }

  async function submitCall(options: StxCallContractParams) {
    const txId = readBroadcastTxId(await callContract.mutateAsync(options));
    if (!txId) throw new Error('Leather did not return a transaction id');
    return txId;
  }

  async function requestVaultKey() {
    return stxSignPqVaultActionRegisterResultSchema.parse(
      await wallet.stxSignPqVaultAction({ action: 'register', network: walletRpcNetwork })
    ).key;
  }

  async function runRequest(request: VaultRequestKind, context: RequestContext): Promise<boolean> {
    switch (request) {
      case 'vault-key': {
        context.leatherKey = await requestVaultKey();
        addActivity({ type: 'request', request: 'vault-key' });
        return true;
      }
      case 'vault-key-check': {
        const key = await requestVaultKey();
        if (key !== vaultState?.key) {
          setError(quantumVaultContent.keyMismatch);
          return false;
        }
        setIsKeyVerified(true);
        addActivity({ type: 'request', request: 'vault-key-check' });
        return true;
      }
      case 'vault-signature-withdraw': {
        if (amountMicroStx === null || !recipient) throw new Error('Missing withdrawal details');
        const amount = amountMicroStx.toString();
        const result = stxSignPqVaultActionWithdrawStxResultSchema.parse(
          await wallet.stxSignPqVaultAction({
            action: 'withdraw-stx',
            amount,
            recipient,
            network: walletRpcNetwork,
          })
        );
        context.signature = { action: 'withdraw-stx', amount, recipient, ...result };
        storedSignature.save(context.signature);
        addActivity({ type: 'request', request: 'vault-signature' });
        return true;
      }
      case 'vault-signature-rotate': {
        const result = stxSignPqVaultActionRotateKeyResultSchema.parse(
          await wallet.stxSignPqVaultAction({ action: 'rotate-key', network: walletRpcNetwork })
        );
        context.signature = { action: 'rotate-key', ...result };
        storedSignature.save(context.signature);
        addActivity({ type: 'request', request: 'vault-signature' });
        return true;
      }
      case 'register-tx': {
        if (!context.leatherKey) throw new Error('Missing vault key');
        const txId = await submitCall(getRegisterOptions(context.leatherKey));
        setHasRegisterSubmitted(true);
        addActivity({
          type: 'transaction',
          kind: 'register',
          txId,
          amountMicroStx: null,
          recipient: null,
        });
        return true;
      }
      case 'deposit-tx': {
        if (amountMicroStx === null) throw new Error('Missing deposit amount');
        const txId = await submitCall(getDepositOptions({ owner, amountMicroStx }));
        addActivity({
          type: 'transaction',
          kind: 'deposit',
          txId,
          amountMicroStx,
          recipient: null,
        });
        return true;
      }
      case 'withdraw-tx': {
        const signature = context.signature;
        if (signature?.action !== 'withdraw-stx') throw new Error('Missing vault signature');
        const txId = await submitCall(
          getWithdrawOptions({
            owner,
            amountMicroStx: BigInt(signature.amount),
            recipient: signature.recipient,
            signature: signature.signature,
            nextKey: signature.nextKey,
          })
        );
        storedSignature.save({ ...signature, txId });
        addActivity({
          type: 'transaction',
          kind: 'withdraw',
          txId,
          amountMicroStx: BigInt(signature.amount),
          recipient: signature.recipient,
        });
        return true;
      }
      case 'rotate-tx': {
        const signature = context.signature;
        if (signature?.action !== 'rotate-key') throw new Error('Missing vault signature');
        const txId = await submitCall(
          getRotateKeyOptions({ signature: signature.signature, nextKey: signature.nextKey })
        );
        storedSignature.save({ ...signature, txId });
        addActivity({
          type: 'transaction',
          kind: 'rotate',
          txId,
          amountMicroStx: null,
          recipient: null,
        });
        return true;
      }
      default:
        return assertUnreachable(request);
    }
  }

  async function signRequests() {
    if (signing || plan.length === 0) return;
    const runPlan = plan;
    const context: RequestContext = { leatherKey: null, signature: unsentSignature };
    setError(null);
    try {
      for (const [index, request] of runPlan.entries()) {
        setSigning({ plan: runPlan, answered: index });
        const isAnswered = await runRequest(request, context);
        if (!isAnswered) return;
      }
      setHasReviewed(false);
      setAction(null);
      setStep(4);
    } catch (e) {
      setError(getVaultWalletErrorMessage(e));
    } finally {
      setSigning(null);
    }
  }

  function selectStep(next: VaultStep) {
    if (signing) return;
    setError(null);
    setStep(next);
  }

  return {
    owner,
    reads,
    step,
    reachedSteps,
    selectStep,
    action: effectiveAction,
    chooseAction,
    continueWithStoredSignature,
    unsentSignature,
    vaultState,
    hasVault,
    hasRegisterSubmitted,
    isVaultCallPending,
    availability,
    plan,
    getPlanFor,
    amountInput,
    setAmountInput,
    recipientInput,
    setRecipientInput,
    amountCheck,
    amountMicroStx,
    recipient,
    isRecipientValid,
    canReview,
    review,
    signing,
    signRequests,
    error,
    activities,
    txOutcomes,
    availableMicroStx,
    vaultedMicroStx,
  };
}

export type QuantumVaultFlow = ReturnType<typeof useQuantumVaultFlow>;
