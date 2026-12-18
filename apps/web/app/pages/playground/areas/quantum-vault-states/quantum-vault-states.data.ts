import { quantumVaultContent } from '~/features/quantum-vault/quantum-vault-content';
import {
  type VaultTxKind,
  type VaultTxOutcome,
} from '~/features/quantum-vault/transactions/quantum-vault-tx-status';
import { getVaultWalletErrorMessage } from '~/features/quantum-vault/utils/quantum-vault-wallet-error';

import { RpcErrorCode } from '@leather.io/rpc';

import { type ActivityFixture, type QuantumVaultFixture } from './quantum-vault-fixture';

const owner = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
const recipient = 'ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG';
const mainnetOwner = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';

const vaultKey = `0x${'a3f19c07'.repeat(14)}`;

const readAt = Date.UTC(2026, 11, 18, 10, 30);

function stx(amount: number) {
  return BigInt(Math.round(amount * 1_000_000));
}

function fixture(overrides: Partial<QuantumVaultFixture> = {}): QuantumVaultFixture {
  return {
    owner,
    step: 1,
    reachedSteps: null,
    action: null,
    vault: { status: 'ready', data: { key: vaultKey, keyIndex: 0n, leaf: 3 } },
    stxBalance: {
      status: 'ready',
      data: { availableMicroStx: stx(250.75), lockedMicroStx: null },
    },
    vaultedBalance: { status: 'ready', data: stx(12.5) },
    pendingVaultCall: { status: 'ready', data: false },
    readAt,
    hasPendingTx: false,
    hasRegisterSubmitted: false,
    isKeyVerified: false,
    unsentSignature: null,
    amountInput: '',
    recipientInput: '',
    signingAnswered: null,
    error: null,
    activities: [],
    ...overrides,
  };
}

const noVault = fixture({
  vault: { status: 'ready', data: null },
  vaultedBalance: { status: 'ready', data: 0n },
});

const unsentWithdraw = fixture({
  action: 'withdraw',
  unsentSignature: {
    action: 'withdraw-stx',
    amount: stx(5).toString(),
    recipient,
    signature: '0x01',
    nextKey: vaultKey,
  },
});

const unsentRotate = fixture({
  action: 'rotate',
  unsentSignature: { action: 'rotate-key', signature: '0x01', nextKey: vaultKey },
});

export interface FrameDefinition {
  id: string;
  label: string;
  note: string;
  fixture: QuantumVaultFixture;
  touchFields?: boolean;
}

interface SectionDefinition {
  id: string;
  title: string;
  description: string;
  frames: FrameDefinition[];
}

const step1: SectionDefinition = {
  id: 'step-1',
  title: 'Step 1: Vault',
  description:
    'Where the page lands. Choice cards enable and disable from what the reads say, and the notes above the card stack in a fixed order.',
  frames: [
    {
      id: 's1-no-vault',
      label: 'No vault yet',
      note: 'The first deposit creates the vault. Withdrawal is unavailable.',
      fixture: noVault,
    },
    {
      id: 's1-vault',
      label: 'Existing vault, 29 of 32 signatures left',
      note: 'Vault key row with copy button, signature count, three choice cards.',
      fixture: fixture(),
    },
    {
      id: 's1-registered',
      label: 'Vault key submitted, not confirmed yet',
      note: 'No vault on chain, but a register transaction went out in this visit. Deposit is offered and the pending note shows.',
      fixture: fixture({
        vault: { status: 'ready', data: null },
        vaultedBalance: { status: 'ready', data: 0n },
        hasRegisterSubmitted: true,
        hasPendingTx: true,
      }),
    },
    {
      id: 's1-pending',
      label: 'Pending transaction note',
      note: 'A vault transaction from this account is in the mempool. Withdraw and Replace key are off.',
      fixture: fixture({ pendingVaultCall: { status: 'ready', data: true } }),
    },
    {
      id: 's1-pending-read-failed',
      label: 'Mempool read failed',
      note: 'The pending check could not be read, so Withdraw and Replace key stay off.',
      fixture: fixture({ pendingVaultCall: { status: 'error' } }),
    },
    {
      id: 's1-vault-read-failed',
      label: 'Vault read failed',
      note: 'Error callout. Everything is off and there is no empty state.',
      fixture: fixture({ vault: { status: 'error' } }),
    },
    {
      id: 's1-vault-loading',
      label: 'Vault read still loading',
      note: 'No notes, no empty state, every choice card disabled.',
      fixture: fixture({ vault: { status: 'loading' } }),
    },
    {
      id: 's1-last-signature',
      label: 'Last signature (leaf 31)',
      note: 'One vault signature left. The warning shows and Withdraw is off. Replace key stays on.',
      fixture: fixture({
        vault: { status: 'ready', data: { key: vaultKey, keyIndex: 0n, leaf: 31 } },
      }),
    },
    {
      id: 's1-unsent',
      label: 'Unsent vault signature',
      note: 'Leather already made a signature that was never sent. The card shrinks to a warning and Continue.',
      fixture: unsentWithdraw,
    },
  ],
};

const step2: SectionDefinition = {
  id: 'step-2',
  title: 'Step 2: Amount',
  description:
    'Inputs are read-only here. Frames marked touched fire the blur the page waits for before it shows validation.',
  frames: [
    {
      id: 's2-create-empty',
      label: 'First deposit, empty',
      note: 'Create-vault variant of step 2. Review is disabled.',
      fixture: fixture({ ...noVault, step: 2, action: 'create' }),
    },
    {
      id: 's2-create-filled',
      label: 'First deposit, filled',
      note: 'Valid amount. The micro-STX line appears and Review enables.',
      fixture: fixture({ ...noVault, step: 2, action: 'create', amountInput: '25' }),
    },
    {
      id: 's2-deposit-empty-error',
      label: 'Deposit, empty and touched',
      note: 'Enter an amount error.',
      fixture: fixture({ step: 2, action: 'deposit' }),
      touchFields: true,
    },
    {
      id: 's2-deposit-filled',
      label: 'Deposit into an existing vault, filled',
      note: 'Same card as the first deposit, with a different subtitle.',
      fixture: fixture({ step: 2, action: 'deposit', amountInput: '25.5' }),
    },
    {
      id: 's2-deposit-over',
      label: 'Deposit, amount above balance',
      note: 'Amount error from the balance check.',
      fixture: fixture({ step: 2, action: 'deposit', amountInput: '9999' }),
      touchFields: true,
    },
    {
      id: 's2-withdraw-empty',
      label: 'Withdraw, empty',
      note: 'Amount and recipient fields, untouched.',
      fixture: fixture({ step: 2, action: 'withdraw' }),
    },
    {
      id: 's2-withdraw-filled',
      label: 'Withdraw, filled',
      note: 'Valid amount and testnet recipient.',
      fixture: fixture({
        step: 2,
        action: 'withdraw',
        amountInput: '5',
        recipientInput: recipient,
      }),
    },
    {
      id: 's2-withdraw-recipient-error',
      label: 'Withdraw, recipient error',
      note: 'Amount is valid, the recipient is not a testnet address.',
      fixture: fixture({
        step: 2,
        action: 'withdraw',
        amountInput: '5',
        recipientInput: mainnetOwner,
      }),
      touchFields: true,
    },
    {
      id: 's2-withdraw-amount-error',
      label: 'Withdraw, amount error and recipient error',
      note: 'Both errors at once. The amount exceeds what is vaulted.',
      fixture: fixture({
        step: 2,
        action: 'withdraw',
        amountInput: '500',
        recipientInput: 'nope',
      }),
      touchFields: true,
    },
    {
      id: 's2-rotate',
      label: 'Replace vault key',
      note: 'No inputs. Continue enables straight away.',
      fixture: fixture({ step: 2, action: 'rotate' }),
    },
    {
      id: 's2-unsent-withdraw',
      label: 'Unsent withdrawal signature',
      note: 'Amount and recipient come from the stored signature, read-only.',
      fixture: { ...unsentWithdraw, step: 2 },
    },
    {
      id: 's2-unsent-rotate',
      label: 'Unsent key replacement signature',
      note: 'The stored signature has no fields to show.',
      fixture: { ...unsentRotate, step: 2 },
    },
  ],
};

const step3: SectionDefinition = {
  id: 'step-3',
  title: 'Step 3: Review and sign',
  description:
    'The request list moves through To sign, Open in Leather and Answered while Leather works through the plan. The primary button is busy and Back is disabled during that.',
  frames: [
    {
      id: 's3-create',
      label: 'First deposit, three requests',
      note: 'Vault key, register transaction, deposit transaction. All still to sign.',
      fixture: fixture({ ...noVault, step: 3, action: 'create', amountInput: '25' }),
    },
    {
      id: 's3-create-open-1',
      label: 'First deposit, waiting for Leather on request 1',
      note: 'Request 1 is open in Leather and the primary button is busy.',
      fixture: fixture({
        ...noVault,
        step: 3,
        action: 'create',
        amountInput: '25',
        signingAnswered: 0,
      }),
    },
    {
      id: 's3-create-open-2',
      label: 'First deposit, request 1 answered, request 2 open',
      note: 'Mixed Answered, Open in Leather and To sign.',
      fixture: fixture({
        ...noVault,
        step: 3,
        action: 'create',
        amountInput: '25',
        signingAnswered: 1,
      }),
    },
    {
      id: 's3-create-open-3',
      label: 'First deposit, request 3 open',
      note: 'Two Answered, one Open in Leather.',
      fixture: fixture({
        ...noVault,
        step: 3,
        action: 'create',
        amountInput: '25',
        signingAnswered: 2,
      }),
    },
    {
      id: 's3-deposit',
      label: 'Deposit, key check then transaction',
      note: 'Two requests. The key check guards against a mismatched vault key.',
      fixture: fixture({ step: 3, action: 'deposit', amountInput: '25.5' }),
    },
    {
      id: 's3-deposit-verified',
      label: 'Deposit, key already checked',
      note: 'One request. Primary button reads Sign 1 request.',
      fixture: fixture({ step: 3, action: 'deposit', amountInput: '25.5', isKeyVerified: true }),
    },
    {
      id: 's3-deposit-open',
      label: 'Deposit, waiting for Leather',
      note: 'The key check is open in Leather.',
      fixture: fixture({ step: 3, action: 'deposit', amountInput: '25.5', signingAnswered: 0 }),
    },
    {
      id: 's3-withdraw',
      label: 'Withdraw',
      note: 'Vault signature, then the transaction. Summary lists the recipient.',
      fixture: fixture({
        step: 3,
        action: 'withdraw',
        amountInput: '5',
        recipientInput: recipient,
      }),
    },
    {
      id: 's3-withdraw-answered',
      label: 'Withdraw, vault signature answered',
      note: 'Request 1 answered, the transaction is open in Leather.',
      fixture: fixture({
        step: 3,
        action: 'withdraw',
        amountInput: '5',
        recipientInput: recipient,
        signingAnswered: 1,
      }),
    },
    {
      id: 's3-rotate',
      label: 'Replace vault key',
      note: 'No amount row in the summary.',
      fixture: fixture({ step: 3, action: 'rotate' }),
    },
    {
      id: 's3-rotate-open',
      label: 'Replace vault key, waiting for Leather',
      note: 'The vault signature is open in Leather.',
      fixture: fixture({ step: 3, action: 'rotate', signingAnswered: 0 }),
    },
    {
      id: 's3-unsent',
      label: 'Sending an unsent withdrawal signature',
      note: 'One request: the transaction that carries the stored signature.',
      fixture: { ...unsentWithdraw, step: 3 },
    },
    {
      id: 's3-error-mismatch',
      label: 'Error: vault key mismatch',
      note: 'Shown when Leather would sign with a different key than the vault stores.',
      fixture: fixture({
        step: 3,
        action: 'deposit',
        amountInput: '25.5',
        error: quantumVaultContent.keyMismatch,
      }),
    },
    {
      id: 's3-error-rejected',
      label: 'Error: request rejected in Leather',
      note: 'The wallet error message path.',
      fixture: fixture({
        step: 3,
        action: 'withdraw',
        amountInput: '5',
        recipientInput: recipient,
        error: getVaultWalletErrorMessage({ code: RpcErrorCode.USER_REJECTION }),
      }),
    },
    {
      id: 's3-error-generic',
      label: 'Error: Leather answered with a message',
      note: 'Fallback wording for any other wallet error.',
      fixture: fixture({
        step: 3,
        action: 'rotate',
        error: getVaultWalletErrorMessage({ message: 'Request timed out' }),
      }),
    },
  ],
};

function tx(
  kind: VaultTxKind,
  outcome: VaultTxOutcome,
  amount: number | null = null
): ActivityFixture {
  return {
    type: 'transaction',
    kind,
    outcome,
    amountMicroStx: amount === null ? null : stx(amount),
    recipient: kind === 'withdraw' ? recipient : null,
  };
}

const keySigned: ActivityFixture = { type: 'request', request: 'vault-key' };
const keyChecked: ActivityFixture = { type: 'request', request: 'vault-key-check' };
const vaultSigned: ActivityFixture = { type: 'request', request: 'vault-signature' };

const step4Base = { step: 4, reachedSteps: [1, 4] } satisfies Partial<QuantumVaultFixture>;

const step4: SectionDefinition = {
  id: 'step-4',
  title: 'Step 4: Manage',
  description:
    'The activity list for this visit, newest first, then the next-step buttons. Each transaction status has its own badge and line.',
  frames: [
    {
      id: 's4-first-deposit',
      label: 'First deposit, deposit pending',
      note: 'Three activities in newest-first order. The pending note disables Withdraw and Replace key.',
      fixture: fixture({
        ...noVault,
        ...step4Base,
        hasRegisterSubmitted: true,
        hasPendingTx: true,
        activities: [
          tx('deposit', { status: 'pending' }, 25),
          tx('register', { status: 'confirmed' }),
          keySigned,
        ],
      }),
    },
    {
      id: 's4-deposit-confirmed',
      label: 'Deposit confirmed',
      note: 'Key check card plus a confirmed deposit. Buttons read Deposit more.',
      fixture: fixture({
        ...step4Base,
        activities: [tx('deposit', { status: 'confirmed' }, 25.5), keyChecked],
      }),
    },
    {
      id: 's4-withdraw-confirmed',
      label: 'Withdraw confirmed, with vault signature',
      note: 'Transaction card with recipient, plus the vault-signature card.',
      fixture: fixture({
        ...step4Base,
        activities: [tx('withdraw', { status: 'confirmed' }, 5), vaultSigned],
      }),
    },
    {
      id: 's4-nothing-sent',
      label: 'Withdraw: nothing was sent',
      note: 'The vault held less than the amount.',
      fixture: fixture({
        ...step4Base,
        activities: [tx('withdraw', { status: 'nothing-sent' }, 5), vaultSigned],
      }),
    },
    {
      id: 's4-already-used',
      label: 'Withdraw: already used',
      note: 'The one-time key was used by another signature.',
      fixture: fixture({
        ...step4Base,
        activities: [tx('withdraw', { status: 'already-used' }, 5), vaultSigned],
      }),
    },
    {
      id: 's4-rotate-pending',
      label: 'Replace vault key, pending',
      note: 'Rotate transaction with its vault signature.',
      fixture: fixture({
        ...step4Base,
        hasPendingTx: true,
        activities: [tx('rotate', { status: 'pending' }), vaultSigned],
      }),
    },
    {
      id: 's4-failed',
      label: 'Failed variants',
      note: 'Dropped, not found within two minutes, post-condition abort and contract refusal.',
      fixture: fixture({
        ...step4Base,
        activities: [
          tx('deposit', { status: 'dropped' }, 25),
          tx('deposit', { status: 'not-found' }, 25),
          tx(
            'deposit',
            { status: 'failed', reason: 'a post-condition would have been broken' },
            25
          ),
          tx('rotate', { status: 'failed', reason: 'the contract answered (err u105)' }),
        ],
      }),
    },
    {
      id: 's4-all-statuses',
      label: 'Every card on one page',
      note: 'Every request card and every transaction status in one list.',
      fixture: fixture({
        ...step4Base,
        activities: [
          tx('deposit', { status: 'pending' }, 25),
          tx('deposit', { status: 'confirmed' }, 25),
          tx('withdraw', { status: 'nothing-sent' }, 5),
          tx('withdraw', { status: 'already-used' }, 5),
          tx('deposit', { status: 'dropped' }, 25),
          tx('deposit', { status: 'not-found' }, 25),
          tx('deposit', { status: 'failed', reason: 'the API reported abort_by_response' }, 25),
          tx('register', { status: 'confirmed' }),
          keySigned,
          keyChecked,
          vaultSigned,
        ],
      }),
    },
    {
      id: 's4-nothing-vaulted',
      label: 'Nothing vaulted yet',
      note: 'Primary next step reads Deposit, not Deposit more.',
      fixture: fixture({
        ...step4Base,
        vaultedBalance: { status: 'ready', data: 0n },
        activities: [tx('rotate', { status: 'confirmed' }), vaultSigned],
      }),
    },
    {
      id: 's4-pending-read-failed',
      label: 'Mempool read failed',
      note: 'Error callout under Next steps.',
      fixture: fixture({
        ...step4Base,
        pendingVaultCall: { status: 'error' },
        activities: [tx('deposit', { status: 'confirmed' }, 25), keyChecked],
      }),
    },
  ],
};

const balances: SectionDefinition = {
  id: 'balances',
  title: 'Balances card',
  description:
    'The card above the step rail, shown over step 1 of an existing vault. Each figure has its own loading and error state.',
  frames: [
    {
      id: 'b-locked',
      label: 'With STX locked',
      note: 'The caption under Available STX adds the locked amount.',
      fixture: fixture({
        stxBalance: {
          status: 'ready',
          data: { availableMicroStx: stx(250.75), lockedMicroStx: stx(1000) },
        },
      }),
    },
    {
      id: 'b-loading',
      label: 'Both loading',
      note: 'Skeletons for both figures.',
      fixture: fixture({
        stxBalance: { status: 'loading' },
        vaultedBalance: { status: 'loading' },
        readAt: null,
      }),
    },
    {
      id: 'b-error',
      label: 'Both failed',
      note: 'Unavailable for both figures.',
      fixture: fixture({ stxBalance: { status: 'error' }, vaultedBalance: { status: 'error' } }),
    },
    {
      id: 'b-vaulted-error',
      label: 'Vaulted balance failed',
      note: 'Available loads, Vaulted shows Unavailable.',
      fixture: fixture({ vaultedBalance: { status: 'error' } }),
    },
    {
      id: 'b-never-read',
      label: 'Never read',
      note: 'The footer line without a read time.',
      fixture: fixture({ readAt: null }),
    },
  ],
};

export const quantumVaultEntryStates = [
  {
    id: 'disconnected',
    label: 'Disconnected',
    note: 'Connect prompt under the Testnet note.',
    owner: undefined,
  },
  {
    id: 'mainnet',
    label: 'Mainnet account',
    note: 'Warning callout. The flow does not render.',
    owner: mainnetOwner,
  },
];

export const quantumVaultSections: SectionDefinition[] = [step1, step2, step3, step4, balances];

export const quantumVaultPreviewChoices = [
  { value: 'vault', label: 'Vault', frameId: 's1-vault' },
  { value: 'empty', label: 'No vault yet', frameId: 's1-no-vault' },
  { value: 'review', label: 'Review and sign', frameId: 's3-deposit' },
];

export function getQuantumVaultPreviewChoice(value: string | null) {
  return (
    quantumVaultPreviewChoices.find(choice => choice.value === value) ??
    quantumVaultPreviewChoices[0]
  );
}

export function getQuantumVaultPreviewFrame(value: string | null) {
  const id =
    quantumVaultPreviewChoices.find(choice => choice.value === value)?.frameId ??
    value ??
    quantumVaultPreviewChoices[0].frameId;
  return quantumVaultSections.flatMap(section => section.frames).find(frame => frame.id === id);
}
