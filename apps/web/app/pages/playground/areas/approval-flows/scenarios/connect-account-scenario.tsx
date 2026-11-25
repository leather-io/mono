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

const mainnetAccounts = [account1, ledgerAccount, account3];
const testnetAccounts = [
  { ...account1, address: 'ST2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKQYAC0RQ' },
  { ...ledgerAccount, address: 'ST1HTBVD3JG9C05J7HBJTHGR0GGW7KXW28M5JS8QE' },
  { ...account3, address: 'ST3K8BC0PPEVCV7NZ6QSRWPQ2JE9E5B6N3M29079Z' },
];

const mainnetBitcoinAddresses = [
  btcAccount1.nativeSegwit,
  ledgerBitcoinAddress,
  'bc1q8a2xjl5n4z7a9eluzynrk5r90286fwwwg9xnh3',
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
  hasExistingGrant?: boolean;
  isStacksOnly?: boolean;
  confirmation?: ComponentProps<typeof ApprovalFooter>['confirmation'];
  reversibility?: ComponentProps<typeof ApprovalFooter>['reversibility'];
  children: ReactNode | ((account: ApprovalAccount) => ReactNode);
}

export function ConnectAccountScenario({
  requester,
  network = mainnet,
  title = 'Connect this site to Leather',
  kind,
  hasExistingGrant,
  isStacksOnly,
  confirmation,
  reversibility,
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
          reversibility={reversibility}
          confirmation={confirmation}
        />
      }
    >
      <ApprovalHeader requester={requester} connecting={account} network={network} />
      <ApprovalIntent title={title} kind={kind} />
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
