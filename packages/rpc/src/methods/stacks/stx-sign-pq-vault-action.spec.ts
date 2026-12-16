import {
  stxSignPqVaultAction,
  stxSignPqVaultActionRegisterResultSchema,
  stxSignPqVaultActionRotateKeyResultSchema,
  stxSignPqVaultActionWithdrawStxResultSchema,
} from './stx-sign-pq-vault-action';

const recipient = 'ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG';
const key = '0000000a00000007' + 'ab'.repeat(40);
const signature = 'cd'.repeat(1380);

describe('`stx_signPqVaultAction` schema', () => {
  test('that it accepts register', () => {
    const result = stxSignPqVaultAction.params.safeParse({ action: 'register' });
    expect(result.success).toBe(true);
  });

  test('that it accepts rotate-key with a network', () => {
    const result = stxSignPqVaultAction.params.safeParse({
      action: 'rotate-key',
      network: 'testnet',
    });
    expect(result.success).toBe(true);
  });

  test('that it accepts withdraw-stx with amount and recipient', () => {
    const result = stxSignPqVaultAction.params.safeParse({
      action: 'withdraw-stx',
      amount: '2500000',
      recipient,
    });
    expect(result).toEqual({
      success: true,
      data: { action: 'withdraw-stx', amount: 2500000, recipient },
    });
  });

  test('that it rejects withdraw-stx without amount', () => {
    const result = stxSignPqVaultAction.params.safeParse({ action: 'withdraw-stx', recipient });
    expect(result.success).toBe(false);
  });

  test('that it rejects withdraw-stx without recipient', () => {
    const result = stxSignPqVaultAction.params.safeParse({
      action: 'withdraw-stx',
      amount: 2500000,
    });
    expect(result.success).toBe(false);
  });

  test.each([0, -1, 1.5])('that it rejects withdraw-stx with amount %s', amount => {
    const result = stxSignPqVaultAction.params.safeParse({
      action: 'withdraw-stx',
      amount,
      recipient,
    });
    expect(result.success).toBe(false);
  });

  test('that it rejects an invalid recipient', () => {
    const result = stxSignPqVaultAction.params.safeParse({
      action: 'withdraw-stx',
      amount: 2500000,
      recipient: 'not-an-address',
    });
    expect(result.success).toBe(false);
  });

  test('that it rejects an unknown action', () => {
    const result = stxSignPqVaultAction.params.safeParse({ action: 'withdraw-token' });
    expect(result.success).toBe(false);
  });
});

describe('`stx_signPqVaultAction` result', () => {
  test('that register returns a key', () => {
    expect(stxSignPqVaultActionRegisterResultSchema.safeParse({ key }).success).toBe(true);
  });

  test('that withdraw-stx returns a signature and an optional next key', () => {
    expect(stxSignPqVaultActionWithdrawStxResultSchema.safeParse({ signature }).success).toBe(true);
    expect(
      stxSignPqVaultActionWithdrawStxResultSchema.safeParse({ signature, nextKey: key }).success
    ).toBe(true);
  });

  test('that rotate-key requires a next key', () => {
    expect(stxSignPqVaultActionRotateKeyResultSchema.safeParse({ signature }).success).toBe(false);
    expect(
      stxSignPqVaultActionRotateKeyResultSchema.safeParse({ signature, nextKey: key }).success
    ).toBe(true);
  });

  test.each([
    { key: key.slice(2) },
    { key: key.toUpperCase() },
    { signature: signature.slice(2) },
    { signature, nextKey: key.slice(2) },
    {},
  ])('that it rejects %o', result => {
    expect(stxSignPqVaultAction.result.safeParse(result).success).toBe(false);
  });
});
