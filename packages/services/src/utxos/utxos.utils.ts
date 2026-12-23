import {
  type AccountAddresses,
  type BitcoinTransaction,
  type OwnedUtxo,
  type Utxo,
  type UtxoId,
} from '@leather.io/models';
import { isDefined, sumNumbers } from '@leather.io/utils';

import {
  type LeatherApiStakingBond,
  type LeatherApiUtxo,
} from '../infrastructure/api/leather/leather-api.client';
import { type MempoolDescriptorUtxo } from '../infrastructure/api/mempool/mempool-api.schema';
import {
  isOutboundTx,
  isPendingTx,
  readTxOwnedVins,
} from '../transactions/bitcoin-transactions.utils';
import { type AccountRequestAddressExclusionOptions } from '../types/request.types';
import type { UtxoTotals } from './utxos.service';

export function getUtxoIdFromOutpoint(outpoint: string | null | undefined) {
  const splits = outpoint?.split(':');
  if (!splits || splits.length !== 2 || isNaN(Number(splits[1]))) return; // invalid outpoint
  return {
    txid: splits[0],
    vout: Number(splits[1]),
  };
}

export function filterMatchesAnyUtxoId(utxoIds: UtxoId[]) {
  return (utxo: Utxo) => utxoIds.some(id => id.txid === utxo.txid && id.vout === utxo.vout);
}

export function filterOutMatchesAnyUtxoId(utxoIds: UtxoId[]) {
  return (utxo: Utxo) => !utxoIds.some(id => id.txid === utxo.txid && id.vout === utxo.vout);
}

export function utxoToId(utxo: Utxo) {
  return {
    txid: utxo.txid,
    vout: utxo.vout,
  };
}

export function isUnconfirmedUtxo(utxo: Utxo) {
  return !utxo.height;
}

export const dustSatThreshold = 500;

// TODO: Add address-type specific dust thresholds
export function isDustUtxo(utxo: Utxo) {
  return Number(utxo.value) < dustSatThreshold;
}

export function sumUtxoValues(utxos: Utxo[]) {
  return sumNumbers(utxos.map(utxo => utxo.value));
}

export function selectUniqueUtxoIds<T extends UtxoId>(ids: T[]) {
  return ids.filter(
    (utxo, index, self) =>
      index === self.findIndex(u => u.txid === utxo.txid && u.vout === utxo.vout)
  );
}

export const fallbackUtxoHeight = 800_000;

/**
 * The index of the output an owned input spends. `vin.n` is the position of the
 * input in the spending transaction, so the index is read from the parent
 * transaction instead: its one output with the input's address and value.
 * When the parent is not in the history, or two of its outputs match, the
 * input position is kept.
 */
function readSpentOutputIndex(
  vin: BitcoinTransaction['vin'][number],
  parent: BitcoinTransaction | undefined
) {
  const matches = (parent?.vout ?? []).filter(
    vout => vout.address === vin.address && vout.value === vin.value
  );
  return matches.length === 1 ? matches[0].n : vin.n;
}

export function getOutboundUtxos(txs: BitcoinTransaction[], fingerprint: string): OwnedUtxo[] {
  const txMap = new Map(txs.map(tx => [tx.txid, tx]));
  return txs
    .filter(isPendingTx)
    .filter(isOutboundTx)
    .map(readTxOwnedVins)
    .flat()
    .map(vin => {
      const { txid } = vin;
      if (txid === undefined) return undefined;
      return {
        txid,
        vout: readSpentOutputIndex(vin, txMap.get(txid)),
        address: vin.address ?? '',
        path: vin.path ?? '',
        value: Number(vin.value),
        keyOrigin: vin.path ? getKeyOrigin(fingerprint, vin.path) : '',
        height: txMap.get(txid)?.height ?? fallbackUtxoHeight,
      };
    })
    .filter(isDefined);
}

export function createOwnedUtxoFromMempool(
  utxo: MempoolDescriptorUtxo,
  masterFingerprint: string
): OwnedUtxo {
  return {
    ...utxo,
    ...(utxo.status.block_height !== undefined ? { height: utxo.status.block_height } : {}),
    keyOrigin: getKeyOrigin(masterFingerprint, utxo.path),
  };
}

export function createOwnedUtxoFromLeather(
  utxo: LeatherApiUtxo,
  masterFingerprint: string
): OwnedUtxo {
  return {
    ...utxo,
    value: Number(utxo.value),
    keyOrigin: getKeyOrigin(masterFingerprint, utxo.path),
  };
}

export function getKeyOrigin(fingerprint: string, path: string) {
  return `${fingerprint}/${path.replace('m/', '')}`;
}

export function getBondStakerAddress(
  account: AccountAddresses,
  exclusions?: AccountRequestAddressExclusionOptions
): string | null {
  if (!account.bitcoin) return null;
  if (account.bitcoin.type === 'fixedAddress') return account.bitcoin.address;
  if (exclusions?.nativeSegwitAddresses) return null;
  return account.bitcoin.zeroIndexNativeSegwitPayerAddress ?? null;
}

export function createLockedUtxosFromBonds(bonds: LeatherApiStakingBond[]): Utxo[] {
  return bonds
    .flatMap(bond => bond.outputs)
    .filter(output => !output.spent)
    .map(output => ({ txid: output.txid, vout: output.vout, value: Number(output.amountSats) }));
}

export function getUtxoTotals(
  accountFingerprint: string,
  totalUtxos: OwnedUtxo[],
  btcTxs: BitcoinTransaction[]
): UtxoTotals {
  const outboundUtxos = getOutboundUtxos(btcTxs, accountFingerprint);
  const unconfirmedUtxos = totalUtxos.filter(isUnconfirmedUtxo);
  const confirmedUtxos = [
    ...totalUtxos.filter(filterOutMatchesAnyUtxoId(unconfirmedUtxos)),
    ...outboundUtxos,
  ];
  const dustUtxos = confirmedUtxos.filter(isDustUtxo);
  const unspendableUtxos = selectUniqueUtxoIds([...outboundUtxos, ...dustUtxos]);
  const availableUtxos = confirmedUtxos.filter(filterOutMatchesAnyUtxoId(unspendableUtxos));
  return {
    confirmed: confirmedUtxos,
    inbound: unconfirmedUtxos,
    outbound: outboundUtxos,
    dust: dustUtxos,
    unspendable: unspendableUtxos,
    available: availableUtxos,
    locked: [],
  };
}
