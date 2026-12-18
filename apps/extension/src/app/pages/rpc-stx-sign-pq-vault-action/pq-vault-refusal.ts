const nothingSigned = 'Nothing was signed.';

export const pqVaultRefusalMessages = {
  wrongNetwork: `Vault actions work on Primary Testnet only. Switch Leather to Primary Testnet and try again. ${nothingSigned}`,
  vaultUnreadable: `Could not read the vault from the chain. ${nothingSigned}`,
  callsUnreadable: `Could not read the vault transactions of this account. ${nothingSigned}`,
  callPending: `A vault transaction from this account is still pending. Wait until it confirms and try again. ${nothingSigned}`,
  noVault: `This account has no vault. ${nothingSigned}`,
  keyMismatch: `This vault was opened with a different key. ${nothingSigned}`,
  noLeafLeft: `This vault key has no signatures left. ${nothingSigned}`,
  rotateFirst: `The vault key must be replaced before the next withdrawal. ${nothingSigned}`,
  recipientNotTestnet: `The recipient is not a testnet address. ${nothingSigned}`,
  wrongLedger: `The connected Ledger does not hold this account. ${nothingSigned}`,
  signatureInvalid: `The vault signature could not be checked. ${nothingSigned}`,
  failed: `Could not sign the vault action. ${nothingSigned}`,
} as const;

type PqVaultRefusalMessage = (typeof pqVaultRefusalMessages)[keyof typeof pqVaultRefusalMessages];

export class PqVaultActionRefusal extends Error {
  constructor(message: PqVaultRefusalMessage) {
    super(message);
    this.name = 'PqVaultActionRefusal';
  }
}

export class PqVaultUserRejection extends Error {
  constructor() {
    super('User rejected the vault action');
    this.name = 'PqVaultUserRejection';
  }
}
