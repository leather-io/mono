import ecc from '@bitcoinerlab/secp256k1';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils';
import * as secp from '@noble/secp256k1';
import * as btc from '@scure/btc-signer';
import * as bitcoin from 'bitcoinjs-lib';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import type { BitcoinNetworkModes } from '@leather.io/models';

import { getBtcSignerLibNetworkConfigByMode } from '../utils/bitcoin.network';
import { createBitcoinAddress } from '../validation/bitcoin-address';
import {
  type Bip322ApprovalPaymentType,
  maxBip322MessageBytes,
  readBip322MessageForApproval,
} from './bip322-approval-reading';
import {
  createNativeSegwitBitcoinJsSigner,
  createTaprootBitcoinJsSigner,
  signBip322MessageSimple,
} from './sign-message-bip322-bitcoinjs';
import { verifyP2wpkhBip322Signature } from './verify-message-bip322';

const privateKeyHexLength = 64;
const messageTag = sha256(utf8ToBytes('BIP0322-signed-message'));
const emptyOpReturn = '6a';
const vectorKey = btc.WIF().decode('L3VFeEujGtevx9w18HD1fhRbCH67Az2dpCymeRE1SoPK6XQtaN2k');

function toPrivateKey(seed: number) {
  return hexToBytes(seed.toString(16).padStart(privateKeyHexLength, '0'));
}

function taggedMessageHash(message: string) {
  return bytesToHex(
    sha256(Uint8Array.from([...messageTag, ...messageTag, ...utf8ToBytes(message)]))
  );
}

interface MessageCase {
  privateKey: Uint8Array;
  paymentType: Bip322ApprovalPaymentType;
  network: BitcoinNetworkModes;
  message: string;
}

const messageCase: fc.Arbitrary<MessageCase> = fc.record({
  privateKey: fc.integer({ min: 1, max: 1_000_000 }).map(toPrivateKey),
  paymentType: fc.constantFrom<Bip322ApprovalPaymentType>('p2wpkh', 'p2tr'),
  network: fc.constantFrom<BitcoinNetworkModes>('mainnet', 'testnet'),
  message: fc.string({ unit: 'binary', maxLength: 80 }),
});

function readCase({ privateKey, paymentType, network, message }: MessageCase) {
  const publicKey = secp.getPublicKey(privateKey, true);
  return readBip322MessageForApproval({
    message,
    paymentType,
    network,
    accountKeys: { nativeSegwit: publicKey, taproot: publicKey },
  });
}

function addressOf({ privateKey, paymentType, network }: MessageCase) {
  const address = btc.getAddress(
    paymentType === 'p2wpkh' ? 'wpkh' : 'tr',
    privateKey,
    getBtcSignerLibNetworkConfigByMode(network)
  );
  if (!address) throw new Error('Expected an address');
  return address;
}

interface WalletSignature {
  psbtHex: string;
  witness: Uint8Array[];
  signature: string;
}

async function signAsTheWalletDoes(testCase: MessageCase): Promise<WalletSignature> {
  const { privateKey, paymentType, network, message } = testCase;
  const captured = { psbtHex: '' };
  const signed = await signBip322MessageSimple({
    address: createBitcoinAddress(addressOf(testCase)),
    message,
    network,
    signPsbt(psbt: bitcoin.Psbt) {
      if (paymentType === 'p2tr') {
        const internalKey = Buffer.from(secp.getPublicKey(privateKey, true).slice(1));
        psbt.data.inputs.forEach(input => (input.tapInternalKey = internalKey));
      }
      captured.psbtHex = psbt.toHex();
      psbt.signAllInputs(
        paymentType === 'p2tr'
          ? createTaprootBitcoinJsSigner(Buffer.from(privateKey))
          : createNativeSegwitBitcoinJsSigner(Buffer.from(privateKey))
      );
      return Promise.resolve(btc.Transaction.fromPSBT(psbt.toBuffer()));
    },
  });
  const [input] = signed.virtualToSign.ins;
  if (!input) throw new Error('Expected a signed input');
  return { psbtHex: captured.psbtHex, witness: input.witness, signature: signed.signature };
}

function isSignatureOverHash(testCase: MessageCase, witness: Uint8Array[], signatureHash: string) {
  const hash = hexToBytes(signatureHash);
  const [signature, publicKey] = witness;
  if (!signature) return false;
  if (testCase.paymentType === 'p2wpkh') {
    if (!publicKey) return false;
    const decoded = bitcoin.script.signature.decode(signature);
    return decoded.hashType === 1 && ecc.verify(hash, publicKey, decoded.signature);
  }
  const outputKey = btc
    .Address(getBtcSignerLibNetworkConfigByMode(testCase.network))
    .decode(addressOf(testCase));
  return outputKey.type === 'tr' && ecc.verifySchnorr(hash, outputKey.pubkey, signature);
}

function readMessage(testCase: MessageCase) {
  const { signing } = readCase(testCase);
  if (!signing) throw new Error('Expected a readable message');
  return signing;
}

describe(readBip322MessageForApproval.name, () => {
  test('matches the BIP-322 test vector for an empty message', () => {
    const vector: MessageCase = {
      privateKey: vectorKey,
      paymentType: 'p2wpkh',
      network: 'mainnet',
      message: '',
    };
    const reading = readCase(vector);
    const message = readMessage(vector);
    const toSign = bitcoin.Psbt.fromHex(message.psbtHex);
    expect(reading.signer).toEqual({
      paymentType: 'p2wpkh',
      address: 'bc1q9vza2e8x573nczrlzms0wvx3gsqjx7vavgkx0l',
      publicKey: bytesToHex(secp.getPublicKey(vectorKey, true)),
    });
    expect(message.messageHash).toEqual(
      'c90c269c4f8fcbe6880f72a721ddfbf1914268a794cbb21cfafee13770ae19f1'
    );
    expect(bytesToHex(Uint8Array.from(toSign.txInputs[0]?.hash ?? []).reverse())).toEqual(
      'c5680aa69bb8d860bf82d4e9cd3504b55dde018de765a91bb566283c545a99a7'
    );
    expect(bitcoin.Transaction.fromBuffer(toSign.data.getTransaction()).getId()).toEqual(
      '1e9654e951a5ba44c8604c4de6c67fd78a27e81dcadcfe1edf638ba3aaebaed6'
    );
  });

  test('gives the hash that the wallet signature is made over, for the PSBT the wallet signs', async () => {
    await fc.assert(
      fc.asyncProperty(messageCase, async testCase => {
        const reading = readCase(testCase);
        const message = readMessage(testCase);
        const signed = await signAsTheWalletDoes(testCase);
        expect(reading.signer?.address).toEqual(addressOf(testCase));
        expect(message.psbtHex).toEqual(signed.psbtHex);
        expect(message.messageHash).toEqual(taggedMessageHash(testCase.message));
        expect(message.byteLength).toEqual(utf8ToBytes(testCase.message).length);
        expect(message.sighashType).toEqual(testCase.paymentType === 'p2wpkh' ? 1 : 0);
        expect(isSignatureOverHash(testCase, signed.witness, message.signatureHash)).toEqual(true);
        if (testCase.paymentType === 'p2wpkh')
          expect(
            verifyP2wpkhBip322Signature(addressOf(testCase), testCase.message, signed.signature)
          ).toEqual(true);
      }),
      { numRuns: 60 }
    );
  });

  test('builds a transaction that spends nothing real, whatever the message', () => {
    fc.assert(
      fc.property(messageCase, testCase => {
        const toSign = bitcoin.Psbt.fromHex(readMessage(testCase).psbtHex);
        const transaction = bitcoin.Transaction.fromBuffer(toSign.data.getTransaction());
        const [input] = transaction.ins;
        const [output] = transaction.outs;
        expect(transaction.version).toEqual(0);
        expect(transaction.locktime).toEqual(0);
        expect(transaction.ins.length).toEqual(1);
        expect(transaction.outs.length).toEqual(1);
        expect(input?.index).toEqual(0);
        expect(input?.sequence).toEqual(0);
        expect(output?.value).toEqual(0n);
        expect(bytesToHex(output?.script ?? Uint8Array.of())).toEqual(emptyOpReturn);
        const toSpend = bitcoin.Transaction.fromBuffer(
          Buffer.from(toSign.data.inputs[0]?.nonWitnessUtxo ?? [])
        );
        expect(bytesToHex(input?.hash ?? Uint8Array.of())).toEqual(bytesToHex(toSpend.getHash()));
        expect(toSpend.version).toEqual(0);
        expect(toSpend.ins.length).toEqual(1);
        expect(bytesToHex(toSpend.ins[0]?.hash ?? Uint8Array.of())).toEqual('00'.repeat(32));
        expect(toSpend.ins[0]?.index).toEqual(0xffffffff);
        expect(bytesToHex(toSpend.ins[0]?.script ?? Uint8Array.of())).toEqual(
          `0020${taggedMessageHash(testCase.message)}`
        );
        expect(toSpend.outs.map(out => out.value)).toEqual([0n]);
      }),
      { numRuns: 200 }
    );
  });

  test('does not give the signature hash of a real transaction sent in as the message', () => {
    const publicKey = secp.getPublicKey(vectorKey, true);
    const payment = btc.p2wpkh(publicKey);
    const realTransaction = new bitcoin.Transaction();
    realTransaction.version = 2;
    realTransaction.addInput(Buffer.from('11'.repeat(32), 'hex'), 0, 0xfffffffd);
    realTransaction.addOutput(Buffer.from(payment.script), 90_000n);
    const scriptCode = btc.p2pkh(publicKey).script;
    const realHashes = [1, 2, 3, 0x81, 0x82, 0x83].map(sighashType =>
      bytesToHex(realTransaction.hashForWitnessV0(0, scriptCode, 100_000n, sighashType))
    );
    const rawTransaction = realTransaction.toBuffer();
    const attempts = [
      realTransaction.toHex(),
      String.fromCharCode(...rawTransaction),
      realTransaction.getId(),
      ...realHashes,
    ];
    attempts.forEach(message => {
      const read = readMessage({
        privateKey: vectorKey,
        paymentType: 'p2wpkh',
        network: 'mainnet',
        message,
      });
      expect(realHashes).not.toContain(read.signatureHash);
      expect(read.messageHash).toEqual(taggedMessageHash(message));
      expect(read.psbtHex).not.toContain('11'.repeat(32));
    });
  });

  test('reads a message of exactly the size limit and not one byte more', () => {
    const base: MessageCase = {
      privateKey: vectorKey,
      paymentType: 'p2tr',
      network: 'mainnet',
      message: 'a'.repeat(maxBip322MessageBytes),
    };
    expect(readCase(base)).toMatchObject({ isTooLarge: false, signing: { byteLength: 16384 } });
    expect(readCase({ ...base, message: `${base.message}a` })).toMatchObject({
      isTooLarge: true,
      signing: null,
    });
    expect(readCase({ ...base, message: '中'.repeat(maxBip322MessageBytes / 2) })).toMatchObject({
      isTooLarge: true,
      signing: null,
    });
  });

  test('has no signer when the account has no key for the payment type', () => {
    const publicKey = secp.getPublicKey(vectorKey, true);
    expect(
      readBip322MessageForApproval({
        message: 'hi',
        paymentType: 'p2tr',
        network: 'mainnet',
        accountKeys: { nativeSegwit: publicKey, taproot: null },
      })
    ).toEqual({
      accountAddresses: {
        nativeSegwit: 'bc1q9vza2e8x573nczrlzms0wvx3gsqjx7vavgkx0l',
        taproot: null,
      },
      signer: null,
      isTooLarge: false,
      signing: null,
    });
  });
});
