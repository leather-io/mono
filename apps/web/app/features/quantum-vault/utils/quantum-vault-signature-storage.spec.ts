import {
  type StoredVaultSignature,
  getStoredSignatureState,
  getVaultSignatureStorageKey,
  readStoredVaultSignature,
  removeStoredVaultSignature,
  writeStoredVaultSignature,
} from './quantum-vault-signature-storage';

function createMemoryStorage() {
  const entries = new Map<string, string>();
  return {
    getItem(key: string) {
      return entries.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      entries.set(key, value);
    },
    removeItem(key: string) {
      entries.delete(key);
    },
  };
}

const storageKey = getVaultSignatureStorageKey(
  'ST22AD155SXP2B6GKCVAXKXW0RC6MVE6YWFRSQV80.pqstx',
  'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5'
);

const withdrawal: StoredVaultSignature = {
  action: 'withdraw-stx',
  amount: '2500000',
  recipient: 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5',
  signature: 'cd'.repeat(1380),
  nextKey: 'ab'.repeat(48),
};

describe(getVaultSignatureStorageKey.name, () => {
  test('keys the signature by contract and owner', () => {
    expect(storageKey).toBe(
      'leather.quantumvault.signature.ST22AD155SXP2B6GKCVAXKXW0RC6MVE6YWFRSQV80.pqstx.ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5'
    );
  });
});

describe(readStoredVaultSignature.name, () => {
  test('round-trips a signature with its transaction id', () => {
    const storage = createMemoryStorage();
    writeStoredVaultSignature(storage, storageKey, withdrawal);
    expect(readStoredVaultSignature(storage, storageKey)).toEqual(withdrawal);

    writeStoredVaultSignature(storage, storageKey, { ...withdrawal, txId: '0xabc' });
    expect(readStoredVaultSignature(storage, storageKey)).toEqual({ ...withdrawal, txId: '0xabc' });

    removeStoredVaultSignature(storage, storageKey);
    expect(readStoredVaultSignature(storage, storageKey)).toBeNull();
  });

  test('removes a stored value that fails to parse', () => {
    const storage = createMemoryStorage();
    storage.setItem(storageKey, '{not json');
    expect(readStoredVaultSignature(storage, storageKey)).toBeNull();
    expect(storage.getItem(storageKey)).toBeNull();

    storage.setItem(storageKey, JSON.stringify({ action: 'rotate-key', signature: 'cd' }));
    expect(readStoredVaultSignature(storage, storageKey)).toBeNull();
    expect(storage.getItem(storageKey)).toBeNull();
  });
});

describe(getStoredSignatureState.name, () => {
  test('a signature without a transaction id is unsent', () => {
    expect(getStoredSignatureState(withdrawal, null)).toBe('unsent');
  });

  test('a signature with a transaction id stays while it is pending', () => {
    const sent = { ...withdrawal, txId: '0xabc' };
    expect(getStoredSignatureState(sent, null)).toBe('pending');
    expect(getStoredSignatureState(sent, 'pending')).toBe('pending');
  });

  test('a confirmed or failed transaction releases the signature', () => {
    expect(getStoredSignatureState({ ...withdrawal, txId: '0xabc' }, 'final')).toBeNull();
  });

  test('a dropped or missing transaction offers the same signature again', () => {
    expect(getStoredSignatureState({ ...withdrawal, txId: '0xabc' }, 'resend')).toBe('unsent');
  });
});
