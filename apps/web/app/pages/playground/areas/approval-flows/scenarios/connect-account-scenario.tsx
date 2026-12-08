import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';

import {
  ApprovalAccountPickerButton,
  ApprovalAccountPickerSheet,
} from '../pattern/approval-account-picker-sheet';
import { ApprovalFooter } from '../pattern/approval-footer';
import { truncateMiddle } from '../pattern/approval-format';
import { ApprovalHeader } from '../pattern/approval-header';
import { ApprovalAccountPicker } from '../pattern/approval-identity';
import { useApprovalOptions } from '../pattern/approval-options';
import { ApprovalIntent, ApprovalSection, ApprovalShell } from '../pattern/approval-shell';
import type {
  ApprovalAccount,
  ApprovalNetwork,
  ApprovalRequester,
} from '../pattern/approval-types';
import {
  account1,
  account3,
  btcAccount1,
  ledgerAccount,
  ledgerBitcoinAddress,
  mainnet,
} from './fixtures';

const account4: ApprovalAccount = {
  name: 'Savings',
  index: 3,
  address: 'SP1P72Z3704VMT3DMHPP2CB8TGQWGDBHD3RPR9GZS',
  icon: 'piggyBank',
  signer: 'software',
  balance: { amount: '84,210.000000', symbol: 'STX', fiat: '$68,412.20' },
};

const account5: ApprovalAccount = {
  name: 'Account 5',
  index: 4,
  address: 'SP3FBR2AGK5H9QBDH3EEN6DF8EK8JY7RX8QJ5SVTE',
  icon: 'zap',
  signer: 'software',
  balance: { amount: '312.400000', symbol: 'STX', fiat: '$253.79' },
};

const account6: ApprovalAccount = {
  name: 'Account 6',
  index: 5,
  address: 'SP2C2YFP12AJZB4MABJBAJ55XECVS7E4PMMZ89YZR',
  icon: 'home',
  signer: 'software',
};

const ledgerAccount2: ApprovalAccount = {
  name: 'Cold storage',
  index: 6,
  address: 'SP31DA6FTSJX2WGTZ69SFY11BH51NZMB0ZW97B5P0',
  icon: 'bank',
  signer: 'ledger',
  balance: { amount: '5,000.000000', symbol: 'STX', fiat: '$4,062.00' },
};

const account1WithBalance: ApprovalAccount = {
  ...account1,
  balance: { amount: '1,402,118.550000', symbol: 'STX', fiat: '$1,139,081.11' },
};

const mainnetAccounts = [
  account1WithBalance,
  ledgerAccount,
  account3,
  account4,
  account5,
  account6,
  ledgerAccount2,
];
const testnetAccounts = [
  { ...account1, address: 'ST2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKQYAC0RQ' },
  { ...ledgerAccount, address: 'ST1HTBVD3JG9C05J7HBJTHGR0GGW7KXW28M5JS8QE' },
  { ...account3, address: 'ST3K8BC0PPEVCV7NZ6QSRWPQ2JE9E5B6N3M29079Z' },
];

const mainnetBitcoinAddresses = [
  btcAccount1.nativeSegwit,
  ledgerBitcoinAddress,
  'bc1q8a2xjl5n4z7a9eluzynrk5r90286fwwwg9xnh3',
  'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
  'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
  'bc1q34aq5drpuwy3wgl9lhup9892qp6svr8ldzyy7c',
  'bc1qm34lsc65zpw79lxes69zkqmk6ee3ewf0j77s3h',
];

const testnetBitcoinAddresses = [
  'tb1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjaq5ayy',
  'tb1q8ary64zmvf5hqam7skxf8x4p4zhmd0wy0fk9p3',
  'tb1q8a2xjl5n4z7a9eluzynrk5r90286fwwwzraqvz',
];

interface ConnectAccountScenarioProps {
  requester: ApprovalRequester;
  network?: ApprovalNetwork;
  title?: string;
  kind: string;
  notice?: ReactNode;
  hasExistingGrant?: boolean;
  isStacksOnly?: boolean;
  confirmation?: ComponentProps<typeof ApprovalFooter>['confirmation'];
  children: ReactNode | ((account: ApprovalAccount) => ReactNode);
}

export function ConnectAccountScenario({
  requester,
  network = mainnet,
  title = 'Connect this site to Leather',
  kind,
  notice,
  hasExistingGrant,
  isStacksOnly,
  confirmation,
  children,
}: ConnectAccountScenarioProps) {
  const { hasLaunch } = useApprovalOptions();
  const accounts = network.id === 'testnet' ? testnetAccounts : mainnetAccounts;
  const bitcoinAddresses =
    network.id === 'testnet' ? testnetBitcoinAddresses : mainnetBitcoinAddresses;
  const [account, setAccount] = useState(() => accounts[0] ?? account1);
  const [isOpen, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const isConnected = hasExistingGrant && account.index === account1.index;
  const stacksAddress = truncateMiddle(account.address, 4);
  const bitcoinAddress = isStacksOnly ? undefined : bitcoinAddresses[account.index];
  const caption = bitcoinAddress
    ? `${stacksAddress} · ${truncateMiddle(bitcoinAddress, 4)}`
    : `Stacks · ${stacksAddress}`;

  useEffect(() => {
    if (isOpen || !restoreFocus.current) return;
    restoreFocus.current = false;
    triggerRef.current?.focus();
  }, [isOpen]);

  function dismiss() {
    restoreFocus.current = true;
    setOpen(false);
  }

  return (
    <ApprovalShell
      isBackgroundInert={isOpen}
      overlay={
        isOpen && (
          <ApprovalAccountPickerSheet
            accounts={accounts}
            account={account}
            bitcoinAddresses={isStacksOnly ? undefined : bitcoinAddresses}
            onSelect={selected => {
              setAccount(selected);
              dismiss();
            }}
            onDismiss={dismiss}
          />
        )
      }
      footer={
        <ApprovalFooter
          primaryLabel={`${isConnected ? 'Continue as' : 'Connect'} ${account.name}`}
          confirmation={confirmation}
        />
      }
    >
      <ApprovalHeader requester={requester} connecting={account} network={network} />
      <ApprovalIntent title={title} kind={kind} />
      {notice}
      <ApprovalSection label="Account">
        {hasLaunch ? (
          <ApprovalAccountPickerButton
            account={account}
            caption={caption}
            isConnected={isConnected}
            isOpen={isOpen}
            onClick={() => setOpen(true)}
            triggerRef={triggerRef}
          />
        ) : (
          <ApprovalAccountPicker account={account} caption={caption} isConnected={isConnected} />
        )}
      </ApprovalSection>
      {typeof children === 'function' ? children(account) : children}
    </ApprovalShell>
  );
}
