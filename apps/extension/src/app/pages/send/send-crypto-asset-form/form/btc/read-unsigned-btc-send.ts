import { getPsbtAsTransaction, getPsbtTxInputs, getPsbtTxOutputs } from '@leather.io/bitcoin';

export function readUnsignedBtcSend(psbt: string) {
  const tx = getPsbtAsTransaction(psbt);
  const [recipientOutput] = getPsbtTxOutputs(tx);
  return {
    inputs: getPsbtTxInputs(tx),
    amount: recipientOutput?.amount ?? 0n,
  };
}
