import { getVaultWalletErrorMessage } from './quantum-vault-wallet-error';

describe(getVaultWalletErrorMessage.name, () => {
  test('a rejection says nothing was sent', () => {
    expect(getVaultWalletErrorMessage({ error: { code: 4001, message: 'User rejected' } })).toBe(
      'You rejected the request in Leather. Nothing was sent.'
    );
  });

  test('permission denied points to Leather sites', () => {
    expect(getVaultWalletErrorMessage({ code: 7, message: 'Denied' })).toBe(
      "Leather takes vault requests only from Leather's own sites. Open this page on app.leather.io."
    );
  });

  test('method not found names the missing request', () => {
    expect(getVaultWalletErrorMessage({ error: { code: -32601, message: 'Not found' } })).toContain(
      'does not have the stx_signPqVaultAction request'
    );
  });

  test('anything else repeats what Leather answered', () => {
    expect(getVaultWalletErrorMessage(new Error('Wrong network'))).toBe(
      'Leather answered: Wrong network.'
    );
    expect(getVaultWalletErrorMessage({ error: { code: -32603, message: 'Busy.' } })).toBe(
      'Leather answered: Busy.'
    );
  });
});
