import { getBitcoinAddressType } from '@leather.io/bitcoin';
import type { BitcoinNetworkModes, BitcoinTransaction, OwnedUtxo } from '@leather.io/models';
import type { UtxoTotals } from '@leather.io/services';
import { isDefined } from '@leather.io/utils';

import type { WalletType } from '@app/store/common/wallet-type.selectors';

export const ledgerTaprootExposureSignatureThreshold = 30;

const ledgerTaprootExposureMessageIdPrefix = 'ledger-taproot-exposure';

interface LedgerTaprootExposure {
  address: string;
  signatureCount: number;
}

export function makeLedgerTaprootExposureMessageId({
  address,
  signatureCount,
}: LedgerTaprootExposure) {
  return `${ledgerTaprootExposureMessageIdPrefix}-${address}-${signatureCount}`;
}

function getOwnedTaprootInputAddresses(tx: BitcoinTransaction) {
  return tx.vin
    .filter(input => input.owned === true)
    .map(input => input.address)
    .filter(isDefined)
    .filter(address => getBitcoinAddressType(address) === 'p2tr');
}

function makeUtxoId({ txid, vout }: OwnedUtxo) {
  return `${txid}:${vout}`;
}

function getAddressesHoldingUtxos({ confirmed, inbound, outbound }: UtxoTotals) {
  const outboundUtxoIds = new Set(outbound.map(makeUtxoId));
  return new Set(
    [...confirmed, ...inbound]
      .filter(utxo => !outboundUtxoIds.has(makeUtxoId(utxo)))
      .map(utxo => utxo.address)
  );
}

interface FindLedgerTaprootExposureArgs {
  walletType: WalletType | undefined;
  bitcoinNetworkMode: BitcoinNetworkModes;
  taprootDescriptor: string | undefined;
  taprootTransactions: BitcoinTransaction[];
  utxos: UtxoTotals;
}
export function findLedgerTaprootExposure({
  walletType,
  bitcoinNetworkMode,
  taprootDescriptor,
  taprootTransactions,
  utxos,
}: FindLedgerTaprootExposureArgs): LedgerTaprootExposure | null {
  if (walletType !== 'ledger') return null;
  if (bitcoinNetworkMode !== 'mainnet') return null;
  if (!taprootDescriptor) return null;

  const fundedAddresses = getAddressesHoldingUtxos(utxos);

  const uniqueTransactions = new Map(taprootTransactions.map(tx => [tx.txid, tx]));
  const signatureCountByAddress = new Map<string, number>();
  uniqueTransactions.forEach(tx =>
    getOwnedTaprootInputAddresses(tx).forEach(address =>
      signatureCountByAddress.set(address, (signatureCountByAddress.get(address) ?? 0) + 1)
    )
  );

  const [mostSignedFrom] = [...signatureCountByAddress.entries()]
    .map(([address, signatureCount]) => ({ address, signatureCount }))
    .filter(({ address }) => fundedAddresses.has(address))
    .sort((a, b) => b.signatureCount - a.signatureCount);

  if (!mostSignedFrom) return null;
  if (mostSignedFrom.signatureCount < ledgerTaprootExposureSignatureThreshold) return null;
  return mostSignedFrom;
}
