import {
  getVaultTxOutcome,
  getVaultTxState,
  isResendableVaultTxOutcome,
  readBroadcastTxId,
  readVaultTxSnapshot,
  vaultTxNotFoundTimeoutMs,
} from './quantum-vault-tx-status';

describe(getVaultTxOutcome.name, () => {
  test('a withdrawal that returns (ok true) is confirmed', () => {
    expect(getVaultTxOutcome('withdraw', { status: 'success', repr: '(ok true)' })).toEqual({
      status: 'confirmed',
    });
  });

  test('a withdrawal that returns (ok false) sent nothing', () => {
    expect(getVaultTxOutcome('withdraw', { status: 'success', repr: '(ok false)' })).toEqual({
      status: 'nothing-sent',
    });
  });

  test('(err u106) means the one-time key was already used', () => {
    expect(
      getVaultTxOutcome('withdraw', { status: 'abort_by_response', repr: '(err u106)' })
    ).toEqual({ status: 'already-used' });
  });

  test('a deposit that succeeds is confirmed whatever it returns', () => {
    expect(getVaultTxOutcome('deposit', { status: 'success', repr: '(ok false)' })).toEqual({
      status: 'confirmed',
    });
  });

  test('pending, dropped and aborted transactions', () => {
    expect(getVaultTxOutcome('deposit', { status: 'pending', repr: null })).toEqual({
      status: 'pending',
    });
    expect(getVaultTxOutcome('deposit', { status: 'dropped_replace_by_fee', repr: null })).toEqual({
      status: 'dropped',
    });
    expect(
      getVaultTxOutcome('deposit', { status: 'abort_by_post_condition', repr: '(ok true)' })
    ).toEqual({ status: 'failed', reason: 'a post-condition would have been broken' });
    expect(
      getVaultTxOutcome('register', { status: 'abort_by_response', repr: '(err u100)' })
    ).toEqual({ status: 'failed', reason: 'the contract answered (err u100)' });
  });
});

describe(readVaultTxSnapshot.name, () => {
  test('reads the status and the result repr', () => {
    expect(readVaultTxSnapshot({ status: 'success', tx_result: { repr: '(ok true)' } })).toEqual({
      status: 'success',
      repr: '(ok true)',
    });
    expect(readVaultTxSnapshot({ status: 'pending' })).toEqual({ status: 'pending', repr: null });
    expect(readVaultTxSnapshot(null)).toBeNull();
  });
});

describe(getVaultTxState.name, () => {
  test('stays pending until the not-found timeout passes', () => {
    expect(getVaultTxState({ outcome: null, startedAt: 0, now: 1000 })).toEqual({
      status: 'pending',
    });
    expect(
      getVaultTxState({ outcome: null, startedAt: 0, now: vaultTxNotFoundTimeoutMs + 1 })
    ).toEqual({ status: 'not-found' });
  });
});

describe(isResendableVaultTxOutcome.name, () => {
  test('offers to send the signature again only when dropped or not found', () => {
    expect(isResendableVaultTxOutcome({ status: 'dropped' })).toBe(true);
    expect(isResendableVaultTxOutcome({ status: 'not-found' })).toBe(true);
    expect(isResendableVaultTxOutcome({ status: 'already-used' })).toBe(false);
    expect(isResendableVaultTxOutcome({ status: 'failed', reason: 'x' })).toBe(false);
  });
});

describe(readBroadcastTxId.name, () => {
  test('prefixes the transaction id with 0x', () => {
    expect(readBroadcastTxId({ txid: 'abc' })).toBe('0xabc');
    expect(readBroadcastTxId({ txid: '0xabc' })).toBe('0xabc');
    expect(readBroadcastTxId({ txid: '' })).toBeNull();
    expect(readBroadcastTxId(undefined)).toBeNull();
  });
});
