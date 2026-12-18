import fc from 'fast-check';

import { ChainId, type NetworkModes } from '@leather.io/models';

import { requesterArbitrary } from '../approval-generators.test-utils';
import type {
  ApprovalBlockReason,
  ApprovalRequesterView,
  ApprovalWarningReason,
} from '../approval.types';
import type { StacksTransactionApprovalContext } from './stacks-transaction-approval.types';

function oneIn(count: number) {
  return fc.oneof(
    { arbitrary: fc.constant(false), weight: count - 1 },
    { arbitrary: fc.constant(true), weight: 1 }
  );
}

const chainIds: Record<NetworkModes, number> = {
  mainnet: ChainId.Mainnet,
  testnet: ChainId.Testnet,
};
const highFeeMicroStx = 5_000_000n;
const maxUint64 = 2n ** 64n - 1n;
const amountArbitrary = fc.bigInt({ min: 0n, max: maxUint64 });

function otherMode(mode: NetworkModes): NetworkModes {
  return mode === 'mainnet' ? 'testnet' : 'mainnet';
}

export interface GeneratedApprovalCase {
  mode: NetworkModes;
  senderPublicKey: string;
  sponsorPublicKey: string;
  sender: string;
  recipient: string;
  payload: 'transfer' | 'call' | 'unrestricted-call';
  amount: bigint;
  fee: bigint;
  nonce: bigint;
  sponsorFee: bigint | null;
  context: StacksTransactionApprovalContext;
  requesterView: ApprovalRequesterView;
  blockReasons: ApprovalBlockReason[];
  warningReasons: ApprovalWarningReason[];
}

interface GeneratedAccount {
  publicKey: string;
  addresses: Record<NetworkModes, string>;
}

const accounts: GeneratedAccount[] = [
  {
    publicKey: '031b84c5567b126440995d3ed5aaba0565d71e1834604819ff9c17f5e9d5dd078f',
    addresses: {
      mainnet: 'SP1WV0048ERKB55592H81MK6J4TTRP8TSGC4JX54N',
      testnet: 'ST1WV0048ERKB55592H81MK6J4TTRP8TSGE8VSTHJ',
    },
  },
  {
    publicKey: '024d4b6cd1361032ca9bd2aeb9d900aa4d45d9ead80ac9423374c451a7254d0766',
    addresses: {
      mainnet: 'SP3NW1VGB5AWYG9VTC062A53NW8N34GD1R7QANGAJ',
      testnet: 'ST3NW1VGB5AWYG9VTC062A53NW8N34GD1R487DK2N',
    },
  },
  {
    publicKey: '02531fe6068134503d2723133227c867ac8fa6c83c537e9a44c3c5bdbdcb1fe337',
    addresses: {
      mainnet: 'SP10QTJZ91MTKCCK7Q3SAZBY9AC8H3H0TWK14V0MZ',
      testnet: 'ST10QTJZ91MTKCCK7Q3SAZBY9AC8H3H0TWKH6JV5P',
    },
  },
  {
    publicKey: '03462779ad4aad39514614751a71085f2f10e1c7a593e4e030efb5b8721ce55b0b',
    addresses: {
      mainnet: 'SP248VEYQK67SZ06MZ0NMZ776TP42YC8AXJWQ8A78',
      testnet: 'ST248VEYQK67SZ06MZ0NMZ776TP42YC8AXJHJEB7W',
    },
  },
];

const mismatchRarity = 7;
const sponsorRarity = 4;

export const approvalCaseArbitrary: fc.Arbitrary<GeneratedApprovalCase> = fc
  .record({
    mode: fc.constantFrom<NetworkModes>('mainnet', 'testnet'),
    accounts: fc.shuffledSubarray(accounts, { minLength: accounts.length }),
    fee: fc.oneof(
      fc.bigInt({ min: 0n, max: highFeeMicroStx }),
      fc.constantFrom(highFeeMicroStx, highFeeMicroStx + 1n),
      fc.bigInt({ min: highFeeMicroStx + 1n, max: maxUint64 })
    ),
    nonce: amountArbitrary,
    amount: amountArbitrary,
    isSponsored: oneIn(sponsorRarity),
    sponsorFee: amountArbitrary,
    payload: fc.constantFrom<GeneratedApprovalCase['payload']>(
      'transfer',
      'call',
      'unrestricted-call'
    ),
    mismatchesNetwork: oneIn(mismatchRarity),
    mismatchesChainId: oneIn(mismatchRarity),
    mismatchesSender: oneIn(mismatchRarity),
    requester: requesterArbitrary,
    index: fc.nat({ max: 4 }),
    signer: fc.constantFrom<'software' | 'ledger'>('software', 'ledger'),
  })
  .map(({ mode, fee, isSponsored, requester, payload, ...choices }) => {
    const [senderAccount, recipientAccount, otherAccount, sponsorAccount] = choices.accounts;
    if (!senderAccount || !recipientAccount || !otherAccount || !sponsorAccount)
      throw new Error('Expected four accounts');
    const sender = senderAccount.addresses[mode];
    const contextMode = choices.mismatchesNetwork ? otherMode(mode) : mode;
    return {
      mode,
      senderPublicKey: senderAccount.publicKey,
      sponsorPublicKey: sponsorAccount.publicKey,
      sender,
      recipient: recipientAccount.addresses[mode],
      payload,
      amount: choices.amount,
      fee,
      nonce: choices.nonce,
      sponsorFee: isSponsored ? choices.sponsorFee : null,
      context: {
        requester: requester.requester,
        signingAccount: {
          address: choices.mismatchesSender ? otherAccount.addresses[mode] : sender,
          index: choices.index,
          signer: choices.signer,
        },
        expectedSender: { kind: 'single-sig' },
        network: { id: contextMode, name: contextMode, mode: contextMode },
        chainId: chainIds[choices.mismatchesChainId ? otherMode(mode) : mode],
      },
      requesterView: requester.view,
      blockReasons: [
        ...requester.blockReasons,
        ...(choices.mismatchesNetwork ? ['network-mismatch' as const] : []),
        ...(choices.mismatchesChainId ? ['chain-id-mismatch' as const] : []),
        ...(choices.mismatchesSender ? ['sender-mismatch' as const] : []),
      ],
      warningReasons: [
        ...requester.warningReasons,
        ...(payload === 'unrestricted-call'
          ? ['unrestricted-post-condition-mode' as const, 'unprotected-staking' as const]
          : []),
        ...(fee > highFeeMicroStx && !isSponsored ? ['high-fee' as const] : []),
      ],
    };
  });
