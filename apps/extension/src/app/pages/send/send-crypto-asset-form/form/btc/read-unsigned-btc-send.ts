import { getPsbtAsTransaction, getPsbtTxInputs, getPsbtTxOutputs } from '@leather.io/bitcoin';

function parsePsbt(psbt: string) {
  try {
    return getPsbtAsTransaction(psbt);
  } catch {
    return null;
  }
}

export function readUnsignedBtcSend(psbt: string) {
  const tx = parsePsbt(psbt);
  if (!tx) return null;
  const [recipientOutput] = getPsbtTxOutputs(tx);
  const amount = recipientOutput?.amount;
  if (amount === undefined) return null;
  return {
    inputs: getPsbtTxInputs(tx),
    amount,
  };
}
