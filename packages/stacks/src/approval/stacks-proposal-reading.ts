import { hexToBytes } from '@stacks/common';
import { AddressHashMode } from '@stacks/transactions';

import { ChainId, type NetworkModes } from '@leather.io/models';

import { readStacksPolicyForApproval } from './stacks-policy-reading';
import {
  decodeStacksTransaction,
  readDecodedStacksTransaction,
} from './stacks-transaction-reading';
import type {
  StacksTransactionReading,
  StacksTransactionReadingResult,
  StacksTransactionRefusal,
} from './stacks-transaction-reading.types';

const placeholderNonce = 0;

export interface StacksProposalPolicy {
  address: string;
  publicKeys: string[];
  threshold: number;
}

export interface StacksProposalReadingContext {
  policy: StacksProposalPolicy;
  accountPublicKey: string;
  network: { mode: NetworkModes };
  chainId: number;
}

export type StacksProposalNetworkId = 'stx:mainnet' | 'stx:testnet';

export interface StacksProposalReading extends StacksTransactionReading {
  proposalNetwork: StacksProposalNetworkId;
}

export type StacksProposalReadingResult =
  | { ok: true; reading: StacksProposalReading }
  | Extract<StacksTransactionReadingResult, { ok: false }>;

function deriveProposal(
  serializedTransaction: unknown,
  { policy, accountPublicKey, network, chainId }: StacksProposalReadingContext
): StacksProposalReadingResult {
  const decoded = decodeStacksTransaction(serializedTransaction);
  if (!decoded.ok) return decoded;
  const { transaction } = decoded.value;
  const { address, publicKeys, threshold } = policy;
  const condition = transaction.auth.spendingCondition;
  transaction.setNonce(placeholderNonce);
  const hex = transaction.serialize();
  const read = readDecodedStacksTransaction(
    { transaction, hex, bytes: hexToBytes(hex) },
    {
      signingAccount: { address },
      expectedSender: {
        kind: 'vault',
        address,
        signerPublicKey: accountPublicKey,
        savedPolicy: { publicKeys, threshold },
      },
      network,
      chainId,
    }
  );
  if (!read.ok) return read;
  const { reading } = read;
  const saved = readStacksPolicyForApproval({
    publicKeys,
    threshold,
    mode: network.mode,
    accountPublicKey,
  });
  const isMainnet = network.mode === 'mainnet';
  const found = new Set<StacksTransactionRefusal>(reading.refusals);
  if ('fields' in condition && condition.hashMode !== AddressHashMode.P2SHNonSequential)
    found.add('sender-kind-mismatch');
  if (saved.address !== address) found.add('vault-keys-mismatch');
  if (!saved.isAccountSigner) found.add('signer-not-in-vault');
  if ((chainId === ChainId.Mainnet) !== isMainnet) found.add('chain-id-mismatch');
  const refusals = [...found];
  return {
    ok: true,
    reading: {
      ...reading,
      refusals,
      signable: refusals.length > 0 ? null : reading.signable,
      proposalNetwork: isMainnet ? 'stx:mainnet' : 'stx:testnet',
    },
  };
}

export function readStacksProposal(
  serializedTransaction: unknown,
  context: StacksProposalReadingContext
): StacksProposalReadingResult {
  try {
    return deriveProposal(serializedTransaction, context);
  } catch {
    return { ok: false, reason: 'internal-error' };
  }
}
