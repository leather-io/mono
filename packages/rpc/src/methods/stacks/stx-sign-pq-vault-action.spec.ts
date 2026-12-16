import { stxSignPqVaultAction } from './stx-sign-pq-vault-action';

const recipient = 'ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG';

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
