// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { LedgerSigningFailure } from '@app/features/ledger/flow/ledger-flow.types';
import { unwrapLedgerSigningOutcome } from '@app/features/ledger/flow/unwrap-ledger-signing-outcome';

import { useSignAndBroadcastBtcSend } from './use-sign-and-broadcast-btc-send';

const mocks = vi.hoisted(() => ({
  calls: new Array<string>(),
  signTx: vi.fn<() => Promise<unknown>>(),
  finalize: vi.fn(),
  checkIfInputsIncludeTaproot: vi.fn(),
  broadcastTx: vi.fn(),
  toErrorPage: vi.fn(),
}));

vi.mock('@app/store/accounts/blockchain/bitcoin/bitcoin.hooks', () => ({
  useSignBitcoinTx: () => mocks.signTx,
}));

vi.mock('@app/query/bitcoin/transaction/use-check-taproot-utxos', () => ({
  useCheckTaprootUtxos: () => ({
    checkIfInputsIncludeTaproot: mocks.checkIfInputsIncludeTaproot,
  }),
}));

vi.mock('@app/query/bitcoin/transaction/use-bitcoin-broadcast-transaction', () => ({
  useBitcoinBroadcastTransaction: () => ({ broadcastTx: mocks.broadcastTx }),
}));

vi.mock('../../hooks/use-send-form-navigate', () => ({
  useSendFormNavigate: () => ({ toErrorPage: mocks.toErrorPage }),
}));

vi.mock('./read-unsigned-btc-send', () => ({
  readUnsignedBtcSend: () => ({ inputs: [{ index: 0 }], amount: 6000n }),
}));

const psbt = 'aabb';
const signingConfig = [{ index: 0, derivationPath: "m/84'/1'/0'/0/0" }];
const signedHex = 'signed-hex';
const txid = 'a'.repeat(64);

function signedTx() {
  return {
    hex: signedHex,
    finalize() {
      mocks.calls.push('finalize');
      mocks.finalize();
    },
  };
}

async function settleLedgerSignature(outcome: LedgerSigningFailure) {
  await Promise.resolve();
  return unwrapLedgerSigningOutcome(outcome);
}

function renderSignAndBroadcast() {
  const onBroadcast = vi.fn(() => Promise.resolve());
  const onBroadcastError = vi.fn();
  const { result } = renderHook(() => useSignAndBroadcastBtcSend());
  async function press() {
    await act(() =>
      result.current.signAndBroadcast({ psbt, signingConfig, onBroadcast, onBroadcastError })
    );
  }
  return { result, press, onBroadcast, onBroadcastError };
}

describe(useSignAndBroadcastBtcSend.name, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.calls.length = 0;
    mocks.checkIfInputsIncludeTaproot.mockImplementation(() => {
      mocks.calls.push('taproot-warning');
      return Promise.resolve(false);
    });
    mocks.signTx.mockImplementation(() => {
      mocks.calls.push('sign');
      return Promise.resolve(signedTx());
    });
    mocks.broadcastTx.mockImplementation(
      async ({ onSuccess }: { onSuccess(txid: string): Promise<void> }) => {
        mocks.calls.push('broadcast');
        await onSuccess(txid);
        return txid;
      }
    );
  });

  test('warns about taproot inputs, then signs, finalises and broadcasts', async () => {
    const { result, press, onBroadcast } = renderSignAndBroadcast();

    await press();

    expect(mocks.calls).toEqual(['taproot-warning', 'sign', 'finalize', 'broadcast']);
    expect(mocks.signTx).toHaveBeenCalledWith(Uint8Array.from([0xaa, 0xbb]), signingConfig);
    expect(mocks.broadcastTx).toHaveBeenCalledWith(
      expect.objectContaining({ tx: signedHex, skipTaprootWarning: true })
    );
    expect(onBroadcast).toHaveBeenCalledWith(txid);
    expect(mocks.toErrorPage).not.toHaveBeenCalled();
    expect(result.current.isSending).toBe(false);
  });

  test('does not sign when the taproot warning is declined', async () => {
    mocks.checkIfInputsIncludeTaproot.mockResolvedValue(true);
    const { result, press } = renderSignAndBroadcast();

    await press();

    expect(mocks.signTx).not.toHaveBeenCalled();
    expect(mocks.broadcastTx).not.toHaveBeenCalled();
    expect(result.current.isSending).toBe(false);
  });

  test('leaves the review screen unchanged when the Ledger signature is cancelled', async () => {
    mocks.signTx.mockImplementation(() => settleLedgerSignature({ status: 'cancelled' }));
    const { result, press, onBroadcast } = renderSignAndBroadcast();

    await press();

    expect(mocks.finalize).not.toHaveBeenCalled();
    expect(mocks.broadcastTx).not.toHaveBeenCalled();
    expect(onBroadcast).not.toHaveBeenCalled();
    expect(mocks.toErrorPage).not.toHaveBeenCalled();
    expect(result.current.isSending).toBe(false);
  });

  test('leaves the review screen unchanged when the Ledger sheet is closed', async () => {
    mocks.signTx.mockImplementation(() => settleLedgerSignature({ status: 'dismissed' }));
    const { result, press } = renderSignAndBroadcast();

    await press();

    expect(mocks.broadcastTx).not.toHaveBeenCalled();
    expect(mocks.toErrorPage).not.toHaveBeenCalled();
    expect(result.current.isSending).toBe(false);
  });

  test('goes to the error page when signing fails', async () => {
    const error = new Error('device disconnected');
    mocks.signTx.mockRejectedValue(error);
    const { press } = renderSignAndBroadcast();

    await press();

    expect(mocks.broadcastTx).not.toHaveBeenCalled();
    expect(mocks.toErrorPage).toHaveBeenCalledWith(error);
  });

  test('reports a failed broadcast and goes to the error page', async () => {
    const error = new Error('bad-txns');
    mocks.broadcastTx.mockImplementation(({ onError }: { onError(error: Error): void }) => {
      onError(error);
      return Promise.resolve(undefined);
    });
    const { press, onBroadcast, onBroadcastError } = renderSignAndBroadcast();

    await press();

    expect(onBroadcast).not.toHaveBeenCalled();
    expect(onBroadcastError).toHaveBeenCalledWith(error);
    expect(mocks.toErrorPage).toHaveBeenCalledWith(error);
  });

  test('ignores a second press while the first is still signing', async () => {
    const pendingSignatures: ((tx: ReturnType<typeof signedTx>) => void)[] = [];
    mocks.signTx.mockImplementation(
      () =>
        new Promise(resolve => {
          pendingSignatures.push(resolve);
        })
    );
    const { result, onBroadcast } = renderSignAndBroadcast();
    const args = { psbt, signingConfig, onBroadcast, onBroadcastError: vi.fn() };

    let first: Promise<void> = Promise.resolve();
    await act(async () => {
      first = result.current.signAndBroadcast(args);
      await Promise.resolve();
    });
    expect(result.current.isSending).toBe(true);

    await act(() => result.current.signAndBroadcast(args));

    await act(async () => {
      pendingSignatures.forEach(resolve => resolve(signedTx()));
      await first;
    });

    expect(mocks.checkIfInputsIncludeTaproot).toHaveBeenCalledTimes(1);
    expect(mocks.signTx).toHaveBeenCalledTimes(1);
    expect(mocks.broadcastTx).toHaveBeenCalledTimes(1);
    expect(onBroadcast).toHaveBeenCalledTimes(1);
    expect(result.current.isSending).toBe(false);
  });
});
