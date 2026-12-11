import { getBitcoinAddressType } from '@leather.io/bitcoin';
import type { BitcoinNetworkModes, BitcoinTransaction, OwnedUtxo } from '@leather.io/models';
import type { UtxoTotals } from '@leather.io/services';
import { isDefined } from '@leather.io/utils';

import type { WalletType } from '@app/store/common/wallet-type.selectors';

export const ledgerTaprootExposureSendThreshold = 30;

const ledgerTaprootExposureMessageIdPrefix = 'ledger-taproot-exposure';

interface LedgerTaprootExposure {
  address: string;
  sendCount: number;
}

export function makeLedgerTaprootExposureMessageId({ address, sendCount }: LedgerTaprootExposure) {
  return `${ledgerTaprootExposureMessageIdPrefix}-${address}-${sendCount}`;
}

function getTaprootAddressesSpentFrom(tx: BitcoinTransaction) {
  const addresses = tx.vin
    .filter(input => input.owned === true)
    .map(input => input.address)
    .filter(isDefined)
    .filter(address => getBitcoinAddressType(address) === 'p2tr');
  return [...new Set(addresses)];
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

  const sendTxidsByAddress = new Map<string, Set<string>>();
  taprootTransactions.forEach(tx =>
    getTaprootAddressesSpentFrom(tx).forEach(address => {
      const txids = sendTxidsByAddress.get(address) ?? new Set<string>();
      sendTxidsByAddress.set(address, txids.add(tx.txid));
    })
  );

  const [mostSpentFrom] = [...sendTxidsByAddress.entries()]
    .map(([address, txids]) => ({ address, sendCount: txids.size }))
    .filter(({ address }) => fundedAddresses.has(address))
    .sort((a, b) => b.sendCount - a.sendCount);

  if (!mostSpentFrom || mostSpentFrom.sendCount < ledgerTaprootExposureSendThreshold) return null;
  return mostSpentFrom;
}
