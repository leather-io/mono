import {
  stxSignPqVaultAction,
  stxSignPqVaultActionRegisterResultSchema,
  stxSignPqVaultActionRotateKeyResultSchema,
  stxSignPqVaultActionWithdrawStxResultSchema,
} from '@leather.io/rpc';

import { createMockStxSignPqVaultActionResult } from './quantum-vault-mock-answers';

const recipient = 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5';

describe(createMockStxSignPqVaultActionResult.name, () => {
  test('answers register with a key the rpc schema accepts', () => {
    const result = createMockStxSignPqVaultActionResult({ action: 'register' }, false);
    expect(stxSignPqVaultActionRegisterResultSchema.parse(result)).toEqual(result);
    expect(stxSignPqVaultAction.result.parse(result)).toEqual(result);
  });

  test('answers withdraw-stx with a signature, and a next key when asked', () => {
    const params = { action: 'withdraw-stx', amount: 1_000_000, recipient } as const;
    const withoutNextKey = createMockStxSignPqVaultActionResult(params, false);
    const withNextKey = createMockStxSignPqVaultActionResult(params, true);
    expect(stxSignPqVaultActionWithdrawStxResultSchema.parse(withoutNextKey)).toEqual(
      withoutNextKey
    );
    expect(stxSignPqVaultActionWithdrawStxResultSchema.parse(withNextKey)).toEqual(withNextKey);
    expect(stxSignPqVaultAction.result.parse(withNextKey)).toEqual(withNextKey);
  });

  test('answers rotate-key with a signature and a next key', () => {
    const result = createMockStxSignPqVaultActionResult({ action: 'rotate-key' }, false);
    expect(stxSignPqVaultActionRotateKeyResultSchema.parse(result)).toEqual(result);
    expect(stxSignPqVaultAction.result.parse(result)).toEqual(result);
  });
});
