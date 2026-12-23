import { LedgerError } from '@zondax/ledger-stacks';

import { makePqVaultDerivationPath, pqVaultSeedMessage } from '@leather.io/stacks';

import type { LedgerStacksApp } from '../../utils/ledger-app';
import {
  hasLedgerReturnCode,
  requestPublicKeyForStxAccount,
  signLedgerStacksUtf8Message,
} from '../../utils/stacks-ledger-utils';

export const pqVaultWrongLedgerMessage = 'The connected Ledger does not hold this account';

const seedSignatureStart = 1;
const seedSignatureEnd = 65;

interface PqVaultSeedSigningAccount {
  index: number;
  derivationPath: string;
  stxPublicKey: string;
}

interface SignPqVaultSeedsOnLedgerArgs {
  account: PqVaultSeedSigningAccount;
  keyIndexes: number[];
  onAwaitingDevice?(keyIndex: number): void;
}

type PqVaultSeedSigningResult =
  | { status: 'signed'; seedSignatures: Uint8Array[] }
  | { status: 'wrong-device' }
  | { status: 'rejected' }
  | { status: 'failed'; error: string };

export async function signPqVaultSeedsOnLedger(
  stacksApp: LedgerStacksApp,
  { account, keyIndexes, onAwaitingDevice }: SignPqVaultSeedsOnLedgerArgs
): Promise<PqVaultSeedSigningResult> {
  const accountKey = await requestPublicKeyForStxAccount(stacksApp)(account.derivationPath);
  if (!hasLedgerReturnCode(accountKey, LedgerError.NoErrors))
    return { status: 'failed', error: accountKey.errorMessage };
  if (accountKey.publicKey.toString('hex') !== account.stxPublicKey.toLowerCase())
    return { status: 'wrong-device' };

  const seedSignatures: Uint8Array[] = [];
  for (const keyIndex of keyIndexes) {
    onAwaitingDevice?.(keyIndex);
    const response = await signLedgerStacksUtf8Message(stacksApp)(
      pqVaultSeedMessage,
      makePqVaultDerivationPath(account.index, keyIndex)
    );
    if (hasLedgerReturnCode(response, LedgerError.TransactionRejected))
      return { status: 'rejected' };
    if (!hasLedgerReturnCode(response, LedgerError.NoErrors))
      return { status: 'failed', error: response.errorMessage };
    seedSignatures.push(
      new Uint8Array(response.signatureVRS.subarray(seedSignatureStart, seedSignatureEnd))
    );
  }
  return { status: 'signed', seedSignatures };
}
