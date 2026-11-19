import type { ReactNode } from 'react';

import { Box, Flex, Grid, Stack, styled } from 'leather-styles/jsx';

import type { JourneyRun } from './journey-state';
import type { JourneyDefinition, JourneyStep } from './journey-types';
import { journeyBalances } from './journey-world';

interface SourceContext {
  navigation: string[];
  active: string;
  title: string;
  description: string;
}

function sourceContext(definition: JourneyDefinition, step: JourneyStep): SourceContext {
  if (definition.id.startsWith('zest-')) {
    return {
      navigation: ['Dashboard', 'Markets'],
      active: 'Dashboard',
      title: 'Your lending dashboard',
      description: 'Manage your supplied assets and borrowing position.',
    };
  }
  if (definition.id === 'bitflow-swap' || definition.id === 'internal-swap') {
    return {
      navigation: ['Swap', 'Liquidity'],
      active: 'Swap',
      title: 'Swap tokens',
      description: 'Choose what to pay and review what you receive.',
    };
  }
  if (definition.id === 'bns-register') {
    return {
      navigation: ['Find a name', 'My names'],
      active: 'Find a name',
      title: 'Your Bitcoin name',
      description: 'Find a .btc name and register it to your account.',
    };
  }
  if (definition.id === 'vault') {
    return {
      navigation: ['Overview', 'Proposals', 'Signers'],
      active: 'Proposals',
      title: 'Treasury vault',
      description: '2 of 3 signers · shared funds',
    };
  }
  if (definition.id === 'bitcoin-staking') {
    return {
      navigation: ['Stake', 'My position'],
      active: 'Stake',
      title: 'Stake your Bitcoin',
      description: 'Lock Bitcoin, then register your staking position.',
    };
  }
  if (['stack', 'unstack', 'claim'].includes(definition.id)) {
    return {
      navigation: ['Overview', 'Stacking', 'Rewards'],
      active: definition.id === 'claim' ? 'Rewards' : 'Stacking',
      title: definition.id === 'claim' ? 'Your rewards' : 'Your stacking position',
      description: 'Manage your STX commitment and reward claims.',
    };
  }
  if (definition.id === 'app-btc-send') {
    return {
      navigation: ['Checkout'],
      active: 'Checkout',
      title: 'Complete your purchase',
      description: 'Pay with Bitcoin from your Leather wallet.',
    };
  }
  if (definition.id === 'message' || definition.id === 'psbt-sign' || definition.id === 'connect') {
    return {
      navigation: ['Explore', 'My collection'],
      active: 'My collection',
      title: 'Your collection',
      description: 'Connect your wallet to manage your marketplace account.',
    };
  }
  return {
    navigation: ['Dashboard', 'Transactions'],
    active: 'Dashboard',
    title: definition.appName,
    description: step.kind === 'connect' ? 'Connect your wallet to continue.' : step.title,
  };
}

function contextPanelTitle(definition: JourneyDefinition) {
  if (definition.id.startsWith('zest-')) return 'Your position';
  if (definition.id === 'bns-register') return 'Name registration';
  return 'Account overview';
}

export function journeySourceActionLabel(definition: JourneyDefinition, step: JourneyStep) {
  if (step.kind === 'connect') return 'Connect Leather';
  if (definition.id === 'bitflow-swap' || definition.id === 'internal-swap') return 'Swap';
  if (definition.id === 'app-btc-send') return 'Pay with Bitcoin';
  if (step.kind === 'proposal') return 'Create proposal';
  if (step.kind === 'broadcast') return 'Submit transaction';
  return step.primaryLabel;
}

interface ContextFactProps {
  label: string;
  value: string;
}

function ContextFact({ label, value }: ContextFactProps) {
  return (
    <Flex justifyContent="space-between" gap="space.04" alignItems="baseline">
      <styled.span textStyle="caption.01" color="ink.text-subdued">
        {label}
      </styled.span>
      <styled.span textStyle="label.02" textAlign="right" overflowWrap="anywhere">
        {value}
      </styled.span>
    </Flex>
  );
}

interface JourneySourceContextProps {
  definition: JourneyDefinition;
  step: JourneyStep;
  run: JourneyRun;
  children: ReactNode;
}

export function JourneySourceContext({
  definition,
  step,
  run,
  children,
}: JourneySourceContextProps) {
  const context = sourceContext(definition, step);
  const balances = journeyBalances(definition, run);
  const upcoming = definition.steps.find(item => item.kind !== 'connect');
  const actionStep = step.kind === 'connect' ? (upcoming ?? step) : step;
  const receiving = actionStep.movements.filter(item => item.direction === 'in');
  const isSwap = definition.id === 'bitflow-swap' || definition.id === 'internal-swap';
  const supplied = balances.find(item => item.symbol === 'z-sBTC');
  const hasConfirmedName = run.transactions.some(receipt => {
    const original = definition.steps[receipt.stepIndex];
    return original?.id === 'register' && receipt.status === 'confirmed';
  });

  return (
    <Stack
      width="100%"
      maxWidth="1080px"
      mx="auto"
      gap="space.06"
      p={{ base: 'space.05', md: 'space.08' }}
    >
      <Flex gap="space.05" borderBottomWidth={1} borderColor="ink.border-default" overflowX="auto">
        {context.navigation.map(item => (
          <styled.span
            key={item}
            textStyle="label.02"
            whiteSpace="nowrap"
            pb="space.03"
            color={item === context.active ? 'ink.text-primary' : 'ink.text-subdued'}
            borderBottomWidth={item === context.active ? 2 : 0}
            borderColor="ink.text-primary"
            aria-current={item === context.active ? 'page' : undefined}
          >
            {item}
          </styled.span>
        ))}
      </Flex>
      <Stack gap="space.02">
        <styled.h1 textStyle="heading.03">{context.title}</styled.h1>
        <styled.p textStyle="body.02" color="ink.text-subdued">
          {context.description}
        </styled.p>
      </Stack>
      <Grid
        gridTemplateColumns={{ base: 'minmax(0, 1fr)', md: 'minmax(0, 0.8fr) minmax(0, 1fr)' }}
        gap="space.06"
        alignItems="start"
      >
        <Stack gap="space.05" minWidth="0" order={{ base: 2, md: 1 }}>
          <Stack
            bg="ink.background-primary"
            borderWidth={1}
            borderColor="ink.border-default"
            borderRadius="lg"
            p="space.05"
            gap="space.04"
          >
            <styled.h2 textStyle="heading.05">{contextPanelTitle(definition)}</styled.h2>
            <ContextFact
              label="Wallet"
              value={run.connected ? 'Leather connected' : 'Not connected'}
            />
            {definition.id === 'zest-supply' && (
              <ContextFact
                label="Supplied in this session"
                value={`${supplied?.amount ?? '0'} sBTC`}
              />
            )}
            {definition.id === 'zest-borrow' && (
              <ContextFact label="Collateral" value="Existing demo position" />
            )}
            {definition.id === 'bns-register' && (
              <>
                <ContextFact
                  label="Name"
                  value={actionStep.name ?? upcoming?.name ?? 'fab-demo.btc'}
                />
                <ContextFact
                  label="Status"
                  value={hasConfirmedName ? 'Registered' : 'Registration incomplete'}
                />
              </>
            )}
            {definition.id === 'vault' && (
              <ContextFact label="Approval threshold" value="2 of 3 signers" />
            )}
            {definition.id === 'bitcoin-staking' && (
              <ContextFact
                label="Enrollment"
                value={run.stepIndex > 0 ? 'In progress' : 'Not started'}
              />
            )}
            {run.connected && (
              <>
                <Box height="1px" bg="ink.border-default" />
                <styled.span textStyle="caption.01" color="ink.text-subdued">
                  Wallet balances
                </styled.span>
                {balances
                  .filter(item => ['BTC', 'STX', 'sBTC', 'USDCx'].includes(item.symbol))
                  .map(item => (
                    <ContextFact key={item.symbol} label={item.symbol} value={item.amount} />
                  ))}
              </>
            )}
          </Stack>
          {isSwap && receiving.length > 0 && (
            <Stack
              bg="ink.background-primary"
              borderWidth={1}
              borderColor="ink.border-default"
              borderRadius="lg"
              p="space.05"
              gap="space.04"
            >
              <styled.h2 textStyle="heading.05">Swap quote</styled.h2>
              {receiving.map(item => (
                <ContextFact
                  key={item.symbol}
                  label="Estimated receive"
                  value={`${item.amount} ${item.symbol}`}
                />
              ))}
              <styled.span textStyle="caption.02" color="ink.text-subdued">
                Demo quote · review the minimum in Leather
              </styled.span>
            </Stack>
          )}
          <styled.p textStyle="caption.02" color="ink.text-subdued">
            Interactive demo · illustrative app screens and balances
          </styled.p>
        </Stack>
        <Box minWidth="0" order={{ base: 1, md: 2 }}>
          {children}
        </Box>
      </Grid>
    </Stack>
  );
}
