import { css } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';
import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';

import { Accordion, Badge } from '@leather.io/ui';
import { assertUnreachable } from '@leather.io/utils';

import { type QuantumVaultFlow } from '../hooks/use-quantum-vault-flow';
import { quantumVaultContent } from '../quantum-vault-content';
import { formatStxAmount } from '../utils/quantum-vault-amount';
import {
  type VaultAction,
  type VaultRequestKind,
  formatRequestCount,
} from '../utils/quantum-vault-plan';
import { QuantumVaultCallout } from './quantum-vault-callout';
import { QuantumVaultFooterActions, QuantumVaultStepCard } from './quantum-vault-step-card';

const contractFunctionNames: Partial<Record<VaultRequestKind, string>> = {
  'register-tx': 'register',
  'deposit-tx': 'deposit-stx',
  'withdraw-tx': 'withdraw-stx',
  'rotate-tx': 'rotate-key',
};

const vaultRequestKinds: VaultRequestKind[] = [
  'vault-key',
  'vault-key-check',
  'vault-signature-withdraw',
  'vault-signature-rotate',
];

function getReviewSubtitle(action: VaultAction, amount: string) {
  switch (action) {
    case 'create':
      return `Your first deposit creates the vault. Leather asks three times: for your post-quantum vault key, for the transaction that stores it on chain, and for the transaction that moves ${amount} STX into the vault.`;
    case 'deposit':
      return `${amount} STX moves from your account into your vault. It stays yours and leaves the vault only with a vault signature from this Leather account.`;
    case 'withdraw':
      return `${amount} STX leaves your vault and goes to the recipient below. Leather signs twice: the vault signature first, then the transaction.`;
    case 'rotate':
      return 'Leather signs twice: a vault signature that replaces the vault key, then the transaction that stores the next vault key on chain.';
    default:
      return assertUnreachable(action);
  }
}

function getConditions(action: VaultAction, amount: string) {
  switch (action) {
    case 'create':
      return `The register transaction moves nothing and fails if it would move any asset. The deposit transaction sends exactly ${amount} STX from your account and fails if it would send any other amount.`;
    case 'deposit':
      return `Your account sends exactly ${amount} STX. The transaction fails if it would send any other amount.`;
    case 'withdraw':
      return `Your account gives up at most ${amount} vaulted STX, and the vault contract sends at most ${amount} STX. The transaction fails if either would be more.`;
    case 'rotate':
      return 'The transaction moves nothing and fails if it would move any asset.';
    default:
      return assertUnreachable(action);
  }
}

interface SummaryRowProps {
  label: string;
  children: React.ReactNode;
}

function SummaryRow({ label, children }: SummaryRowProps) {
  return (
    <Stack gap="space.01" minWidth={0}>
      <styled.span textStyle="label.02" color="ink.text-secondary">
        {label}
      </styled.span>
      {children}
    </Stack>
  );
}

type RequestBadgeState = 'to-sign' | 'open' | 'answered';

function RequestBadge({ state }: { state: RequestBadgeState }) {
  if (state === 'answered') return <Badge variant="success" label="Answered" />;
  if (state === 'open') return <Badge variant="info" label="Open in Leather" />;
  return <Badge label="To sign" />;
}

interface QuantumVaultReviewStepProps {
  flow: QuantumVaultFlow;
}

export function QuantumVaultReviewStep({ flow }: QuantumVaultReviewStepProps) {
  const { action, signing, amountMicroStx, recipient } = flow;
  if (!action) return null;

  const amount = amountMicroStx !== null ? formatStxAmount(amountMicroStx) : '';
  const plan = signing?.plan ?? flow.plan;
  const isDeposit = action === 'create' || action === 'deposit';
  const functionNames = plan.flatMap(request => contractFunctionNames[request] ?? []);
  const hasVaultRequest = plan.some(request => vaultRequestKinds.includes(request));

  function getBadgeState(index: number): RequestBadgeState {
    if (!signing) return 'to-sign';
    if (index < signing.answered) return 'answered';
    if (index === signing.answered) return 'open';
    return 'to-sign';
  }

  return (
    <QuantumVaultStepCard
      step={3}
      subtitle={getReviewSubtitle(action, amount)}
      notices={
        flow.error && (
          <QuantumVaultCallout variant="error" data-testid="quantum-vault-error">
            {flow.error}
          </QuantumVaultCallout>
        )
      }
      footer={
        <QuantumVaultFooterActions
          onBack={() => flow.selectStep(2)}
          primaryLabel={`Sign ${formatRequestCount(flow.plan.length)}`}
          isPrimaryDisabled={flow.plan.length === 0 || !flow.canReview}
          isBusy={!!signing}
          onPrimary={() => void flow.signRequests()}
          primaryTestId="quantum-vault-sign"
        />
      }
    >
      <Stack
        gap="space.04"
        p="space.04"
        borderWidth={1}
        borderColor="ink.border-default"
        borderRadius="md"
        data-testid="quantum-vault-summary"
      >
        {action !== 'rotate' && (
          <SummaryRow label="Amount">
            <styled.span textStyle="label.01">{`${amount} STX`}</styled.span>
          </SummaryRow>
        )}
        {isDeposit && (
          <SummaryRow label="Into the vault of">
            <styled.span textStyle="address" wordBreak="break-all">
              {flow.owner}
            </styled.span>
          </SummaryRow>
        )}
        {action === 'withdraw' && recipient && (
          <SummaryRow label="Recipient">
            <styled.span textStyle="address" wordBreak="break-all">
              {recipient}
            </styled.span>
          </SummaryRow>
        )}
        <SummaryRow label="Conditions">
          <styled.p maxWidth="60ch" textStyle="body.02" color="ink.text-secondary">
            {getConditions(action, amount)}
          </styled.p>
        </SummaryRow>
      </Stack>

      <styled.ol
        display="flex"
        flexDirection="column"
        gap="space.04"
        data-testid="quantum-vault-requests"
      >
        {plan.map((request, index) => {
          const { title, line } = quantumVaultContent.requests[request];
          return (
            <styled.li key={request} display="flex" gap="space.03" alignItems="flex-start">
              <styled.span textStyle="label.02" color="ink.text-secondary" minWidth="1.5em">
                {index + 1}
              </styled.span>
              <Stack gap="space.01" flex={1} minWidth={0}>
                <Flex justifyContent="space-between" gap="space.03" alignItems="center">
                  <styled.span textStyle="label.02">{title}</styled.span>
                  <RequestBadge state={getBadgeState(index)} />
                </Flex>
                <styled.span maxWidth="60ch" textStyle="caption.01" color="ink.text-secondary">
                  {line}
                </styled.span>
              </Stack>
            </styled.li>
          );
        })}
      </styled.ol>

      <Accordion.Root
        type="single"
        collapsible
        className={css({
          textStyle: 'label.02',
          '& button[data-state="closed"]': { borderBottom: 'none' },
        })}
      >
        <Accordion.Item value="details">
          <Accordion.Trigger>Details</Accordion.Trigger>
          <Accordion.Content>
            <Box textStyle="caption.01" color="ink.text-secondary">
              <styled.p wordBreak="break-all">
                {`Contract: ${quantumVaultNetworkConfig.contractId}`}
              </styled.p>
              <styled.p>{`Functions: ${functionNames.join(', ')}`}</styled.p>
              <styled.p>Post-condition mode: deny</styled.p>
              {hasVaultRequest && <styled.p>Vault request: stx_signPqVaultAction</styled.p>}
              {amountMicroStx !== null && (
                <styled.p>{`Amount: ${amountMicroStx.toString()} micro-STX`}</styled.p>
              )}
              <styled.p>{`Reads from ${quantumVaultNetworkConfig.apiHost}`}</styled.p>
            </Box>
          </Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    </QuantumVaultStepCard>
  );
}
