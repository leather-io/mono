import { useCallback, useEffect, useState } from 'react';

import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';

import {
  type StoredVaultSignature,
  getVaultSignatureStorageKey,
  readStoredVaultSignature,
  removeStoredVaultSignature,
  writeStoredVaultSignature,
} from '../utils/quantum-vault-signature-storage';

export function useStoredVaultSignature(owner: string) {
  const storageKey = getVaultSignatureStorageKey(quantumVaultNetworkConfig.contractId, owner);
  const [stored, setStored] = useState<StoredVaultSignature | null>(null);

  useEffect(() => {
    setStored(readStoredVaultSignature(localStorage, storageKey));
  }, [storageKey]);

  const save = useCallback(
    (value: StoredVaultSignature) => {
      writeStoredVaultSignature(localStorage, storageKey, value);
      setStored(value);
    },
    [storageKey]
  );

  const remove = useCallback(() => {
    removeStoredVaultSignature(localStorage, storageKey);
    setStored(null);
  }, [storageKey]);

  return { stored, save, remove };
}
