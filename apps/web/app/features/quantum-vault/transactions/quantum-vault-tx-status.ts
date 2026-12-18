const vaultTxPollIntervalMs = 3000;
export const vaultTxNotFoundTimeoutMs = 120_000;

const keyAlreadyUsedRepr = '(err u106)';
const withdrawNothingSentRepr = '(ok false)';
const droppedTxStatusPrefix = 'dropped_';

export type VaultTxKind = 'register' | 'deposit' | 'withdraw' | 'rotate';

export type VaultTxOutcome =
  | { status: 'pending' }
  | { status: 'confirmed' }
  | { status: 'nothing-sent' }
  | { status: 'already-used' }
  | { status: 'dropped' }
  | { status: 'not-found' }
  | { status: 'failed'; reason: string };

interface VaultTxSnapshot {
  status: string;
  repr: string | null;
}

export function readVaultTxSnapshot(transaction: unknown): VaultTxSnapshot | null {
  if (!transaction || typeof transaction !== 'object') return null;
  if (!('status' in transaction) || typeof transaction.status !== 'string') return null;
  const result = 'tx_result' in transaction ? transaction.tx_result : null;
  const repr =
    result && typeof result === 'object' && 'repr' in result && typeof result.repr === 'string'
      ? result.repr
      : null;
  return { status: transaction.status, repr };
}

export function getVaultTxOutcome(
  kind: VaultTxKind,
  { status, repr }: VaultTxSnapshot
): VaultTxOutcome {
  if (status === 'pending') return { status: 'pending' };
  if (status.startsWith(droppedTxStatusPrefix)) return { status: 'dropped' };
  if (repr === keyAlreadyUsedRepr && (kind === 'withdraw' || kind === 'rotate')) {
    return { status: 'already-used' };
  }
  if (status === 'success') {
    if (kind === 'withdraw' && repr === withdrawNothingSentRepr) return { status: 'nothing-sent' };
    return { status: 'confirmed' };
  }
  if (status === 'abort_by_post_condition') {
    return { status: 'failed', reason: 'a post-condition would have been broken' };
  }
  if (status === 'abort_by_response') {
    return {
      status: 'failed',
      reason: repr ? `the contract answered ${repr}` : 'the contract refused it',
    };
  }
  return { status: 'failed', reason: `the API reported ${status}` };
}

export function isFinalVaultTxOutcome(outcome: VaultTxOutcome): boolean {
  return outcome.status !== 'pending';
}

export function isResendableVaultTxOutcome(outcome: VaultTxOutcome): boolean {
  return outcome.status === 'dropped' || outcome.status === 'not-found';
}

interface GetVaultTxStateArgs {
  outcome: VaultTxOutcome | null | undefined;
  startedAt: number;
  now: number;
}

export function getVaultTxState({ outcome, startedAt, now }: GetVaultTxStateArgs): VaultTxOutcome {
  if (outcome) return outcome;
  if (now - startedAt > vaultTxNotFoundTimeoutMs) return { status: 'not-found' };
  return { status: 'pending' };
}

export function getVaultTxRefetchInterval(outcome: VaultTxOutcome | null | undefined) {
  if (!outcome || outcome.status === 'pending') return vaultTxPollIntervalMs;
  return false;
}

const hexPrefix = '0x';

export function readBroadcastTxId(result: unknown): string | null {
  if (!result || typeof result !== 'object' || !('txid' in result)) return null;
  const { txid } = result;
  if (typeof txid !== 'string' || txid.length === 0) return null;
  return txid.startsWith(hexPrefix) ? txid : `${hexPrefix}${txid}`;
}
