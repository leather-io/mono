import { useRef, useState } from 'react';

import { hexToBytes } from '@noble/hashes/utils';

import { isLedgerSigningCancelledError } from '@app/features/ledger/flow/unwrap-ledger-signing-outcome';
import { useBitcoinBroadcastTransaction } from '@app/query/bitcoin/transaction/use-bitcoin-broadcast-transaction';
import { useCheckTaprootUtxos } from '@app/query/bitcoin/transaction/use-check-taproot-utxos';
import { useSignBitcoinTx } from '@app/store/accounts/blockchain/bitcoin/bitcoin.hooks';

import {
  type BtcBroadcastConfirmationRouteState,
  useSendFormNavigate,
} from '../../hooks/use-send-form-navigate';
import { readUnsignedBtcSend } from './read-unsigned-btc-send';

interface SignAndBroadcastBtcSendArgs {
  psbt: BtcBroadcastConfirmationRouteState['psbt'];
  signingConfig: BtcBroadcastConfirmationRouteState['signingConfig'];
  onBroadcast(txid: string): Promise<void>;
  onBroadcastError(error: Error): void;
}

export function useSignAndBroadcastBtcSend() {
  const [isSending, setIsSending] = useState(false);
  const isSendingRef = useRef(false);
  const signTx = useSignBitcoinTx();
  const { checkIfInputsIncludeTaproot } = useCheckTaprootUtxos();
  const { broadcastTx } = useBitcoinBroadcastTransaction();
  const nav = useSendFormNavigate();

  async function signAndBroadcast({
    psbt,
    signingConfig,
    onBroadcast,
    onBroadcastError,
  }: SignAndBroadcastBtcSendArgs) {
    if (isSendingRef.current) return;
    const unsignedTx = readUnsignedBtcSend(psbt);
    if (!unsignedTx) return;
    isSendingRef.current = true;
    setIsSending(true);

    try {
      const shouldHalt = await checkIfInputsIncludeTaproot(unsignedTx.inputs);
      if (shouldHalt) return;

      const signedTx = await signTx(hexToBytes(psbt), signingConfig);
      if (!signedTx) return;

      signedTx.finalize();

      await broadcastTx({
        tx: signedTx.hex,
        skipTaprootWarning: true,
        onSuccess: onBroadcast,
        onError(error) {
          onBroadcastError(error);
          void nav.toErrorPage(error);
        },
      });
    } catch (error) {
      if (isLedgerSigningCancelledError(error)) return;
      void nav.toErrorPage(error);
    } finally {
      isSendingRef.current = false;
      setIsSending(false);
    }
  }

  return { signAndBroadcast, isSending };
}
