import { LedgerError, type ResponseAddress, type ResponseSign } from '@zondax/ledger-stacks';
import { describe, expect, test, vi } from 'vitest';

import { makePqVaultDerivationPath, pqVaultSeedMessage } from '@leather.io/stacks';

import { makeFakeLedgerStacksApp } from '../../utils/ledger-app.mocks';
import { signPqVaultSeedsOnLedger } from './pq-vault-seed-signing.utils';

const account = {
  index: 3,
  derivationPath: "m/44'/5757'/0'/0/3",
  stxPublicKey: '02'.padEnd(66, 'ab'),
};
const recoveryByte = 0x01;

function vrsSignature(keyIndex: number) {
  return Buffer.from([recoveryByte, ...Array.from({ length: 64 }, () => keyIndex + 10)]);
}

function addressResponse(publicKey: string): ResponseAddress {
  return {
    returnCode: LedgerError.NoErrors,
    errorMessage: 'No errors',
    publicKey: Buffer.from(publicKey, 'hex'),
    address: '',
  };
}

function signResponse(returnCode: LedgerError, signatureVRS = Buffer.alloc(0)): ResponseSign {
  return {
    returnCode,
    errorMessage: returnCode === LedgerError.NoErrors ? 'No errors' : 'Rejected',
    signatureVRS,
    signatureCompact: Buffer.alloc(0),
    signatureDER: Buffer.alloc(0),
    postSignHash: Buffer.alloc(0),
  };
}

function makeApp(publicKey = account.stxPublicKey) {
  const getAddressAndPubKey = vi.fn(() => Promise.resolve(addressResponse(publicKey)));
  const showAddressAndPubKey = vi.fn(() => Promise.resolve(addressResponse(publicKey)));
  const getIdentityPubKey = vi.fn(() => Promise.resolve(addressResponse(publicKey)));
  const sign_msg = vi.fn((path: string) => {
    const keyIndex = [0, 1, 2].find(
      index => makePqVaultDerivationPath(account.index, index) === path
    );
    return Promise.resolve(signResponse(LedgerError.NoErrors, vrsSignature(keyIndex ?? 99)));
  });
  const stacksApp = makeFakeLedgerStacksApp({
    getAddressAndPubKey,
    showAddressAndPubKey,
    getIdentityPubKey,
    sign_msg,
  });
  return { stacksApp, getAddressAndPubKey, showAddressAndPubKey, getIdentityPubKey, sign_msg };
}

describe(signPqVaultSeedsOnLedger.name, () => {
  test('signs pqSTX at the vault path and keeps r || s without the V byte', async () => {
    const { stacksApp, sign_msg } = makeApp();

    const result = await signPqVaultSeedsOnLedger(stacksApp, { account, keyIndexes: [0] });

    expect(sign_msg).toHaveBeenCalledTimes(1);
    expect(sign_msg).toHaveBeenCalledWith(
      makePqVaultDerivationPath(account.index, 0),
      pqVaultSeedMessage
    );
    expect(result).toEqual({
      status: 'signed',
      seedSignatures: [new Uint8Array(vrsSignature(0).subarray(1))],
    });
  });

  test('asks the device once more for the next key index', async () => {
    const { stacksApp, sign_msg } = makeApp();

    const result = await signPqVaultSeedsOnLedger(stacksApp, { account, keyIndexes: [1, 2] });

    expect(sign_msg.mock.calls).toEqual([
      [makePqVaultDerivationPath(account.index, 1), pqVaultSeedMessage],
      [makePqVaultDerivationPath(account.index, 2), pqVaultSeedMessage],
    ]);
    expect(result).toEqual({
      status: 'signed',
      seedSignatures: [
        new Uint8Array(vrsSignature(1).subarray(1)),
        new Uint8Array(vrsSignature(2).subarray(1)),
      ],
    });
  });

  test('requests keys only at the account path, never at the vault path', async () => {
    const { stacksApp, getAddressAndPubKey, showAddressAndPubKey, getIdentityPubKey } = makeApp();

    await signPqVaultSeedsOnLedger(stacksApp, { account, keyIndexes: [0, 1] });

    expect(getAddressAndPubKey).toHaveBeenCalledTimes(1);
    expect(getAddressAndPubKey).toHaveBeenCalledWith(account.derivationPath, expect.anything());
    expect(showAddressAndPubKey).not.toHaveBeenCalled();
    expect(getIdentityPubKey).not.toHaveBeenCalled();
  });

  test('refuses before signing when the connected device does not hold the account', async () => {
    const { stacksApp, sign_msg } = makeApp('03'.padEnd(66, 'cd'));

    const result = await signPqVaultSeedsOnLedger(stacksApp, { account, keyIndexes: [0] });

    expect(result).toEqual({ status: 'wrong-device' });
    expect(sign_msg).not.toHaveBeenCalled();
  });

  test('reports a rejection on the device', async () => {
    const { stacksApp, sign_msg } = makeApp();
    sign_msg.mockResolvedValueOnce(signResponse(LedgerError.TransactionRejected));

    const result = await signPqVaultSeedsOnLedger(stacksApp, { account, keyIndexes: [0, 1] });

    expect(result).toEqual({ status: 'rejected' });
    expect(sign_msg).toHaveBeenCalledTimes(1);
  });
});
