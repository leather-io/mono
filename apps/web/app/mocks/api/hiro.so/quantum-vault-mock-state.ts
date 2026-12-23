import { ClarityType, hexToCV } from '@stacks/transactions';
import { z } from 'zod';
import {
  getQuantumVaultMockFlag,
  mockQuantumVaultKey,
  mockQuantumVaultTestnetAddress,
  quantumVaultMockFlags,
} from '~/mocks/extension/quantum-vault/quantum-vault-mock-answers';

const quantumVaultMockScenarios = [
  'no-vault',
  'vault',
  'leaf-31',
  'pending',
  'read-fails',
] as const;
type QuantumVaultMockScenario = (typeof quantumVaultMockScenarios)[number];

const mockAvailableMicroStx = '1000000000';
const mockVaultedMicroStx = '250000000';
const mockVaultLeaf = 3;
const lastMockVaultLeaf = 31;
const mockPendingTxId = `0x${'22'.repeat(32)}`;

const mockTransactionSchema = z.object({
  functionName: z.string(),
  status: z.string(),
});

const quantumVaultMockStateSchema = z.object({
  scenario: z.enum(quantumVaultMockScenarios),
  vault: z.object({ key: z.string(), leaf: z.number() }).nullable(),
  availableMicroStx: z.string(),
  vaultedMicroStx: z.string(),
  transactions: z.record(z.string(), mockTransactionSchema),
});

type QuantumVaultMockState = z.infer<typeof quantumVaultMockStateSchema>;

function getScenario(): QuantumVaultMockScenario {
  const flag = getQuantumVaultMockFlag(quantumVaultMockFlags.scenario);
  const parsed = z.enum(quantumVaultMockScenarios).safeParse(flag);
  return parsed.success ? parsed.data : 'no-vault';
}

function createInitialState(scenario: QuantumVaultMockScenario): QuantumVaultMockState {
  const hasVault = scenario !== 'no-vault';
  return {
    scenario,
    vault: hasVault
      ? {
          key: mockQuantumVaultKey,
          leaf: scenario === 'leaf-31' ? lastMockVaultLeaf : mockVaultLeaf,
        }
      : null,
    availableMicroStx: mockAvailableMicroStx,
    vaultedMicroStx: hasVault ? mockVaultedMicroStx : '0',
    transactions:
      scenario === 'pending'
        ? { [mockPendingTxId]: { functionName: 'deposit-stx', status: 'pending' } }
        : {},
  };
}

function parseStoredState(raw: string): QuantumVaultMockState | null {
  try {
    const parsed = quantumVaultMockStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function readQuantumVaultMockState(): QuantumVaultMockState {
  const scenario = getScenario();
  const raw = getQuantumVaultMockFlag(quantumVaultMockFlags.state);
  const stored = raw ? parseStoredState(raw) : null;
  if (stored && stored.scenario === scenario) return stored;
  return createInitialState(scenario);
}

function writeQuantumVaultMockState(state: QuantumVaultMockState) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(quantumVaultMockFlags.state, JSON.stringify(state));
}

export function isQuantumVaultMockReadFailing() {
  return getScenario() === 'read-fails';
}

export function getQuantumVaultMockOwner() {
  return mockQuantumVaultTestnetAddress;
}

function readUintArg(hex: string | undefined): bigint {
  if (!hex) return 0n;
  const value = hexToCV(hex);
  return value.type === ClarityType.UInt ? BigInt(value.value) : 0n;
}

function readPrincipalArg(hex: string | undefined): string | null {
  if (!hex) return null;
  const value = hexToCV(hex);
  if (
    value.type === ClarityType.PrincipalStandard ||
    value.type === ClarityType.PrincipalContract
  ) {
    return value.value;
  }
  return null;
}

function readOptionalBufferArg(hex: string | undefined): string | null {
  if (!hex) return null;
  const value = hexToCV(hex);
  if (value.type === ClarityType.Buffer) return value.value;
  if (value.type === ClarityType.OptionalSome && value.value.type === ClarityType.Buffer) {
    return value.value.value;
  }
  return null;
}

function applyConfirmedCall(
  state: QuantumVaultMockState,
  functionName: string,
  args: string[]
): QuantumVaultMockState {
  const available = BigInt(state.availableMicroStx);
  const vaulted = BigInt(state.vaultedMicroStx);
  switch (functionName) {
    case 'register':
      return { ...state, vault: { key: readOptionalBufferArg(args[0]) ?? '', leaf: 0 } };
    case 'deposit-stx': {
      const amount = readUintArg(args[0]);
      return {
        ...state,
        availableMicroStx: (available - amount).toString(),
        vaultedMicroStx: (vaulted + amount).toString(),
      };
    }
    case 'withdraw-stx': {
      const amount = readUintArg(args[0]);
      const recipient = readPrincipalArg(args[1]);
      const nextKey = readOptionalBufferArg(args[2]);
      const vault = state.vault;
      if (!vault) return state;
      return {
        ...state,
        vault: nextKey ? { key: nextKey, leaf: 0 } : { ...vault, leaf: vault.leaf + 1 },
        availableMicroStx:
          recipient === getQuantumVaultMockOwner()
            ? (available + amount).toString()
            : state.availableMicroStx,
        vaultedMicroStx: (vaulted - amount).toString(),
      };
    }
    case 'rotate-key':
      return { ...state, vault: { key: readOptionalBufferArg(args[0]) ?? '', leaf: 0 } };
    default:
      return state;
  }
}

interface MockVaultCall {
  txId: string;
  functionName: string;
  functionArgs: string[];
}

export function recordQuantumVaultMockCall({ txId, functionName, functionArgs }: MockVaultCall) {
  const status = getQuantumVaultMockFlag(quantumVaultMockFlags.txStatus) ?? 'success';
  const state = readQuantumVaultMockState();
  const withTransaction = {
    ...state,
    transactions: { ...state.transactions, [txId]: { functionName, status } },
  };
  writeQuantumVaultMockState(
    status === 'success'
      ? applyConfirmedCall(withTransaction, functionName, functionArgs)
      : withTransaction
  );
}
