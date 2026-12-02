import { bitflowQuote, stxRecipient } from '../scenarios/fixtures';
import type { JourneyDefinition, JourneyFeeChoice, JourneyStep } from './journey-types';

const appTransactionFee = {
  amount: '0.003',
  symbol: 'STX',
  speed: 'standard',
} satisfies NonNullable<JourneyStep['fee']>;
const bitcoinTransactionFee = {
  amount: '0.000012',
  symbol: 'BTC',
  speed: 'standard',
} satisfies NonNullable<JourneyStep['fee']>;
const bitcoinFeeChoices: JourneyFeeChoice[] = [
  { speed: 'slow', amount: '0.000008' },
  { speed: 'standard', amount: bitcoinTransactionFee.amount },
  { speed: 'fast', amount: '0.000018' },
];
const stacksFeeChoices: JourneyFeeChoice[] = [
  { speed: 'slow', amount: '0.002' },
  { speed: 'standard', amount: appTransactionFee.amount },
  { speed: 'fast', amount: '0.006' },
];
const bitcoinMessageSteps: JourneyStep[] = [
  {
    id: 'connect',
    kind: 'connect',
    title: 'Connect your Bitcoin account',
    primaryLabel: 'Connect',
    method: 'getAddresses',
    chain: 'bitcoin',
    movements: [],
    note: 'Share the selected account’s public addresses. Connecting does not sign a message or move funds.',
  },
  {
    id: 'sign-message',
    kind: 'message',
    title: 'Prove you own this Bitcoin address',
    primaryLabel: 'Sign message',
    method: 'signMessage · BIP-322',
    chain: 'bitcoin',
    movements: [],
    message:
      'Sign in to the demo marketplace.\nPurpose: prove control of the connected Bitcoin address.\nNonce: demo-bitcoin-session\nThis example does not authorize a transaction.',
    note: 'No transaction or network fee.',
    protection: 'This signature can authorize an app action without moving funds.',
  },
];

const stacksMessageSteps: JourneyStep[] = [
  {
    id: 'connect',
    kind: 'connect',
    title: 'Connect your Stacks account',
    primaryLabel: 'Connect',
    method: 'getAddresses',
    chain: 'stacks',
    movements: [],
    note: 'Share the selected public account. Connecting does not grant permission to spend.',
  },
  {
    id: 'sign-message',
    kind: 'message',
    title: 'Sign in with your Stacks account',
    primaryLabel: 'Sign message',
    method: 'stx_signMessage',
    chain: 'stacks',
    movements: [],
    message:
      'Sign in to the demo marketplace.\nPurpose: prove control of the connected Stacks account.\nNonce: demo-stacks-session\nThis example does not authorize a transaction.',
    note: 'No transaction or network fee.',
    protection: 'This signature can authorize an app action without moving funds.',
  },
];

function copyJourneySteps(steps: JourneyStep[]): JourneyStep[] {
  return steps.map(step => ({
    ...step,
    movements: step.movements.map(movement => ({ ...movement })),
    fee: step.fee ? { ...step.fee } : undefined,
  }));
}

const stacksStructuredMessageSteps: JourneyStep[] = [
  {
    id: 'connect',
    kind: 'connect',
    title: 'Connect your Stacks account',
    primaryLabel: 'Connect',
    method: 'getAddresses',
    chain: 'stacks',
    movements: [],
    note: 'Share the selected public account with the demo marketplace. No message is signed at this step.',
  },
  {
    id: 'sign-structured-message',
    kind: 'message',
    title: 'Sign structured Stacks data',
    primaryLabel: 'Sign structured data',
    method: 'stx_signStructuredMessage · SIP-018',
    chain: 'stacks',
    movements: [],
    message:
      'Domain: Demo marketplace\nVersion: 1\nNetwork: Stacks mainnet\nAction: Join the demo community\nAccount: the connected Stacks account\nNonce: demo-structured-session',
    note: 'No transaction or network fee.',
    protection: 'This signature authorizes the named app action, even if no funds move.',
  },
];

function internalBitcoinSendSteps(): JourneyStep[] {
  return [
    {
      id: 'send',
      kind: 'transaction',
      title: 'Send 0.001 BTC',
      primaryLabel: 'Send',
      method: 'Leather · Bitcoin transfer',
      recipient: '1BoatSLRHtKNngkdXEeobR76b53LETtpyT',
      chain: 'bitcoin',
      movements: [{ symbol: 'BTC', amount: '0.001', direction: 'out', fiat: '$109.78' }],
      fee: { ...bitcoinTransactionFee },
      feeChoices: bitcoinFeeChoices,
    },
  ];
}

function internalStacksSendSteps(symbol: 'STX' | 'sBTC'): JourneyStep[] {
  const isStx = symbol === 'STX';
  const amount = isStx ? '25' : '0.001';
  const fiat = isStx ? '$20.31' : '$109.78';
  return [
    {
      id: 'send',
      kind: 'transaction',
      title: `Send ${amount} ${symbol}`,
      primaryLabel: 'Send',
      method: isStx ? 'Leather · STX transfer' : 'Leather · SIP-010 transfer',
      recipient: 'SPXH3HNBPM5YP15VH16ZXZ9AX6CK289K3MCXRKCB',
      chain: 'stacks',
      movements: [{ symbol, amount, direction: 'out', fiat }],
      fee: { ...appTransactionFee },
      feeChoices: stacksFeeChoices,
      functionName: isStx ? undefined : 'transfer',
      contractName: isStx ? undefined : 'sbtc-token-demo',
      note: isStx ? undefined : 'sBTC is on Stacks, not native Bitcoin.',
    },
  ];
}

function psbtSteps(shouldBroadcast: boolean): JourneyStep[] {
  const step: JourneyStep = {
    id: 'sign-psbt',
    kind: shouldBroadcast ? 'transaction' : 'sign',
    title: shouldBroadcast
      ? 'Sign and broadcast the marketplace transaction'
      : 'Sign the marketplace transaction',
    primaryLabel: shouldBroadcast ? 'Sign and broadcast' : 'Sign transaction',
    method: shouldBroadcast ? 'signPsbt · broadcast requested' : 'signPsbt · sign only',
    chain: 'bitcoin',
    movements: [{ symbol: 'BTC', amount: '0.002', direction: 'out', fiat: '$219.56' }],
    fee: { amount: '0.000018', symbol: 'BTC' },
    note: shouldBroadcast
      ? 'Your signature completes this PSBT. Leather will finalize and broadcast it.'
      : 'Returns the signed PSBT to the app without broadcasting.',
    protection:
      'The signature authorizes this transaction, including a later broadcast by the app.',
  };
  return [connectStep('bitcoin'), step];
}

function stacksVaultSteps(): JourneyStep[] {
  return [
    {
      id: 'propose',
      kind: 'proposal',
      title: 'Propose a 1,500 STX vault send',
      primaryLabel: 'Propose',
      method: 'Vault · SIP-018 proposal commitment',
      chain: 'stacks',
      movements: [{ symbol: 'STX', amount: '1,500', direction: 'out', fiat: '$1,218.60' }],
      fee: { amount: '0.0042', symbol: 'STX' },
      message:
        'Demo commitment to the proposed vault transaction. The selected member signs the commitment, not an on-chain transfer.',
      note: 'Proposes the spend. No funds or fees are paid; this is not a transaction signature.',
      protection: 'The commitment must match the full reviewed transaction.',
    },
    {
      id: 'cosign',
      kind: 'sign',
      title: 'Add your signature to the vault send',
      primaryLabel: 'Add signature',
      method: 'stx_signTransaction · vault co-sign',
      chain: 'stacks',
      movements: [{ symbol: 'STX', amount: '1,500', direction: 'out', fiat: '$1,218.60' }],
      fee: { amount: '0.0042', symbol: 'STX' },
      note: 'Team Treasury funds the send. Your member account adds one signature; a simulated second signature reaches 2 of 3.',
      protection:
        'Check the assigned nonce, transaction and eligible signer. Changes require a new review.',
    },
    {
      id: 'broadcast',
      kind: 'broadcast',
      title: 'Broadcast the vault send',
      primaryLabel: 'Broadcast',
      method: 'Vault · submit signed Stacks transaction',
      chain: 'stacks',
      movements: [{ symbol: 'STX', amount: '1,500', direction: 'out', fiat: '$1,218.60' }],
      fee: { amount: '0.0042', symbol: 'STX' },
      note: 'Submits the signed transaction. The vault pays the fee; no signature is added.',
      protection: 'The transaction must match what the members signed.',
    },
  ];
}

function bitcoinVaultSteps(): JourneyStep[] {
  return [
    {
      id: 'propose',
      kind: 'proposal',
      title: 'Propose a 0.01 BTC vault send',
      primaryLabel: 'Propose',
      method: 'Vault · BIP-322 proposal commitment',
      chain: 'bitcoin',
      movements: [{ symbol: 'BTC', amount: '0.01', direction: 'out', fiat: '$1,097.78' }],
      fee: { amount: '0.00002', symbol: 'BTC' },
      message:
        'Illustrative BIP-322 commitment to the proposed Bitcoin vault PSBT. The selected parent account signs the proposal commitment, not the vault transaction.',
      note: 'Proposes a 2-of-3 vault payment. No BTC is spent and no transaction signature is added.',
      protection: 'The commitment must match the reviewed PSBT, recipient, change and fee.',
    },
    {
      id: 'cosign',
      kind: 'sign',
      title: 'Add your signature to the Bitcoin vault send',
      primaryLabel: 'Add signature',
      method: 'signPsbt · 2-of-3 vault co-sign · sign only',
      chain: 'bitcoin',
      movements: [{ symbol: 'BTC', amount: '0.01', direction: 'out', fiat: '$1,097.78' }],
      fee: { amount: '0.00002', symbol: 'BTC' },
      note: 'Your member account signs the controlled inputs. A simulated second signature reaches 2 of 3. Nothing is broadcast.',
      protection:
        'Check inputs, outputs, change, fee and vault policy. Ledger may require policy registration before signing.',
    },
    {
      id: 'broadcast',
      kind: 'broadcast',
      title: 'Broadcast the Bitcoin vault send',
      primaryLabel: 'Broadcast',
      method: 'Vault · finalize and submit signed Bitcoin transaction',
      chain: 'bitcoin',
      movements: [{ symbol: 'BTC', amount: '0.01', direction: 'out', fiat: '$1,097.78' }],
      fee: { amount: '0.00002', symbol: 'BTC' },
      note: 'Finalizes and submits the signed PSBT. The vault’s Bitcoin inputs pay the fee; no signature is added.',
      protection: 'Inputs must remain unspent; outputs must match what the members signed.',
    },
  ];
}

function connectStep(chain: JourneyStep['chain'] = 'stacks'): JourneyStep {
  return {
    id: 'connect',
    kind: 'connect',
    title: 'Connect your account',
    primaryLabel: 'Connect',
    method: 'getAddresses',
    chain,
    movements: [],
    note: 'Share public account information with this app. Every later signature requires its own review.',
  };
}

export const journeyDefinitions: JourneyDefinition[] = [
  {
    id: 'connect',
    title: 'Connect to an app',
    category: 'wallet',
    appName: 'Demo app',
    origin: 'https://app.example',
    description: 'One request to share a public account with an illustrative app.',
    goal: 'Understand which app receives which account, without suggesting that connecting moves funds.',
    steps: [connectStep()],
  },
  {
    id: 'message',
    title: 'Sign a message',
    category: 'wallet',
    appName: 'Demo marketplace',
    origin: 'https://market.example',
    description:
      'Connect, then sign a message. Switch between Bitcoin BIP-322, plain Stacks and structured Stacks variants.',
    goal: 'Distinguish a message signature from a transaction and identify the account that signs.',
    steps: copyJourneySteps(bitcoinMessageSteps),
    variants: [
      { id: 'bitcoin', label: 'Bitcoin · BIP-322', steps: copyJourneySteps(bitcoinMessageSteps) },
      { id: 'stacks', label: 'Stacks · message', steps: copyJourneySteps(stacksMessageSteps) },
      {
        id: 'stacks-structured',
        label: 'Stacks · structured data',
        steps: copyJourneySteps(stacksStructuredMessageSteps),
      },
    ],
  },
  {
    id: 'internal-send',
    title: 'Send from Leather',
    category: 'wallet',
    appName: 'Leather',
    origin: 'https://app.leather.io',
    description:
      'An in-wallet send after entering a recipient and amount. Switch between BTC, STX and sBTC; all values are illustrative.',
    goal: 'Review the recipient, amount and fee before Leather signs and submits the send.',
    steps: internalBitcoinSendSteps(),
    variants: [
      { id: 'bitcoin', label: 'Bitcoin', steps: internalBitcoinSendSteps() },
      { id: 'stx', label: 'STX', steps: internalStacksSendSteps('STX') },
      { id: 'sbtc', label: 'sBTC', steps: internalStacksSendSteps('sBTC') },
    ],
  },
  {
    id: 'app-btc-send',
    title: 'Send Bitcoin for an app',
    category: 'apps',
    appName: 'Demo checkout',
    origin: 'https://checkout.example',
    description:
      'Connect a Bitcoin account, then review an app-requested payment. No real checkout is contacted.',
    goal: 'See the app’s requested payment separately from Leather’s fee and selected funding account.',
    steps: [
      connectStep('bitcoin'),
      {
        id: 'pay',
        kind: 'transaction',
        title: 'Pay 0.0005 BTC',
        primaryLabel: 'Send',
        method: 'sendTransfer',
        chain: 'bitcoin',
        movements: [{ symbol: 'BTC', amount: '0.0005', direction: 'out', fiat: '$54.89' }],
        fee: bitcoinTransactionFee,
        feeChoices: bitcoinFeeChoices,
      },
    ],
    variants: [
      {
        id: 'sign-only',
        label: 'Sign only',
        steps: [
          connectStep('bitcoin'),
          {
            id: 'pay',
            kind: 'sign',
            title: 'Sign a 0.0005 BTC payment',
            primaryLabel: 'Sign transaction',
            method: 'sendTransfer · sign only',
            chain: 'bitcoin',
            movements: [{ symbol: 'BTC', amount: '0.0005', direction: 'out', fiat: '$54.89' }],
            fee: bitcoinTransactionFee,
          },
        ],
      },
    ],
  },
  {
    id: 'psbt-sign',
    title: 'Sign an app-built Bitcoin transaction',
    category: 'apps',
    appName: 'Demo marketplace',
    origin: 'https://market.example',
    description:
      'Connect and inspect an illustrative PSBT’s effects. Compare returning a signature with an explicit request to sign and broadcast.',
    goal: 'Recognize that signing a PSBT can authorize a later spend even when Leather does not submit it.',
    steps: psbtSteps(false),
    variants: [
      { id: 'sign-only', label: 'Sign only', steps: psbtSteps(false) },
      { id: 'sign-and-broadcast', label: 'Sign and broadcast', steps: psbtSteps(true) },
    ],
  },
  {
    id: 'app-stacks-tx',
    title: 'Sign an app-built Stacks transaction',
    category: 'apps',
    appName: 'Demo treasury app',
    origin: 'https://treasury.example',
    description:
      'Connect and review a serialized Stacks transaction. The demo returns a signature without broadcasting.',
    goal: 'Separate signing from submission and explain the app-provided transaction fields.',
    steps: [
      connectStep(),
      {
        id: 'sign-stacks',
        kind: 'sign',
        title: 'Sign a 250 STX transfer',
        primaryLabel: 'Sign transaction',
        method: 'stx_signTransaction · sign only',
        chain: 'stacks',
        movements: [{ symbol: 'STX', amount: '250', direction: 'out', fiat: '$203.10' }],
        fee: appTransactionFee,
        note: 'Returns the signed transaction to the app without broadcasting.',
        protection: 'The app can broadcast it later. Signing does not confirm the transfer.',
      },
    ],
  },
  {
    id: 'app-stacks-transfer',
    title: 'Send STX for an app',
    category: 'apps',
    appName: 'Demo invoice app',
    origin: 'https://invoices.example',
    description: 'Connect a Stacks account and review a direct STX payment requested by an app.',
    goal: 'Verify the recipient, invoice memo, amount and fee before Leather submits the payment.',
    steps: [
      connectStep(),
      {
        id: 'pay-invoice',
        kind: 'transaction',
        title: 'Send 25 STX',
        primaryLabel: 'Send',
        method: 'stx_transferStx',
        chain: 'stacks',
        movements: [{ symbol: 'STX', amount: '25', direction: 'out', fiat: '$20.31' }],
        recipient: stxRecipient,
        memo: 'Invoice 0042',
        fee: appTransactionFee,
        feeChoices: stacksFeeChoices,
      },
    ],
  },
  {
    id: 'app-stacks-deploy',
    title: 'Deploy a Stacks contract',
    category: 'apps',
    appName: 'Demo contract studio',
    origin: 'https://contracts.example',
    description: 'Connect a Stacks account and review a Clarity contract before deploying it.',
    goal: 'Check the contract ID, Clarity version and code. Only the network fee is spent.',
    steps: [
      connectStep(),
      {
        id: 'deploy-contract',
        kind: 'transaction',
        title: 'Deploy greeting-board',
        primaryLabel: 'Deploy',
        method: 'stx_deployContract',
        chain: 'stacks',
        movements: [],
        contractName: 'greeting-board',
        deployment: {
          clarityVersion: 3,
          code: `(define-data-var greeting (string-ascii 64) "Hello, Stacks")

(define-read-only (get-greeting)
  (ok (var-get greeting)))`,
        },
        fee: { amount: '0.012', symbol: 'STX' },
      },
    ],
  },
  {
    id: 'internal-swap',
    title: 'Swap inside Leather',
    category: 'wallet',
    appName: 'Leather',
    origin: 'https://app.leather.io',
    description: 'Review an illustrative in-wallet STX-to-sBTC swap after choosing a quote.',
    goal: 'Distinguish the quoted receipt, enforced minimum, network fee and provider.',
    steps: [
      {
        id: 'swap',
        kind: 'transaction',
        title: 'Swap 100 STX for sBTC',
        primaryLabel: 'Swap',
        method: 'Leather · Stacks contract call',
        chain: 'stacks',
        movements: [
          { symbol: 'STX', amount: '100', direction: 'out', fiat: '$81.24' },
          {
            symbol: 'sBTC',
            amount: '0.00073',
            direction: 'in',
            fiat: '$80.14',
            quote: { source: bitflowQuote, minimum: '0.00072' },
          },
        ],
        fee: appTransactionFee,
        functionName: 'swap',
        feeChoices: stacksFeeChoices,
        contractName: 'demo-swap-router',
        protection: 'Below the minimum, the swap fails. The network fee may still be paid.',
      },
    ],
    variants: [
      {
        id: 'bridge-attention',
        label: 'BTC to sBTC · needs attention',
        steps: [
          {
            id: 'bridge-deposit',
            kind: 'transaction',
            title: 'Deposit 0.001 BTC for sBTC',
            primaryLabel: 'Confirm swap',
            method: 'Leather · Bitcoin bridge deposit',
            chain: 'bitcoin',
            movements: [{ symbol: 'BTC', amount: '0.001', direction: 'out' }],
            bridgeCredit: { symbol: 'sBTC', amount: '0.001', direction: 'in' },
            fee: { ...bitcoinTransactionFee },
            feeChoices: bitcoinFeeChoices,
            note: 'The Bitcoin deposit starts the bridge. Retry the notification if the bridge cannot be reached.',
          },
        ],
      },
    ],
  },
  {
    id: 'vault',
    title: 'Propose, co-sign and broadcast a vault spend',
    category: 'vaults',
    appName: 'Leather vault',
    origin: 'https://app.leather.io',
    description:
      'Three distinct decisions for an illustrative 2-of-3 vault. Compare Stacks and Bitcoin; other members’ actions are simulated.',
    goal: 'Tell the proposal commitment, transaction signature and network submission apart.',
    steps: stacksVaultSteps(),
    variants: [
      { id: 'stacks', label: 'Stacks · 2 of 3', steps: stacksVaultSteps() },
      { id: 'bitcoin', label: 'Bitcoin · 2 of 3', steps: bitcoinVaultSteps() },
    ],
  },
  {
    id: 'bitcoin-staking',
    title: 'Lock Bitcoin and register the bond',
    category: 'staking',
    appName: 'Bitcoin staking',
    origin: 'https://staking.stacks.co',
    description:
      'An illustrative two-chain staking sequence: lock BTC, wait, then register the bond on Stacks.',
    goal: 'Recognize two separate approvals, two fees and the lock that remains even if registration fails.',
    steps: [
      connectStep('bitcoin'),
      {
        id: 'lock',
        kind: 'transaction',
        title: 'Lock 0.01 BTC for the bond',
        primaryLabel: 'Lock Bitcoin',
        method: 'signPsbt · staking lock and submit',
        chain: 'bitcoin',
        movements: [{ symbol: 'BTC', amount: '0.01', direction: 'neutral', fiat: '$1,097.78' }],
        fee: { amount: '0.00002', symbol: 'BTC' },
        note: 'Locks BTC in a time-locked output.',
        protection:
          'Stacks registration is a separate paid transaction. Failure or cancellation does not undo this BTC lock.',
      },
      {
        id: 'register',
        kind: 'transaction',
        title: 'Register the bond on Stacks',
        primaryLabel: 'Register bond',
        method: 'stx_callContract · bond registration',
        chain: 'stacks',
        movements: [{ symbol: 'STX', amount: '3,400', direction: 'neutral', fiat: '$2,762.16' }],
        fee: appTransactionFee,
        functionName: 'register-for-bond',
        contractName: 'pox-5-demo',
        note: 'Links the existing BTC lock and locks the required STX.',
        protection:
          'Missing the registration deadline leaves BTC locked until its unlock condition.',
      },
    ],
  },
  {
    id: 'zest-supply',
    title: 'Supply and withdraw on Zest',
    category: 'apps',
    appName: 'Zest',
    origin: 'https://app.zestprotocol.com',
    description:
      'An illustrative supply followed by a later withdrawal. Contract names and amounts are demo fixtures.',
    goal: 'Understand the supplied asset, position received and the separate decision required to withdraw.',
    steps: [
      connectStep(),
      {
        id: 'supply',
        kind: 'transaction',
        title: 'Supply 0.01 sBTC',
        primaryLabel: 'Supply',
        method: 'stx_callContract',
        chain: 'stacks',
        movements: [
          { symbol: 'sBTC', amount: '0.01', direction: 'out', fiat: '$1,097.78' },
          { symbol: 'z-sBTC', amount: '0.01', direction: 'in' },
        ],
        fee: appTransactionFee,
        functionName: 'supply',
        contractName: 'zest-pool-demo',
        protection: 'The supply position is a protocol claim; the sBTC leaves this wallet.',
      },
      {
        id: 'withdraw',
        kind: 'transaction',
        title: 'Withdraw 0.004 sBTC',
        primaryLabel: 'Withdraw',
        method: 'stx_callContract',
        chain: 'stacks',
        movements: [
          { symbol: 'z-sBTC', amount: '0.004', direction: 'out' },
          { symbol: 'sBTC', amount: '0.004', direction: 'in', fiat: '$439.11' },
        ],
        fee: appTransactionFee,
        functionName: 'withdraw',
        contractName: 'zest-pool-demo',
        note: 'z-sBTC represents a demo supply position.',
        protection: 'Withdrawal depends on available liquidity and collateral requirements.',
      },
    ],
  },
  {
    id: 'zest-borrow',
    title: 'Borrow and repay on Zest',
    category: 'apps',
    appName: 'Zest',
    origin: 'https://app.zestprotocol.com',
    description:
      'An illustrative collateralized borrow followed by full repayment. Existing collateral is a demo precondition.',
    goal: 'See the debt created by borrowing and the separate asset payment that repays it.',
    steps: [
      connectStep(),
      {
        id: 'borrow',
        kind: 'transaction',
        title: 'Borrow 100 USDCx',
        primaryLabel: 'Borrow',
        method: 'stx_callContract',
        chain: 'stacks',
        movements: [
          { symbol: 'USDCx', amount: '100', direction: 'in', fiat: '$100.00' },
          { symbol: 'USDCx debt', amount: '100', direction: 'neutral' },
        ],
        fee: appTransactionFee,
        functionName: 'borrow',
        contractName: 'zest-borrow-demo',
        note: 'Uses your existing collateral position.',
        protection:
          'Creates debt and liquidation risk. Collateral may stay locked until repayment.',
      },
      {
        id: 'repay',
        kind: 'transaction',
        title: 'Repay 100.10 USDCx',
        primaryLabel: 'Repay',
        method: 'stx_callContract',
        chain: 'stacks',
        movements: [
          { symbol: 'USDCx', amount: '100.10', direction: 'out', fiat: '$100.10' },
          { symbol: 'USDCx debt', amount: '100.10', direction: 'neutral' },
        ],
        fee: appTransactionFee,
        functionName: 'repay',
        contractName: 'zest-borrow-demo',
        note: 'Includes 0.10 USDCx in simulated interest.',
        protection: 'Partial repayment may not release all collateral.',
      },
    ],
  },
  {
    id: 'bns-register',
    title: 'Register a BNS name',
    category: 'apps',
    appName: 'BNS One',
    origin: 'https://bns.one',
    description:
      'An illustrative preorder and registration sequence for fab-demo.btc. The origin and contracts are demo fixtures.',
    goal: 'Understand that the commitment and name registration are separate paid transactions.',
    steps: [
      connectStep(),
      {
        id: 'preorder',
        kind: 'transaction',
        title: 'Preorder fab-demo.btc',
        name: 'fab-demo.btc',
        primaryLabel: 'Preorder',
        method: 'stx_callContract',
        chain: 'stacks',
        movements: [{ symbol: 'STX', amount: '2', direction: 'out', fiat: '$1.62' }],
        fee: appTransactionFee,
        functionName: 'name-preorder',
        contractName: 'bns-demo',
        protection: 'Preorders the name. Registration is a separate paid transaction.',
      },
      {
        id: 'register',
        kind: 'transaction',
        title: 'Register fab-demo.btc',
        name: 'fab-demo.btc',
        primaryLabel: 'Register name',
        method: 'stx_callContract',
        chain: 'stacks',
        movements: [],
        fee: appTransactionFee,
        functionName: 'name-register',
        contractName: 'bns-demo',
      },
    ],
  },
  {
    id: 'bitflow-swap',
    title: 'Swap through Bitflow',
    category: 'apps',
    appName: 'Bitflow',
    origin: 'https://app.bitflow.finance',
    description: 'Connect to Bitflow, then review an illustrative STX-to-sBTC contract call.',
    goal: 'Distinguish an app estimate from the minimum enforced by the transaction.',
    steps: [
      connectStep(),
      {
        id: 'swap',
        kind: 'transaction',
        title: 'Swap 1,000 STX for sBTC',
        primaryLabel: 'Approve swap',
        method: 'stx_callContract',
        chain: 'stacks',
        movements: [
          { symbol: 'STX', amount: '1,000', direction: 'out', fiat: '$812.40' },
          {
            symbol: 'sBTC',
            amount: '0.00741',
            direction: 'in',
            fiat: '$813.44',
            quote: { source: bitflowQuote, minimum: '0.00735' },
          },
        ],
        fee: appTransactionFee,
        functionName: 'swap-helper-a',
        contractName: 'xyk-swap-helper-demo',
        protection: 'Below the minimum, the swap fails. The network fee may still be paid.',
      },
    ],
  },
  {
    id: 'stack',
    title: 'Stack STX with a pool',
    category: 'staking',
    appName: 'Demo stacking pool',
    origin: 'https://pool.example',
    description: 'Connect, then approve an illustrative STX staking lock with explicit terms.',
    goal: 'Distinguish locked funds from an outgoing transfer and understand the lock duration.',
    steps: [
      connectStep(),
      {
        id: 'stack',
        kind: 'transaction',
        title: 'Lock 5,000 STX with the pool',
        primaryLabel: 'Stack',
        method: 'stx_callContract · staking',
        chain: 'stacks',
        movements: [{ symbol: 'STX', amount: '5,000', direction: 'neutral', fiat: '$4,062.00' }],
        fee: appTransactionFee,
        functionName: 'stake',
        contractName: 'pox-5-demo',
        note: 'Locks STX for up to 12 cycles, starting at cycle 146. You retain ownership but cannot spend it while locked.',
      },
    ],
  },
  {
    id: 'unstack',
    title: 'End a stacking arrangement',
    category: 'staking',
    appName: 'Leather',
    origin: 'https://app.leather.io',
    description: 'Review an illustrative request to stop renewing an existing STX staking lock.',
    goal: 'Understand when the STX becomes available and avoid implying an instant unlock.',
    steps: [
      {
        id: 'unstack',
        kind: 'transaction',
        title: 'Stop stacking 5,000 STX',
        primaryLabel: 'Unstack',
        method: 'stx_callContract · staking change',
        chain: 'stacks',
        movements: [{ symbol: 'STX', amount: '5,000', direction: 'neutral', fiat: '$4,062.00' }],
        fee: appTransactionFee,
        functionName: 'unstake',
        contractName: 'pox-5-demo',
        note: 'Stops future stacking. The current lock remains until its unlock condition or cycle boundary.',
      },
    ],
  },
  {
    id: 'claim',
    title: 'Claim staking rewards',
    category: 'staking',
    appName: 'Demo stacking pool',
    origin: 'https://pool.example',
    description: 'Connect and claim an illustrative sBTC reward through the pool’s signer manager.',
    goal: 'See the reward received and STX fee paid without implying that claiming unlocks the stake.',
    sourceUrl: 'https://github.com/leather-io/mono/issues/2692#issuecomment-5625304304',
    steps: [
      connectStep(),
      {
        id: 'claim',
        kind: 'transaction',
        title: 'Claim staking rewards',
        primaryLabel: 'Claim rewards',
        method: 'stx_callContract',
        chain: 'stacks',
        movements: [],
        outcomeMovements: [{ symbol: 'sBTC', amount: '0.00025', direction: 'in', fiat: '$27.44' }],
        fee: appTransactionFee,
        functionName: 'claim-rewards',
        contractName: 'signer-manager-demo',
        callout: 'The contract sets your sBTC reward. There is no minimum payout.',
        note: 'Your stake stays locked.',
      },
    ],
  },
  {
    id: 'generic-limits',
    title: 'Unmapped call with spending limits',
    category: 'generic',
    appName: 'Unmapped demo app',
    origin: 'https://contracts.example',
    description:
      'Review a contract Leather has no dedicated action mapping for, with explicit enforced limits.',
    goal: 'Understand the spend without needing to recognize a raw function name.',
    sourceUrl: 'https://github.com/leather-io/mono/issues/2692#issuecomment-5625304304',
    steps: [
      connectStep(),
      {
        id: 'call',
        kind: 'transaction',
        title: 'Call mint on city-coins-nft-demo',
        primaryLabel: 'Approve',
        method: 'stx_callContract · deny mode',
        chain: 'stacks',
        movements: [{ symbol: 'STX', amount: '50', direction: 'out', fiat: '$40.62' }],
        fee: appTransactionFee,
        functionName: 'mint',
        contractName: 'city-coins-nft-demo',
        callout: 'This call can spend up to 50 STX without delivering an NFT.',
      },
    ],
  },
  {
    id: 'generic-multiasset',
    title: 'Unmapped call affecting several assets',
    category: 'generic',
    appName: 'Unmapped demo app',
    origin: 'https://contracts.example',
    description:
      'An illustrative payout involving three fungible assets, without a protocol-specific mapping.',
    goal: 'Review the assets the app expects this call to return.',
    sourceUrl: 'https://github.com/leather-io/mono/issues/2692#issuecomment-5625304304',
    steps: [
      connectStep(),
      {
        id: 'call',
        kind: 'transaction',
        title: 'Claim a three-asset payout',
        primaryLabel: 'Approve',
        method: 'stx_callContract · deny mode',
        chain: 'stacks',
        movements: [
          { symbol: 'STX', amount: '125', direction: 'in', fiat: '$101.55' },
          { symbol: 'sBTC', amount: '0.00025', direction: 'in', fiat: '$27.44' },
          { symbol: 'USDCx', amount: '20', direction: 'in', fiat: '$20.00' },
        ],
        fee: appTransactionFee,
        functionName: 'distribute',
        contractName: 'rewards-distributor-demo',
        note: 'These receipts are estimates, not enforced minimums.',
      },
    ],
  },
  {
    id: 'generic-unrestricted',
    title: 'Unmapped call without spending limits',
    category: 'generic',
    appName: 'Unmapped demo app',
    origin: 'https://contracts.example',
    description:
      'An illustrative unrestricted contract call with no reliable asset-movement estimate.',
    goal: 'Understand that the shown network fee does not cap what the contract can move.',
    steps: [
      connectStep(),
      {
        id: 'call',
        kind: 'transaction',
        title: 'Call execute without spending limits',
        primaryLabel: 'Approve without limits',
        method: 'stx_callContract · allow mode',
        chain: 'stacks',
        movements: [],
        outcomeMovements: [{ symbol: 'STX', amount: '25', direction: 'out' }],
        fee: appTransactionFee,
        functionName: 'execute',
        contractName: 'unmapped-contract-demo',
        note: 'Asset movements are unknown, not zero.',
        protection: 'No spending limit. The contract may move assets beyond the fee.',
      },
    ],
  },
];

export function findJourneyDefinition(id: string) {
  return journeyDefinitions.find(journey => journey.id === id);
}
