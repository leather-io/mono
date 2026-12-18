import { z } from 'zod';

const storedVaultSignatureSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('withdraw-stx'),
    amount: z.string().regex(/^\d+$/),
    recipient: z.string(),
    signature: z.string(),
    nextKey: z.string().optional(),
    txId: z.string().optional(),
  }),
  z.object({
    action: z.literal('rotate-key'),
    signature: z.string(),
    nextKey: z.string(),
    txId: z.string().optional(),
  }),
]);

export type StoredVaultSignature = z.infer<typeof storedVaultSignatureSchema>;

interface VaultSignatureStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function getVaultSignatureStorageKey(contractId: string, owner: string) {
  return `leather.quantumvault.signature.${contractId}.${owner}`;
}

function parseStoredVaultSignature(raw: string): StoredVaultSignature | null {
  try {
    const parsed = storedVaultSignatureSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function readStoredVaultSignature(
  storage: VaultSignatureStorage,
  key: string
): StoredVaultSignature | null {
  const raw = storage.getItem(key);
  if (raw === null) return null;
  const stored = parseStoredVaultSignature(raw);
  if (!stored) storage.removeItem(key);
  return stored;
}

export function writeStoredVaultSignature(
  storage: VaultSignatureStorage,
  key: string,
  value: StoredVaultSignature
) {
  storage.setItem(key, JSON.stringify(value));
}

export function removeStoredVaultSignature(storage: VaultSignatureStorage, key: string) {
  storage.removeItem(key);
}

export type StoredSignatureTxState = 'pending' | 'final' | 'resend';

type StoredSignatureState = 'unsent' | 'pending';

export function getStoredSignatureState(
  stored: StoredVaultSignature,
  txState: StoredSignatureTxState | null
): StoredSignatureState | null {
  if (!stored.txId) return 'unsent';
  if (txState === 'final') return null;
  if (txState === 'resend') return 'unsent';
  return 'pending';
}
