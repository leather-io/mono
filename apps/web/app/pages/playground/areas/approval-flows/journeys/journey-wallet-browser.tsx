import { type ReactElement, useState } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import {
  BlockchainActivityAvatarIcon,
  BlockchainActivityIndicatorIcon,
  BtcAvatarIcon,
  Button,
  ListItemBox,
  PlaceholderIcon,
  SbtcAvatarIcon,
  StxAvatarIcon,
  Tabs,
  UsdcxAvatarIcon,
} from '@leather.io/ui';

import { AccountAvatar } from '../pattern/approval-identity';
import { activityListSummary } from '../scenarios/activity-list-fixtures';
import { account1, ledgerAccount, vaultAccount } from '../scenarios/fixtures';
import { type JourneyBridgeControl, activeBridgeReceipt } from './journey-bridge';
import type { JourneyRun } from './journey-state';
import type { JourneyDefinition } from './journey-types';
import { type JourneySendDraft, JourneyWalletSend } from './journey-wallet-send';
import { JourneyOutcomeView } from './journey-wallet-views';
import {
  effectiveStep,
  journeyBalances,
  journeyPortfolioValue,
  receiptBalances,
} from './journey-world';

interface JourneyWalletBrowserProps {
  definition: JourneyDefinition;
  run: JourneyRun;
  initialTab?: 'tokens' | 'activity';
  platform?: 'extension' | 'mobile';
  onReturnToApp?(): void;
  initialScreen?: 'home' | 'send';
  onChooseSendAsset?(journeyId: string): void;
  onReviewSend?(draft: JourneySendDraft): void;
  onBridgeAction?(action: JourneyBridgeControl): void;
  showBridgeDemoControls?: boolean;
}

function tokenIcon(symbol: string, indicator?: ReactElement) {
  if (symbol === 'BTC') return <BtcAvatarIcon size="md" indicator={indicator} />;
  if (symbol === 'STX') return <StxAvatarIcon size="md" indicator={indicator} />;
  if (symbol === 'sBTC') return <SbtcAvatarIcon size="md" indicator={indicator} />;
  if (symbol === 'USDCx') return <UsdcxAvatarIcon size="md" indicator={indicator} />;
  return <PlaceholderIcon />;
}

function tokenName(symbol: string) {
  if (symbol === 'BTC') return 'Bitcoin';
  if (symbol === 'STX') return 'Stacks';
  return symbol;
}

export function JourneyWalletBrowser({
  definition,
  run,
  initialTab = 'tokens',
  platform = 'extension',
  onReturnToApp,
  initialScreen = 'home',
  onChooseSendAsset,
  onReviewSend,
  onBridgeAction,
  showBridgeDemoControls,
}: JourneyWalletBrowserProps) {
  const [tab, setTab] = useState(initialTab);
  const [sendScreen, setSendScreen] = useState<'assets' | 'form' | undefined>(
    initialScreen === 'send' ? 'form' : undefined
  );
  const [receiptId, setReceiptId] = useState<string>();
  const receipt = run.transactions.find(item => item.requestId === receiptId);
  const originalStep = receipt && definition.steps[receipt.stepIndex];
  const isViewingReceipt = Boolean(receipt && originalStep);
  const signer = run.signer === 'ledger' ? ledgerAccount : account1;
  const account =
    definition.category === 'vaults' ? { ...signer, vault: vaultAccount.vault } : signer;
  const balances = journeyBalances(definition, run);
  const signerLabel = run.signer === 'ledger' ? 'Ledger' : 'Software wallet';
  const accountCaption = account.vault ? `Signed by ${account.name}` : signerLabel;

  function chooseTab(value: string) {
    if (value === 'browser') {
      onReturnToApp?.();
      return;
    }
    if (value !== 'tokens' && value !== 'activity') return;
    setTab(value);
    setSendScreen(undefined);
    setReceiptId(undefined);
  }

  const firstStep = definition.steps[0];
  const sendStep = firstStep ? effectiveStep(firstStep, run.amounts, run.feeSpeed) : undefined;
  const canSend = run.stage === 'ready' || run.stage === 'rejected' || run.stage === 'failed';

  function chooseSendAsset(symbol: string) {
    const currentSymbol = sendStep?.movements.find(item => item.direction === 'out')?.symbol;
    if (definition.id === 'internal-send' && currentSymbol === symbol) {
      setSendScreen('form');
      return;
    }
    const variant = symbol === 'BTC' ? 'bitcoin' : symbol.toLowerCase();
    onChooseSendAsset?.(`internal-send:${variant}`);
  }

  const navigation = (
    <Tabs.Root value={tab} onValueChange={chooseTab}>
      <Tabs.List aria-label={platform === 'mobile' ? 'Wallet navigation' : 'Wallet tabs'}>
        <Tabs.Trigger value="tokens">{platform === 'mobile' ? 'Home' : 'Tokens'}</Tabs.Trigger>
        <Tabs.Trigger value="activity">Activity</Tabs.Trigger>
        {platform === 'mobile' && (
          <Tabs.Trigger value="browser" disabled={!onReturnToApp}>
            Browser
          </Tabs.Trigger>
        )}
      </Tabs.List>
    </Tabs.Root>
  );

  function walletContent() {
    if (sendScreen === 'form' && onReviewSend && sendStep)
      return (
        <Box flex="1" minHeight="0" overflowY="auto">
          <JourneyWalletSend
            step={sendStep}
            balances={balances}
            initialDraft={
              run.amounts[sendStep.id]
                ? {
                    amount: run.amounts[sendStep.id],
                    recipient: sendStep.recipient ?? '',
                  }
                : undefined
            }
            onBack={() => setSendScreen('assets')}
            onReview={onReviewSend}
          />
        </Box>
      );
    if (sendScreen === 'assets')
      return (
        <Stack flex="1" gap="space.04" p="space.05" overflowY="auto">
          <Flex alignItems="center" gap="space.04">
            <Button variant="ghost" size="sm" onClick={() => setSendScreen(undefined)}>
              Back
            </Button>
            <styled.h2 textStyle="heading.04">Choose an asset</styled.h2>
          </Flex>
          {balances
            .filter(item => ['BTC', 'STX', 'sBTC'].includes(item.symbol))
            .map(balance => (
              <ListItemBox
                key={balance.symbol}
                leading={tokenIcon(balance.symbol)}
                title={tokenName(balance.symbol)}
                caption={balance.symbol}
                trailing={<styled.span textStyle="label.02">{balance.amount}</styled.span>}
                onClick={() => chooseSendAsset(balance.symbol)}
              />
            ))}
        </Stack>
      );
    if (receipt && originalStep)
      return (
        <Box flex="1" minHeight="0" position="relative">
          <Box px="space.05" pt="space.02">
            <styled.p textStyle="caption.02" color="ink.text-subdued">
              Proposed Activity details
            </styled.p>
          </Box>
          <Box height="calc(100% - 24px)" minHeight="0">
            <JourneyOutcomeView
              definition={definition}
              step={effectiveStep(originalStep, receipt.amounts, receipt.feeSpeed)}
              state={receipt.status}
              signer={receipt.signer ?? null}
              feePaid={receipt.feePaid}
              receiptId={receipt.requestId}
              entry="activity"
              bridge={
                originalStep.bridgeCredit && receipt.status !== 'failed'
                  ? {
                      receipt,
                      onAction: receipt === activeBridgeReceipt(run) ? onBridgeAction : undefined,
                      showDemoControls: showBridgeDemoControls,
                    }
                  : undefined
              }
              onBack={() => {
                setReceiptId(undefined);
                setTab('activity');
              }}
            />
          </Box>
        </Box>
      );
    return (
      <Box flex="1" minHeight="0" overflowY="auto">
        {(platform === 'extension' || tab === 'tokens') && (
          <Stack gap="space.02" px="space.05" pt="space.05" pb="space.05">
            <Flex alignItems="center" justifyContent="space-between" gap="space.02">
              <styled.h2 textStyle="label.02">Priced balance</styled.h2>
              <styled.span textStyle="caption.02" color="ink.text-subdued">
                Demo prices
              </styled.span>
            </Flex>
            <styled.p textStyle="heading.02">{journeyPortfolioValue(definition, run)}</styled.p>
          </Stack>
        )}
        {tab === 'tokens' && onChooseSendAsset && (
          <Flex px="space.05" pb="space.05" gap="space.03">
            <Button
              fullWidth
              variant="outline"
              disabled={!canSend}
              onClick={() => setSendScreen('assets')}
            >
              Send
            </Button>
          </Flex>
        )}
        {platform === 'extension' && navigation}
        {tab === 'tokens' ? (
          <Stack gap="space.01" px="space.02" py="space.04">
            {balances.map(balance => (
              <ListItemBox
                key={balance.symbol}
                leading={tokenIcon(balance.symbol)}
                title={tokenName(balance.symbol)}
                caption={balance.symbol}
                trailing={<styled.span textStyle="label.02">{balance.amount}</styled.span>}
              />
            ))}
          </Stack>
        ) : (
          <Stack gap="space.01" px="space.02" py="space.04">
            <styled.h2 textStyle="label.02" px="space.03" pb="space.02">
              {run.transactions.length > 0 ? 'Today' : 'Activity'}
            </styled.h2>
            {run.transactions.length === 0 && (
              <styled.p textStyle="body.02" color="ink.text-subdued" px="space.03">
                No transactions yet. Connections and message signatures do not create transactions.
              </styled.p>
            )}
            {[...run.transactions].reverse().map(item => {
              const original = definition.steps[item.stepIndex];
              if (!original) return null;
              const step = effectiveStep(original, item.amounts, item.feeSpeed);
              const netSummary = activityListSummary({
                state: item.status,
                balances: receiptBalances(step, item),
              });
              const isPlainTransfer =
                step.method === 'sendTransfer' ||
                step.method === 'stx_transferStx' ||
                definition.id === 'internal-send';
              const transfer = step.movements[0];
              const requestedSummary =
                isPlainTransfer && transfer
                  ? {
                      amount: `${transfer.direction === 'in' ? '+' : '−'}${transfer.amount} ${transfer.symbol}`,
                      caption: transfer.fiat ?? '',
                      direction: transfer.direction === 'in' ? 'in' : 'out',
                    }
                  : netSummary;
              const failedFee = item.status === 'failed' && item.feePaid ? step.fee : undefined;
              const feeSummary = failedFee && {
                amount: `−${failedFee.amount} ${failedFee.symbol}`,
                caption: 'Fee paid',
                direction: 'out',
              };
              const summary = item.status === 'failed' ? feeSummary : requestedSummary;
              const confirmedIndicator = isPlainTransfer ? 'sent' : 'function';
              const indicator = item.status === 'confirmed' ? confirmedIndicator : item.status;
              const indicatorIcon = (
                <BlockchainActivityIndicatorIcon indicator={indicator} size={12} />
              );
              const asset =
                step.movements.find(movement => movement.direction === 'out')?.symbol ??
                step.movements[0]?.symbol;
              const mobileFiatSummary = platform === 'mobile' && summary?.caption.startsWith('$');
              const trailingAmount = mobileFiatSummary
                ? `${summary?.direction === 'in' ? '+' : '−'}${summary?.caption}`
                : summary?.amount;
              const trailingCaption = mobileFiatSummary ? summary?.amount : summary?.caption;
              const amountColor =
                item.status !== 'confirmed' ? 'ink.text-subdued' : 'ink.text-primary';
              const receivedColor =
                item.status === 'confirmed' && summary?.direction === 'in'
                  ? 'green.action-primary-default'
                  : amountColor;
              return (
                <ListItemBox
                  key={item.requestId}
                  onClick={() => setReceiptId(item.requestId)}
                  leading={
                    isPlainTransfer && asset ? (
                      tokenIcon(asset, indicatorIcon)
                    ) : (
                      <BlockchainActivityAvatarIcon
                        avatar={{ kind: 'icon', icon: 'contract-call' }}
                        indicator={indicatorIcon}
                      />
                    )
                  }
                  title={isPlainTransfer ? step.title : (step.functionName ?? step.title)}
                  caption={`${item.status} · ${step.contractName ?? definition.appName}`}
                  trailing={
                    summary && (
                      <styled.span textStyle="label.02" color={receivedColor}>
                        {trailingAmount}
                      </styled.span>
                    )
                  }
                  trailingCaption={trailingCaption}
                />
              );
            })}
          </Stack>
        )}
      </Box>
    );
  }

  return (
    <Flex
      data-wallet-platform={platform}
      data-wallet-screen={sendScreen ?? (isViewingReceipt ? 'details' : tab)}
      direction="column"
      height="100%"
      minHeight="0"
      bg="ink.background-primary"
      color="ink.text-primary"
    >
      {!isViewingReceipt && (
        <Flex
          as="header"
          alignItems="center"
          justifyContent="space-between"
          gap="space.03"
          px="space.05"
          py="space.04"
          borderBottomWidth={1}
          borderColor="ink.border-default"
          flexShrink={0}
        >
          <Flex alignItems="center" gap="space.03" minWidth="0">
            <AccountAvatar account={account} size="md" />
            <Stack gap="space.01" minWidth="0">
              <styled.span textStyle="label.02">{account.vault?.name ?? account.name}</styled.span>
              <styled.span textStyle="caption.02" color="ink.text-subdued">
                {accountCaption}
              </styled.span>
            </Stack>
          </Flex>
          <styled.span textStyle="caption.02" color="ink.text-subdued">
            Mainnet
          </styled.span>
        </Flex>
      )}
      {walletContent()}
      {platform === 'mobile' && <Box flexShrink={0}>{navigation}</Box>}
    </Flex>
  );
}
