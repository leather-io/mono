import { getVaultActionAvailability, getVaultRequestPlan } from './quantum-vault-plan';

const basePlanArgs = {
  isKeyVerified: false,
  hasRegisterSubmitted: false,
  unsentSignatureAction: null,
} as const;

describe(getVaultRequestPlan.name, () => {
  test('creating a vault asks for the key, then registers it, then deposits', () => {
    expect(getVaultRequestPlan({ ...basePlanArgs, action: 'create' })).toEqual([
      'vault-key',
      'register-tx',
      'deposit-tx',
    ]);
  });

  test('a retry after the register transaction was submitted only deposits', () => {
    expect(
      getVaultRequestPlan({ ...basePlanArgs, action: 'create', hasRegisterSubmitted: true })
    ).toEqual(['deposit-tx']);
  });

  test('a deposit into an existing vault checks the key once per visit', () => {
    expect(getVaultRequestPlan({ ...basePlanArgs, action: 'deposit' })).toEqual([
      'vault-key-check',
      'deposit-tx',
    ]);
    expect(
      getVaultRequestPlan({ ...basePlanArgs, action: 'deposit', isKeyVerified: true })
    ).toEqual(['deposit-tx']);
  });

  test('a withdrawal and a key replacement sign before the transaction', () => {
    expect(getVaultRequestPlan({ ...basePlanArgs, action: 'withdraw' })).toEqual([
      'vault-signature-withdraw',
      'withdraw-tx',
    ]);
    expect(getVaultRequestPlan({ ...basePlanArgs, action: 'rotate' })).toEqual([
      'vault-signature-rotate',
      'rotate-tx',
    ]);
  });

  test('an unsent vault signature only offers its transaction', () => {
    expect(
      getVaultRequestPlan({
        ...basePlanArgs,
        action: 'deposit',
        unsentSignatureAction: 'withdraw-stx',
      })
    ).toEqual(['withdraw-tx']);
    expect(
      getVaultRequestPlan({
        ...basePlanArgs,
        action: 'withdraw',
        unsentSignatureAction: 'rotate-key',
      })
    ).toEqual(['rotate-tx']);
  });
});

describe(getVaultActionAvailability.name, () => {
  const baseArgs = {
    hasVault: true,
    hasRegisterSubmitted: false,
    isVaultCallPending: false,
    isPendingVaultCallUnknown: false,
    leaf: 3,
  };

  test('offers every action on a vault with signatures left', () => {
    expect(getVaultActionAvailability(baseArgs)).toEqual({
      deposit: true,
      withdraw: true,
      rotate: true,
    });
  });

  test('turns off withdraw at leaf 31 and keeps the key replacement', () => {
    expect(getVaultActionAvailability({ ...baseArgs, leaf: 31 })).toEqual({
      deposit: true,
      withdraw: false,
      rotate: true,
    });
  });

  test('keeps a deposit enabled while a vault call is pending', () => {
    expect(getVaultActionAvailability({ ...baseArgs, isVaultCallPending: true })).toEqual({
      deposit: true,
      withdraw: false,
      rotate: false,
    });
  });

  test('turns off creating a vault while a vault call is pending', () => {
    expect(
      getVaultActionAvailability({ ...baseArgs, hasVault: false, isVaultCallPending: true })
    ).toEqual({ deposit: false, withdraw: false, rotate: false });
  });

  test('keeps the retry deposit enabled after this visit submitted the register call', () => {
    expect(
      getVaultActionAvailability({
        ...baseArgs,
        hasVault: false,
        hasRegisterSubmitted: true,
        isVaultCallPending: true,
      }).deposit
    ).toBe(true);
  });

  test('turns off withdraw and the key replacement while pending vault calls cannot be read', () => {
    expect(getVaultActionAvailability({ ...baseArgs, isPendingVaultCallUnknown: true })).toEqual({
      deposit: true,
      withdraw: false,
      rotate: false,
    });
  });

  test('turns off creating a vault while pending vault calls cannot be read', () => {
    expect(
      getVaultActionAvailability({ ...baseArgs, hasVault: false, isPendingVaultCallUnknown: true })
    ).toEqual({ deposit: false, withdraw: false, rotate: false });
  });

  test('offers nothing while the vault cannot be read', () => {
    expect(getVaultActionAvailability({ ...baseArgs, hasVault: null })).toEqual({
      deposit: false,
      withdraw: false,
      rotate: false,
    });
  });
});
