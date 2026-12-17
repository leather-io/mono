import { getPsbtAsTransaction, getPsbtTxInputs, getPsbtTxOutputs } from '@leather.io/bitcoin';

export function readUnsignedBtcSend(psbt: string) {
  const tx = getPsbtAsTransaction(psbt);
  const [recipientOutput] = getPsbtTxOutputs(tx);
  const amount = recipientOutput?.amount;
  if (amount === undefined) return null;
  return {
    inputs: getPsbtTxInputs(tx),
    amount,
  };
}
