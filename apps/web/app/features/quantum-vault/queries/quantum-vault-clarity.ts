import { Cl, ClarityType, type ClarityValue, cvToHex, hexToCV } from '@stacks/transactions';

export interface VaultState {
  key: string;
  keyIndex: bigint;
  leaf: number;
}

function readUint(value: ClarityValue | undefined): bigint | null {
  if (!value || value.type !== ClarityType.UInt) return null;
  return BigInt(value.value);
}

function readBufferHex(value: ClarityValue | undefined): string | null {
  if (!value || value.type !== ClarityType.Buffer) return null;
  return value.value;
}

export function parseGetVaultResult(hex: string): VaultState | null {
  const value = hexToCV(hex);
  if (value.type === ClarityType.OptionalNone) return null;
  if (value.type !== ClarityType.OptionalSome || value.value.type !== ClarityType.Tuple) {
    throw new Error('Unexpected get-vault result');
  }
  const tuple = value.value.value;
  const key = readBufferHex(tuple.key);
  const keyIndex = readUint(tuple['key-index']);
  const leaf = readUint(tuple.leaf);
  if (key === null || keyIndex === null || leaf === null) {
    throw new Error('Unexpected get-vault tuple');
  }
  return { key, keyIndex, leaf: Number(leaf) };
}

export function parseGetBalanceResult(hex: string): bigint {
  const value = hexToCV(hex);
  if (value.type !== ClarityType.ResponseOk) throw new Error('Unexpected get-balance result');
  const amount = readUint(value.value);
  if (amount === null) throw new Error('Unexpected get-balance amount');
  return amount;
}

export function principalArgHex(principal: string) {
  return cvToHex(Cl.principal(principal));
}
