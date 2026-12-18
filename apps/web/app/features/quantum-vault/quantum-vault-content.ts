import { type VaultAction, type VaultRequestKind } from './utils/quantum-vault-plan';

export const quantumVaultContent = {
  title: 'Post-quantum vault',
  testnetBadge: 'Primary Testnet',
  testnetNotice: 'Primary Testnet only. Testnet STX has no value.',
  connectPrompt: 'Connect Leather to see your vault.',
  mainnetMessage:
    'The post-quantum vault is on Primary Testnet only. Switch Leather to Primary Testnet and connect again.',
  unavailable: 'Unavailable',
  pendingNote:
    'A vault transaction from this account is still pending. Creating a vault, withdrawing and replacing the vault key are off until it confirms.',
  pendingReadFailedNote:
    'Pending vault transactions from this account could not be read. Creating a vault, withdrawing and replacing the vault key stay off until they can. Use Refresh to read again.',
  leafNote:
    'This vault key has one vault signature left, and Leather keeps it for replacing the vault key. Replace the vault key to withdraw again.',
  unsentSignatureNote:
    'Leather already made a vault signature that was not sent. Send it before you start another withdrawal or key replacement.',
  keyMismatch:
    'Leather would sign with a different vault key than the one your vault stores, so a deposit could not be withdrawn from this account. Nothing was sent.',
  stepSubtitles: {
    vault:
      'A vault holds STX that can leave only with two signatures: the one your account makes today, and a post-quantum vault signature. Leather makes both. Nothing moves on this step.',
    amount: {
      create:
        'Choose your first deposit. The next step creates your vault and moves this STX into it. Vaulted STX stays yours.',
      deposit: 'Choose how much available STX to move into your vault. Vaulted STX stays yours.',
      withdraw:
        'Choose how much vaulted STX to take out and where it goes. Each withdrawal uses one vault signature of your vault key.',
      rotate:
        'Replacing the vault key moves no STX. Leather signs the switch with your current vault key and stores the next vault key on chain. Vault signatures left start again at 32.',
    } satisfies Record<VaultAction, string>,
    manage:
      'What you submitted in this visit, newest first. A transaction is pending until the chain confirms it, and the balances above are read again when it does.',
  },
  about: [
    'A Stacks account is protected by one elliptic-curve key. A large enough quantum computer could work that private key out from the public key, and the public key is on chain once the account has sent a transaction. The vault adds a second check that rests on hash functions only: an LMS signature. A withdrawal needs both signatures, so a vault is never weaker than the plain account.',
    'A deposit gives your account one pqSTX for every STX the vault takes. pqSTX is the vault contract counting what is yours. A withdrawal burns the pqSTX and sends the STX.',
    'Leather derives the vault key from your Secret Key and reads from the chain which of its one-time signatures are used. This page never sees a private key or a Secret Key. It receives the public vault key or the finished vault signature, and it builds the transaction and its conditions. A vault signature is bound to one amount, one recipient and one vault.',
    'Status is read from the Hiro API every few seconds until the transaction is confirmed or failed. Reloading the page clears this list and changes nothing on chain.',
  ],
  aboutLinks: [
    {
      label: 'Draft SIP: Post-quantum Stacks, phase 1',
      href: 'https://github.com/stacksgov/sips/pull/287',
    },
    { label: 'RFC 8554: LMS signatures', href: 'https://www.rfc-editor.org/rfc/rfc8554' },
    {
      label: 'NIST SP 800-208: Recommendation for Stateful Hash-Based Signature Schemes',
      href: 'https://csrc.nist.gov/pubs/sp/800/208/final',
    },
  ],
  requests: {
    'vault-key': {
      title: 'Vault key',
      line: 'Leather derives your vault key and returns it to this page. The vault key is public.',
    },
    'vault-key-check': {
      title: 'Vault key check',
      line: 'Leather returns its vault key for this account. The page deposits only if it equals the key your vault stores, so the deposit can be withdrawn again.',
    },
    'vault-signature-withdraw': {
      title: 'Vault signature',
      line: 'Leather shows the amount and the recipient, and signs the withdrawal with the vault key. The vault signature works once.',
    },
    'vault-signature-rotate': {
      title: 'Vault signature',
      line: 'Leather signs the replacement of your vault key with the current vault key. The vault signature works once.',
    },
    'register-tx': {
      title: 'Register transaction',
      line: 'Leather shows the register call, which stores your vault key on chain, and signs it with your account key.',
    },
    'deposit-tx': {
      title: 'Deposit transaction',
      line: 'Leather shows the deposit call with its conditions and signs it with your account key.',
    },
    'withdraw-tx': {
      title: 'Withdraw transaction',
      line: 'Leather shows the withdraw call with its conditions and signs it with your account key.',
    },
    'rotate-tx': {
      title: 'Replace key transaction',
      line: 'Leather shows the rotate-key call, which stores your next vault key on chain, and signs it with your account key.',
    },
  } satisfies Record<VaultRequestKind, { title: string; line: string }>,
};
