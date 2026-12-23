import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';

import type { OwnedUtxo } from '@leather.io/models';

import { matchInputsToWalletUtxos } from '@app/query/bitcoin/utxos/match-wallet-utxos';

import { readUnsignedBtcSend } from './read-unsigned-btc-send';

const publicKey = hexToBytes('0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798');
const payment = btc.p2wpkh(publicKey, btc.TEST_NETWORK);
const recipient = 'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx';
const utxoTxid = 'aabb1122334455667788990011223344aabb5566778899aabbccddeeff001122';

const walletUtxo: OwnedUtxo = {
  txid: utxoTxid,
  vout: 1,
  value: 10000,
  address: payment.address ?? '',
  path: "m/84'/1'/0'/0/0",
  keyOrigin: "deadbeef/84'/1'/0'/0/0",
};

function makeUnsignedTx() {
  const tx = new btc.Transaction();
  tx.addInput({
    txid: utxoTxid,
    index: 1,
    sequence: 0,
    witnessUtxo: { script: payment.script, amount: 10000n },
  });
  return tx;
}

function makeUnsignedPsbt() {
  const tx = makeUnsignedTx();
  tx.addOutputAddress(recipient, 6000n, btc.TEST_NETWORK);
  tx.addOutputAddress(walletUtxo.address, 3000n, btc.TEST_NETWORK);
  return bytesToHex(tx.toPSBT());
}

describe(readUnsignedBtcSend.name, () => {
  test('reads the amount sent to the recipient from an unsigned psbt', () => {
    expect(readUnsignedBtcSend(makeUnsignedPsbt())?.amount).toEqual(6000n);
  });

  test('reads inputs that match the wallet utxos they spend', () => {
    const unsignedTx = readUnsignedBtcSend(makeUnsignedPsbt());
    const inputs = unsignedTx?.inputs ?? [];

    expect(inputs).toHaveLength(1);
    expect(inputs[0].sequence).toEqual(0);
    expect(matchInputsToWalletUtxos(inputs, [walletUtxo])).toEqual([walletUtxo]);
  });

  test('treats an unsigned psbt without outputs as invalid', () => {
    expect(readUnsignedBtcSend(bytesToHex(makeUnsignedTx().toPSBT()))).toBeNull();
  });

  test('treats a malformed psbt hex as invalid', () => {
    expect(readUnsignedBtcSend('not-a-psbt')).toBeNull();
  });
});
