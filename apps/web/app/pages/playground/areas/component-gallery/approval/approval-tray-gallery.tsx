import { type ComponentProps, useEffect, useRef, useState } from 'react';

import { Box, Flex, styled } from 'leather-styles/jsx';

import {
  ApprovalAccountPicker,
  ApprovalAccountPickerSheet,
  ApprovalChoice,
  ApprovalChoiceList,
  ApprovalExactAmount,
  ApprovalFeeRow,
  ApprovalFooter,
  ApprovalHeader,
  ApprovalOptionsProvider,
  ApprovalPanel,
  ApprovalShell,
  ApprovalTray,
  Button,
} from '@leather.io/ui';

import { ADDR_2, ADDR_3, ME, galleryAddress } from '../gallery-addresses';
import { Section, Slot } from '../gallery-layout';
import {
  type FooterAcknowledged,
  footerTotal,
  galleryBitcoinAddress,
  galleryFingerprint,
  longUnbroken,
  shellAccount,
  shellHeights,
  shellLedgerAccount,
  shellMainnet,
  shellSite,
  shellWidths,
  softwareAccount,
  trayMessage,
} from './approval-gallery-fixtures';
import { SizeToolbar } from './size-toolbar';

type TrayWallets = ComponentProps<typeof ApprovalAccountPickerSheet>['wallets'];

type TrayAccountSet = 'few' | 'hostile' | 'many' | 'none';

type TrayFooterMode = 'tap' | 'hold' | 'acknowledge';

type TrayOpen = 'none' | 'account' | 'fee';

const trayAccountSets: TrayAccountSet[] = ['few', 'hostile', 'many', 'none'];

const trayFooterModes: TrayFooterMode[] = ['tap', 'hold', 'acknowledge'];

const trayManyCount = 200;

const trayOpenDelayMs = 1000;

const trayStatement = 'I checked the account and the fee';

const trayFees = [
  { value: 'low', label: 'Slow', amount: '0.001000' },
  { value: 'standard', label: 'Standard', amount: '0.002100' },
  { value: 'high', label: 'Fast', amount: '0.004800' },
];

const trayFewWallets: TrayWallets = [
  {
    name: 'Wallet 1',
    accounts: [
      {
        id: 'few-1',
        account: shellAccount,
        bitcoinAddress: galleryBitcoinAddress,
        fiatBalance: '$1,949.76',
      },
      {
        id: 'few-2',
        account: { icon: 'rocket', signer: 'software', name: 'Savings', address: ADDR_2 },
        bitcoinAddress: galleryBitcoinAddress,
        fiatBalance: '$12.40',
      },
      {
        id: 'few-3',
        account: { icon: 'pizza', signer: 'software', name: 'Team', address: ADDR_3 },
      },
    ],
  },
  {
    name: 'Ledger wallet',
    isLedger: true,
    accounts: [{ id: 'few-4', account: shellLedgerAccount, fiatBalance: '$0.00' }],
  },
];

const trayHostileWallets: TrayWallets = [
  {
    name: `Wallet \u202E${longUnbroken}`,
    accounts: [
      {
        id: 'hostile-1',
        account: { ...softwareAccount, name: longUnbroken, address: longUnbroken },
        bitcoinAddress: longUnbroken,
        fiatBalance: longUnbroken,
      },
      {
        id: 'hostile-2',
        account: { ...softwareAccount, name: galleryAddress, address: ADDR_2 },
      },
      {
        id: 'hostile-3',
        account: {
          ...softwareAccount,
          name: `Savings\u202E tnerruC`,
          address: `SP2J\u202E6ZY4`,
        },
        bitcoinAddress: 'bc1q    ar0s',
      },
      { id: 'hostile-4', account: { ...softwareAccount, name: '', address: '' } },
      { id: 'hostile-5', account: { ...softwareAccount, name: 'Connected', address: ADDR_3 } },
      { id: 'hostile-6', account: { ...softwareAccount, name: 'Current', address: ME } },
      {
        id: 'hostile-7',
        account: { ...softwareAccount, name: `Account 1\nSP2J6ZY48GV1`, address: ADDR_2 },
      },
    ],
  },
  { name: '', isLedger: true, accounts: [{ id: 'hostile-8', account: shellLedgerAccount }] },
  { name: 'Empty wallet', accounts: [] },
];

const trayManyWallets: TrayWallets = [
  {
    name: 'Wallet 1',
    accounts: Array.from({ length: trayManyCount }, (_, index) => ({
      id: `many-${index}`,
      account: {
        ...softwareAccount,
        name: `Account ${index + 1}`,
        address: `SP${String(index).padStart(3, '0')}J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7`,
      },
    })),
  },
];

const trayWalletSets: Record<TrayAccountSet, TrayWallets> = {
  few: trayFewWallets,
  hostile: trayHostileWallets,
  many: trayManyWallets,
  none: [],
};

const trayFirstIds: Record<TrayAccountSet, string> = {
  few: 'few-1',
  hostile: 'hostile-1',
  many: 'many-149',
  none: '',
};

function findTrayOption(wallets: TrayWallets, id: string) {
  return wallets.flatMap(wallet => wallet.accounts).find(option => option.id === id);
}

export function ApprovalTrayGallery() {
  const [width, setWidth] = useState(shellWidths[0]);
  const [height, setHeight] = useState(shellHeights[0]);
  const [accountSet, setAccountSet] = useState<TrayAccountSet>('few');
  const [footerMode, setFooterMode] = useState<TrayFooterMode>('tap');
  const [accountId, setAccountId] = useState(trayFirstIds.few);
  const [draftAccountId, setDraftAccountId] = useState(trayFirstIds.few);
  const [fee, setFee] = useState('standard');
  const [draftFee, setDraftFee] = useState('standard');
  const [open, setOpen] = useState<TrayOpen>('none');
  const [acknowledged, setAcknowledged] = useState<FooterAcknowledged>();
  const [confirmCount, setConfirmCount] = useState(0);
  const [cancelCount, setCancelCount] = useState(0);
  const [applyCount, setApplyCount] = useState(0);
  const [dismissCount, setDismissCount] = useState(0);
  const [escapeCount, setEscapeCount] = useState(0);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const feeTriggerRef = useRef<HTMLButtonElement>(null);
  const wallets = trayWalletSets[accountSet];
  const applied = findTrayOption(wallets, accountId);
  const shownFee = trayFees.find(option => option.value === fee) ?? trayFees[1];
  const requestKey = `tray:${accountId}:${fee}`;

  useEffect(() => {
    function countEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) setEscapeCount(count => count + 1);
    }
    document.addEventListener('keydown', countEscape);
    return () => document.removeEventListener('keydown', countEscape);
  }, []);

  function openAccounts() {
    setDraftAccountId(accountId);
    setOpen('account');
  }
  function openFees() {
    setDraftFee(fee);
    setOpen('fee');
  }
  function dismiss() {
    setDismissCount(count => count + 1);
    setOpen('none');
  }
  function readConfirmation(): ComponentProps<typeof ApprovalFooter>['confirmation'] {
    if (footerMode === 'hold') return { mode: 'hold', holdLabel: 'Hold to approve' };
    if (footerMode === 'acknowledge') {
      return {
        mode: 'acknowledge',
        statement: trayStatement,
        acknowledged,
        onAcknowledgedChange: setAcknowledged,
      };
    }
    return undefined;
  }
  function readOverlay() {
    if (open === 'account') {
      return (
        <ApprovalAccountPickerSheet
          wallets={wallets}
          value={draftAccountId}
          currentId={accountId}
          returnFocusRef={accountTriggerRef}
          onValueChange={setDraftAccountId}
          onApply={id => {
            setApplyCount(count => count + 1);
            setAccountId(id);
            setOpen('none');
          }}
          onDismiss={dismiss}
        />
      );
    }
    if (open === 'fee') {
      return (
        <ApprovalTray
          title="Network fee"
          returnFocusRef={feeTriggerRef}
          action={{
            label: 'Apply fee',
            onClick() {
              setApplyCount(count => count + 1);
              setFee(draftFee);
              setOpen('none');
            },
          }}
          onDismiss={dismiss}
        >
          <Box px="space.05" pb="space.01">
            <ApprovalChoiceList label="Fee speed" value={draftFee} onValueChange={setDraftFee}>
              {trayFees.map(option => (
                <ApprovalChoice
                  key={option.value}
                  value={option.value}
                  label={option.label}
                  amount={{ value: option.amount, symbol: 'STX' }}
                  amountCaption="< $0.01"
                />
              ))}
            </ApprovalChoiceList>
          </Box>
        </ApprovalTray>
      );
    }
    return undefined;
  }

  return (
    <Section
      title="Approval tray and account picker"
      note="A complete shell with two trays: the account picker sheet and a fee tray. Applying either changes the footer's requestKey. While a tray is open the shell is inert and the primary cannot fire. Panels plain and labelled."
    >
      <SizeToolbar
        width={width}
        height={height}
        hasTextBelow
        onWidthChange={setWidth}
        onHeightChange={setHeight}
      >
        {trayAccountSets.map(option => (
          <Button
            key={option}
            size="sm"
            variant={accountSet === option ? 'solid' : 'outline'}
            onClick={() => {
              setAccountSet(option);
              setAccountId(trayFirstIds[option]);
            }}
          >
            Accounts: {option}
          </Button>
        ))}
        {trayFooterModes.map(option => (
          <Button
            key={option}
            size="sm"
            variant={footerMode === option ? 'solid' : 'outline'}
            onClick={() => setFooterMode(option)}
          >
            Footer: {option}
          </Button>
        ))}
        <Button
          size="sm"
          variant="outline"
          onClick={() => window.setTimeout(openAccounts, trayOpenDelayMs)}
        >
          Open accounts in 1s
        </Button>
      </SizeToolbar>
      <styled.p textStyle="caption.01" color="ink.text-primary" mb="space.05">
        requestKey {requestKey} · confirmed {confirmCount} · cancelled {cancelCount} · applied{' '}
        {applyCount} · dismissed {dismissCount} · unhandled Escape {escapeCount}
      </styled.p>
      <ApprovalOptionsProvider isSolo={false}>
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
          <Slot label="Shell with trays">
            <Box style={{ width, height }}>
              <ApprovalShell
                title={`Send 2,400\u00a0STX`}
                overlay={readOverlay()}
                header={
                  <ApprovalHeader
                    requester={shellSite}
                    account={applied?.account}
                    network={shellMainnet}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey={requestKey}
                    primaryLabel="Approve"
                    total={footerTotal}
                    confirmation={readConfirmation()}
                    onPrimaryClick={() => setConfirmCount(count => count + 1)}
                    onSecondaryClick={() => setCancelCount(count => count + 1)}
                  />
                }
              >
                <Flex direction="column" gap="space.03" px="space.05">
                  <ApprovalAccountPicker
                    account={applied?.account ?? { ...softwareAccount, name: '', address: '' }}
                    bitcoinAddress={applied?.bitcoinAddress}
                    isOpen={open === 'account'}
                    triggerRef={accountTriggerRef}
                    onChange={openAccounts}
                  />
                  <ApprovalFeeRow
                    amount={<ApprovalExactAmount value={shownFee.amount} symbol="STX" />}
                    fiat="< $0.01"
                    speed="standard"
                    summary={shownFee.label}
                    editTriggerRef={feeTriggerRef}
                    onEdit={openFees}
                  />
                  <ApprovalPanel label="Message">{trayMessage}</ApprovalPanel>
                </Flex>
              </ApprovalShell>
            </Box>
          </Slot>
          <Slot label="Panels: plain, labelled, mono, blank, hostile" width={width}>
            <Flex direction="column" gap="space.03">
              <ApprovalPanel>Sign in to Bitflow.</ApprovalPanel>
              <ApprovalPanel label="Message">Sign in to Bitflow.</ApprovalPanel>
              <ApprovalPanel label="Message" maxHeight="132px">
                {trayMessage}
              </ApprovalPanel>
              <ApprovalPanel isMono maxHeight="68px">
                {galleryFingerprint.repeat(6)}
              </ApprovalPanel>
              <ApprovalPanel label="Blank">{' \u200B'}</ApprovalPanel>
              <ApprovalPanel label={`Message \u202E${longUnbroken}`}>
                {`Pay Bob\u202E 000,1\n${longUnbroken}\n    indented    spaces\n\ttab`}
              </ApprovalPanel>
            </Flex>
          </Slot>
        </Flex>
      </ApprovalOptionsProvider>
    </Section>
  );
}
