import type { ClarityType } from '@stacks/transactions';

import type { NetworkModes } from '@leather.io/models';

export type StacksPostConditionLevel = 'strict' | 'account-only' | 'unrestricted';

export type StacksApprovalBound = 'exact' | 'at-most' | 'unbounded';

export interface StacksApprovalClarityValue {
  type: `${ClarityType}`;
  display: string;
}

export type StacksApprovalParty = 'sender' | 'other';

export type StacksApprovalPrincipal =
  | { kind: 'origin' }
  | { kind: 'standard'; address: string }
  | { kind: 'contract'; address: string; contractName: string };

export type StacksApprovalFungibleCondition =
  | 'equal'
  | 'greater'
  | 'greater-or-equal'
  | 'less'
  | 'less-or-equal';

export type StacksApprovalNonFungibleCondition = 'sends' | 'does-not-send' | 'may-send';

export type StacksApprovalPoxCondition = 'will-not-perform' | 'may-perform' | 'will-perform';

export interface StacksApprovalAsset {
  contractAddress: string;
  contractName: string;
  assetName: string;
}

export type StacksApprovalPostCondition =
  | {
      kind: 'stx';
      party: StacksApprovalParty;
      principal: StacksApprovalPrincipal;
      condition: StacksApprovalFungibleCondition;
      bound: StacksApprovalBound;
      amount: bigint;
    }
  | {
      kind: 'fungible';
      party: StacksApprovalParty;
      principal: StacksApprovalPrincipal;
      condition: StacksApprovalFungibleCondition;
      bound: StacksApprovalBound;
      amount: bigint;
      asset: StacksApprovalAsset;
    }
  | {
      kind: 'non-fungible';
      party: StacksApprovalParty;
      principal: StacksApprovalPrincipal;
      condition: StacksApprovalNonFungibleCondition;
      bound: StacksApprovalBound;
      asset: StacksApprovalAsset;
      assetId: StacksApprovalClarityValue;
    }
  | {
      kind: 'staking';
      party: StacksApprovalParty;
      principal: StacksApprovalPrincipal;
      condition: StacksApprovalFungibleCondition;
      bound: StacksApprovalBound;
      amount: bigint;
    }
  | {
      kind: 'pox';
      party: StacksApprovalParty;
      principal: StacksApprovalPrincipal;
      condition: StacksApprovalPoxCondition;
      bound: StacksApprovalBound;
    };

export type StacksApprovalMemo =
  | { kind: 'none' }
  | { kind: 'text'; text: string }
  | { kind: 'bytes'; hex: string };

export interface StacksApprovalTransfer {
  sender: string;
  recipient: string;
  amount: bigint;
  memo: StacksApprovalMemo;
}

export interface StacksApprovalPoxAddress {
  version: number;
  hashbytes: string;
  bitcoinAddress: string;
}

export type StacksApprovalArgumentPoxAddress =
  | (StacksApprovalPoxAddress & { argumentIndex: number; kind: 'address' })
  | { argumentIndex: number; kind: 'unreadable' };

export type StacksApprovalPayout =
  | { kind: 'none' }
  | (StacksApprovalPoxAddress & {
      kind: 'address';
      maxFee: bigint | null;
      minClaim: bigint | null;
    })
  | { kind: 'unreadable' };

export type StacksApprovalPayload =
  | { kind: 'token-transfer' }
  | {
      kind: 'contract-call';
      contractAddress: string;
      contractName: string;
      functionName: string;
      functionArgs: StacksApprovalClarityValue[];
      payout: StacksApprovalPayout | null;
      poxAddresses: StacksApprovalArgumentPoxAddress[];
    }
  | {
      kind: 'contract-deploy';
      contractName: string;
      codeBody: string;
      clarityVersion: number | null;
    };

export interface StacksApprovalTransactionNetwork {
  mode: NetworkModes;
  chainId: number;
}

export type StacksApprovalAnchorMode = 'on-chain-only' | 'off-chain-only' | 'any';

export interface StacksApprovalFee {
  payer: 'sender' | 'sponsor';
  senderFee: bigint;
  sponsorFee: bigint | null;
}

export interface StacksVaultPolicy {
  publicKeys: string[];
  threshold: number;
}

export type StacksExpectedSender =
  | { kind: 'single-sig' }
  | {
      kind: 'vault';
      address: string;
      signerPublicKey: string;
      savedPolicy?: StacksVaultPolicy;
    };

export type StacksSignerMembership =
  | 'not-applicable'
  | 'verified'
  | 'not-in-vault'
  | 'vault-keys-mismatch'
  | 'invalid-key'
  | 'unverified';

export type StacksVaultSignatures =
  | { status: 'known'; required: number; present: number; signerHasSigned: boolean }
  | { status: 'unknown'; required: number };

export interface StacksVaultSigner {
  publicKey: string;
  isAccount: boolean;
  hasSigned: boolean;
}

export interface StacksSignable {
  serializedTransaction: string;
  txid: string;
}

export type StacksVaultFinding =
  | 'invalid-vault-key'
  | 'vault-keys-mismatch'
  | 'signer-not-in-vault'
  | 'signature-outside-vault'
  | 'signer-already-signed'
  | 'signer-out-of-order'
  | 'enough-signatures';

export type StacksTransactionRefusal =
  | StacksVaultFinding
  | 'sender-mismatch'
  | 'sender-kind-mismatch'
  | 'network-mismatch'
  | 'chain-id-mismatch'
  | 'recipient-network-mismatch'
  | 'self-transfer';

export type StacksTransactionCaution =
  | 'unrestricted-post-condition-mode'
  | 'unprotected-staking'
  | 'unbounded-sender-outflow'
  | 'unspecified-pox-action'
  | 'argument-network-mismatch'
  | 'unreadable-payout-settings'
  | 'unreadable-pox-address'
  | 'vault-repeated-key'
  | 'vault-signer-unverified';

export interface StacksTransactionReadingContext {
  signingAccount: { address: string };
  expectedSender: StacksExpectedSender;
  network: { mode: NetworkModes };
  chainId: number;
}

export interface StacksTransactionReading {
  transactionNetwork: StacksApprovalTransactionNetwork;
  sender: string;
  isMultiSigSender: boolean;
  signerMembership: StacksSignerMembership;
  vaultSignatures: StacksVaultSignatures | null;
  vaultSigners: StacksVaultSigner[] | null;
  payload: StacksApprovalPayload;
  transfers: StacksApprovalTransfer[];
  postConditionMode: StacksPostConditionLevel;
  postConditions: StacksApprovalPostCondition[];
  fee: StacksApprovalFee;
  nonce: bigint;
  anchorMode: StacksApprovalAnchorMode;
  refusals: StacksTransactionRefusal[];
  cautions: StacksTransactionCaution[];
  signable: StacksSignable | null;
}

export type StacksTransactionApprovalFailure =
  | 'undecodable-transaction'
  | 'transaction-too-large'
  | 'non-canonical-transaction'
  | 'unsupported-payload'
  | 'invalid-name'
  | 'invalid-address'
  | 'invalid-clarity-value'
  | 'invalid-code-body'
  | 'invalid-recipient'
  | 'token-transfer-with-post-conditions'
  | 'internal-error';

export type StacksTransactionReadingResult =
  | { ok: true; reading: StacksTransactionReading }
  | { ok: false; reason: StacksTransactionApprovalFailure };
