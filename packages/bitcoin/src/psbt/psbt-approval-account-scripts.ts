import { ProjectivePoint } from '@noble/secp256k1';
import * as btc from '@scure/btc-signer';
import { equalBytes } from '@scure/btc-signer/utils';

import type { BitcoinNetworkModes } from '@leather.io/models';

import { getBtcSignerLibNetworkConfigByMode } from '../utils/bitcoin.network';
import { tryOrNull } from './psbt-approval-decode';
import type {
  PsbtApprovalAccountAddresses,
  PsbtApprovalAccountKeys,
  PsbtApprovalAccountScript,
} from './psbt-approval-reading.types';

const compressedPublicKeyLength = 33;
const xOnlyPublicKeyLength = 32;
const evenKeyPrefix = 0x02;
const oddKeyPrefix = 0x03;

export interface AccountScripts {
  nativeSegwit: {
    script: Uint8Array;
    address: string;
    nestedScript: Uint8Array;
    xOnly: Uint8Array;
    keyPathScript: Uint8Array;
  } | null;
  taproot: { script: Uint8Array; address: string; xOnly: Uint8Array } | null;
}

export type BtcNetwork = ReturnType<typeof getBtcSignerLibNetworkConfigByMode>;

export function toXOnlyAccountKey(publicKey: Uint8Array) {
  if (publicKey.length === xOnlyPublicKeyLength) return publicKey;
  const [prefix] = publicKey;
  const hasKeyPrefix = prefix === evenKeyPrefix || prefix === oddKeyPrefix;
  if (publicKey.length === compressedPublicKeyLength && hasKeyPrefix) return publicKey.slice(1);
  return null;
}

function getNativeSegwitScript(publicKey: Uint8Array, network: BtcNetwork) {
  if (publicKey.length !== compressedPublicKeyLength) return null;
  if (!tryOrNull(() => ProjectivePoint.fromHex(publicKey))) return null;
  const payment = tryOrNull(() => btc.p2wpkh(publicKey, network));
  if (!payment?.address) return null;
  const nested = tryOrNull(() => btc.p2sh(payment, network));
  if (!nested) return null;
  const xOnly = publicKey.slice(1);
  const keyPath = tryOrNull(() => btc.p2tr(xOnly, undefined, network));
  if (!keyPath) return null;
  return {
    script: payment.script,
    address: payment.address,
    nestedScript: nested.script,
    xOnly,
    keyPathScript: keyPath.script,
  };
}

function getTaprootScript(publicKey: Uint8Array, network: BtcNetwork) {
  const xOnly = toXOnlyAccountKey(publicKey);
  if (!xOnly) return null;
  const payment = tryOrNull(() => btc.p2tr(xOnly, undefined, network));
  if (!payment?.address) return null;
  return { script: payment.script, address: payment.address, xOnly };
}

export function getAccountScripts(
  accountKeys: PsbtApprovalAccountKeys,
  network: BtcNetwork
): AccountScripts | null {
  const nativeSegwit = accountKeys.nativeSegwit
    ? getNativeSegwitScript(accountKeys.nativeSegwit, network)
    : null;
  const taproot = accountKeys.taproot ? getTaprootScript(accountKeys.taproot, network) : null;
  if (accountKeys.nativeSegwit && !nativeSegwit) return null;
  if (accountKeys.taproot && !taproot) return null;
  return { nativeSegwit, taproot };
}

export function readAccountAddressesForApproval(
  accountKeys: PsbtApprovalAccountKeys,
  network: BitcoinNetworkModes
): PsbtApprovalAccountAddresses | null {
  const scripts = getAccountScripts(accountKeys, getBtcSignerLibNetworkConfigByMode(network));
  if (!scripts) return null;
  return {
    nativeSegwit: scripts.nativeSegwit?.address ?? null,
    taproot: scripts.taproot?.address ?? null,
  };
}

export function getAccountScript(
  script: Uint8Array,
  accountScripts: AccountScripts
): PsbtApprovalAccountScript | null {
  if (accountScripts.nativeSegwit && equalBytes(script, accountScripts.nativeSegwit.script))
    return 'native-segwit';
  if (accountScripts.taproot && equalBytes(script, accountScripts.taproot.script)) return 'taproot';
  if (accountScripts.nativeSegwit && equalBytes(script, accountScripts.nativeSegwit.nestedScript))
    return 'nested-segwit';
  return null;
}
