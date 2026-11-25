import { useState } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import {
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
import { account1, ledgerAccount, vaultAccount } from '../scenarios/fixtures';
import type { JourneyRun } from './journey-state';
import type { JourneyDefinition } from './journey-types';
import { type JourneySendDraft, JourneyWalletSend } from './journey-wallet-send';
import { effectiveStep, journeyBalances, journeyPortfolioValue } from './journey-world';

interface JourneyWalletBrowserProps {
  definition: JourneyDefinition;
  run: JourneyRun;
  platform?: 'extension' | 'mobile';
  onReturnToApp?(): void;
  initialScreen?: 'home' | 'send';
  onChooseSendAsset?(journeyId: string): void;
  onReviewSend?(draft: JourneySendDraft): void;
}

function tokenIcon(symbol: string) {
  if (symbol === 'BTC') return <BtcAvatarIcon size="md" />;
  if (symbol === 'STX') return <StxAvatarIcon size="md" />;
  if (symbol === 'sBTC') return <SbtcAvatarIcon size="md" />;
  if (symbol === 'USDCx') return <UsdcxAvatarIcon size="md" />;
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
  platform = 'extension',
  onReturnToApp,
  initialScreen = 'home',
  onChooseSendAsset,
  onReviewSend,
}: JourneyWalletBrowserProps) {
  const [sendScreen, setSendScreen] = useState<'assets' | 'form' | undefined>(
    initialScreen === 'send' ? 'form' : undefined
  );
  const signer = run.signer === 'ledger' ? ledgerAccount : account1;
  const account =
    definition.category === 'vaults' ? { ...signer, vault: vaultAccount.vault } : signer;
  const balances = journeyBalances(definition, run);
  const signerLabel = run.signer === 'ledger' ? 'Ledger' : 'Software wallet';
  const accountCaption = account.vault ? `Signed by ${account.name}` : signerLabel;

  function chooseTab(value: string) {
    if (value === 'browser') onReturnToApp?.();
    else if (value === 'tokens') setSendScreen(undefined);
  }

  const firstStep = definition.steps[0];
  const sendStep = firstStep ? effectiveStep(firstStep, run.amounts, run.feeSpeed) : undefined;
  const canSend = run.stage === 'ready' || run.stage === 'rejected' || run.stage === 'failed';

  function chooseSendAsset(symbol: string) {
    const currentSymbol = sendStep?.movements.find(item => item.direction === 'out')?.symbol;
    if (definition.id === 'internal-send' && currentSymbol === symbol && run.stepIndex === 0) {
      setSendScreen('form');
      return;
    }
    const variant = symbol === 'BTC' ? 'bitcoin' : symbol.toLowerCase();
    onChooseSendAsset?.(`internal-send:${variant}`);
  }

  const navigation = (
    <Tabs.Root value="tokens" onValueChange={chooseTab}>
      <Tabs.List aria-label={platform === 'mobile' ? 'Wallet navigation' : 'Wallet tabs'}>
        <Tabs.Trigger value="tokens">{platform === 'mobile' ? 'Home' : 'Tokens'}</Tabs.Trigger>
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
    return (
      <Box flex="1" minHeight="0" overflowY="auto">
        <Stack gap="space.02" px="space.05" pt="space.05" pb="space.05">
          <Flex alignItems="center" justifyContent="space-between" gap="space.02">
            <styled.h2 textStyle="label.02">Priced balance</styled.h2>
            <styled.span textStyle="caption.02" color="ink.text-subdued">
              Demo prices
            </styled.span>
          </Flex>
          <styled.p textStyle="heading.02">{journeyPortfolioValue(definition, run)}</styled.p>
        </Stack>
        {onChooseSendAsset && (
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
      </Box>
    );
  }

  return (
    <Flex
      data-wallet-platform={platform}
      data-wallet-screen={sendScreen ?? 'tokens'}
      direction="column"
      height="100%"
      minHeight="0"
      bg="ink.background-primary"
      color="ink.text-primary"
    >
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
      {walletContent()}
      {platform === 'mobile' && <Box flexShrink={0}>{navigation}</Box>}
    </Flex>
  );
}
