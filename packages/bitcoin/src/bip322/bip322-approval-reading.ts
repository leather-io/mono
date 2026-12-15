import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';
import * as bitcoin from 'bitcoinjs-lib';

import type { BitcoinNetworkModes } from '@leather.io/models';

import { toXOnlyAccountKey } from '../psbt/psbt-approval-reading';
import type {
  PsbtApprovalAccountAddresses,
  PsbtApprovalAccountKeys,
} from '../psbt/psbt-approval-reading.types';
import { tryOrNull } from '../psbt/psbt-approval-scan';
import { getBtcSignerLibNetworkConfigByMode } from '../utils/bitcoin.network';
import { createBitcoinAddress } from '../validation/bitcoin-address';
import { hashBip322Message } from './bip322-utils';
import { createToSignTx, createToSpendTx } from './sign-message-bip322-bitcoinjs';

export const maxBip322MessageBytes = 16 * 1024;

const sighashAll = 0x01;
const sighashDefault = 0x00;

export type Bip322ApprovalPaymentType = 'p2wpkh' | 'p2tr';

export interface Bip322ApprovalSigner {
  paymentType: Bip322ApprovalPaymentType;
  address: string;
  publicKey: string;
}

export interface Bip322ApprovalSigning {
  byteLength: number;
  messageHash: string;
  psbtHex: string;
  sighashType: number;
  signatureHash: string;
}

interface SignerScript extends Bip322ApprovalSigner {
  script: Uint8Array;
  key: Uint8Array;
}

function readSignerScript(
  paymentType: Bip322ApprovalPaymentType,
  network: BitcoinNetworkModes,
  accountKeys: PsbtApprovalAccountKeys
): SignerScript | null {
  const btcNetwork = getBtcSignerLibNetworkConfigByMode(network);
  if (paymentType === 'p2wpkh') {
    const key = accountKeys.nativeSegwit;
    const payment = key && tryOrNull(() => btc.p2wpkh(key, btcNetwork));
    if (!key || !payment?.address) return null;
    return {
      paymentType,
      address: payment.address,
      publicKey: bytesToHex(key),
      script: payment.script,
      key,
    };
  }
  const key = accountKeys.taproot && toXOnlyAccountKey(accountKeys.taproot);
  const payment = key && tryOrNull(() => btc.p2tr(key, undefined, btcNetwork));
  if (!key || !payment?.address) return null;
  return {
    paymentType,
    address: payment.address,
    publicKey: bytesToHex(key),
    script: payment.script,
    key,
  };
}

function readSigning(
  message: string,
  byteLength: number,
  signer: SignerScript,
  network: BitcoinNetworkModes
): Bip322ApprovalSigning {
  const { virtualToSpend, script } = createToSpendTx(
    createBitcoinAddress(signer.address),
    message,
    network
  );
  const psbt = createToSignTx(virtualToSpend, script, network);
  const isTaproot = signer.paymentType === 'p2tr';
  if (isTaproot) psbt.updateInput(0, { tapInternalKey: signer.key });
  const toSign = bitcoin.Transaction.fromBuffer(psbt.data.getTransaction());
  const signatureHash = isTaproot
    ? toSign.hashForWitnessV1(0, [script], [0n], sighashDefault)
    : toSign.hashForWitnessV0(0, btc.p2pkh(signer.key).script, 0n, sighashAll);
  return {
    byteLength,
    messageHash: bytesToHex(hashBip322Message(message)),
    psbtHex: psbt.toHex(),
    sighashType: isTaproot ? sighashDefault : sighashAll,
    signatureHash: bytesToHex(signatureHash),
  };
}

export interface ReadBip322MessageForApprovalArgs {
  message: string;
  paymentType: Bip322ApprovalPaymentType;
  network: BitcoinNetworkModes;
  accountKeys: PsbtApprovalAccountKeys;
}

export interface Bip322ApprovalReading {
  accountAddresses: PsbtApprovalAccountAddresses;
  signer: Bip322ApprovalSigner | null;
  isTooLarge: boolean;
  signing: Bip322ApprovalSigning | null;
}

export function readBip322MessageForApproval({
  message,
  paymentType,
  network,
  accountKeys,
}: ReadBip322MessageForApprovalArgs): Bip322ApprovalReading {
  const nativeSegwit = readSignerScript('p2wpkh', network, accountKeys);
  const taproot = readSignerScript('p2tr', network, accountKeys);
  const accountAddresses = {
    nativeSegwit: nativeSegwit?.address ?? null,
    taproot: taproot?.address ?? null,
  };
  const signerScript = paymentType === 'p2wpkh' ? nativeSegwit : taproot;
  const byteLength = message.length > maxBip322MessageBytes ? null : utf8ToBytes(message).length;
  const isTooLarge = byteLength === null || byteLength > maxBip322MessageBytes;
  if (!signerScript) return { accountAddresses, signer: null, isTooLarge, signing: null };
  const { address, publicKey } = signerScript;
  return {
    accountAddresses,
    signer: { paymentType, address, publicKey },
    isTooLarge,
    signing: isTooLarge ? null : readSigning(message, byteLength, signerScript, network),
  };
}
