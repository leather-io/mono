import type { PsbtApprovalWalletUtxo } from './psbt-approval-reading.types';

export interface WalletUtxo {
  sats: bigint;
  scriptHex: string;
}

export type WalletUtxos = Map<string, WalletUtxo>;

export function toOutpointKey(txid: string, vout: number) {
  return `${txid}:${vout}`;
}

export function toWalletUtxos(utxos: PsbtApprovalWalletUtxo[]): WalletUtxos {
  return new Map(
    utxos.map(({ txid, vout, sats, scriptHex }) => [toOutpointKey(txid, vout), { sats, scriptHex }])
  );
}
