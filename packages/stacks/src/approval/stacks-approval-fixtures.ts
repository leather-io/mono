import { hexToBytes } from '@stacks/common';
import { ChainId } from '@stacks/network';
import {
  AddressHashMode,
  AddressVersion,
  type ClarityValue,
  type StacksTransactionWire,
  TransactionSigner,
  addressFromPublicKeys,
  addressToString,
  bufferCV,
  compressPublicKey,
  contractPrincipalCV,
  createStacksPublicKey,
  makeUnsignedSTXTokenTransfer,
  privateKeyToAddress,
  privateKeyToPublic,
  serializeCV,
  someCV,
  tupleCV,
  uintCV,
} from '@stacks/transactions';

import type {
  StacksExpectedSender,
  StacksTransactionReadingContext,
  StacksVaultPolicy,
} from './stacks-transaction-reading.types';

function publicKeyOf(privateKey: string) {
  return compressPublicKey(privateKeyToPublic(privateKey));
}

export const privateKey = `${'0123456789abcdef'.repeat(4)}01`;
export const publicKey = publicKeyOf(privateKey);
export const sender = privateKeyToAddress(privateKey, 'testnet');
export const recipient = 'ST3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SK5QGMWP';
export const mainnetAddress = 'SP3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SH15ZP2H';
export const singleSig: StacksTransactionReadingContext = {
  signingAccount: { address: sender },
  expectedSender: { kind: 'single-sig' },
  network: { mode: 'testnet' },
  chainId: ChainId.Testnet,
};

export const firstPrivateKey = `${'1'.repeat(64)}01`;
export const secondPrivateKey = `${'2'.repeat(64)}01`;
export const thirdPrivateKey = `${'3'.repeat(64)}01`;
export const outsiderPrivateKey = `${'4'.repeat(64)}01`;
export const firstKey = publicKeyOf(firstPrivateKey);
export const secondKey = publicKeyOf(secondPrivateKey);
export const thirdKey = publicKeyOf(thirdPrivateKey);
export const outsiderKey = publicKeyOf(outsiderPrivateKey);
export const memberKeys = [firstKey, secondKey, thirdKey];
export const threshold = 2;
export const savedPolicy: StacksVaultPolicy = { publicKeys: memberKeys, threshold };

export function vaultAddress(keys: string[], hashMode = AddressHashMode.P2SHNonSequential) {
  return addressToString(
    addressFromPublicKeys(
      AddressVersion.TestnetMultiSig,
      hashMode,
      threshold,
      keys.map(createStacksPublicKey)
    )
  );
}

export const testnetVaultAddress = vaultAddress(memberKeys);
export const sequentialVaultAddress = vaultAddress(memberKeys, AddressHashMode.P2SH);

export function buildVaultTransfer(keys = memberKeys, useNonSequentialMultiSig = true) {
  return makeUnsignedSTXTokenTransfer({
    recipient,
    amount: 250n,
    fee: 300n,
    nonce: 0n,
    publicKeys: keys,
    numSignatures: threshold,
    useNonSequentialMultiSig,
    network: 'testnet',
  });
}

export function buildSequentialTransfer() {
  return buildVaultTransfer(memberKeys, false);
}

export function vault(
  signerPublicKey: string,
  policy: StacksVaultPolicy = savedPolicy,
  address = testnetVaultAddress
): StacksExpectedSender {
  return { kind: 'vault', address, signerPublicKey, savedPolicy: policy };
}

export function unsavedVault(signerPublicKey: string): StacksExpectedSender {
  return { kind: 'vault', address: testnetVaultAddress, signerPublicKey };
}

export function sign(transaction: StacksTransactionWire, ...privateKeys: string[]) {
  const signer = new TransactionSigner(transaction);
  privateKeys.forEach(key => signer.signOrigin(key));
  return transaction;
}

export const bootAddress = 'ST000000000000000000002AMW42H';
export const otherAddress = 'ST2VCQJGH7PHP2DJK7Z0V48AGBHQAW3R3W2CK11A';
export const signerManager = contractPrincipalCV(otherAddress, 'signer-manager');
export const p2wpkhHash = '751e76e8199196d454941c45d1b3a323f1433bd6';
export const p2wpkhTestnet = 'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx';

export function poxAddress(version: string, hashbytes: string) {
  return tupleCV({
    version: bufferCV(hexToBytes(version)),
    hashbytes: bufferCV(hexToBytes(hashbytes)),
  });
}

export function calldata(value: ClarityValue) {
  return someCV(bufferCV(hexToBytes(serializeCV(value))));
}

export function stakeArgs(last: ClarityValue) {
  return [signerManager, uintCV(1000), uintCV(1), uintCV(100), last];
}
