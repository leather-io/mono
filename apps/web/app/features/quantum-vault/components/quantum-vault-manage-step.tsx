import { Flex, Grid, Stack, styled } from 'leather-styles/jsx';
import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';
import { makeExplorerTxLink } from '~/utils/external-links';

import {
  Badge,
  type BadgeProps,
  BasicTooltip,
  Button,
  CheckmarkIcon,
  CopyIcon,
  ExternalLinkIcon,
  IconButton,
  InlineIcon,
  useClipboard,
} from '@leather.io/ui';
import { assertUnreachable, truncateMiddle } from '@leather.io/utils';

import {
  type QuantumVaultFlow,
  type VaultActivity,
  type VaultRequestActivity,
} from '../hooks/use-quantum-vault-flow';
import { quantumVaultContent } from '../quantum-vault-content';
import { type VaultTxKind, type VaultTxOutcome } from '../transactions/quantum-vault-tx-status';
import { formatStxAmount } from '../utils/quantum-vault-amount';
import { QuantumVaultCallout } from './quantum-vault-callout';
import { QuantumVaultStepCard } from './quantum-vault-step-card';

interface StatusCopy {
  label: string;
  variant: NonNullable<BadgeProps['variant']>;
  line: string;
}

function getStatusCopy(outcome: VaultTxOutcome): StatusCopy {
  switch (outcome.status) {
    case 'pending':
      return { label: 'Pending', variant: 'info', line: 'Submitted. Not confirmed yet.' };
    case 'confirmed':
      return {
        label: 'Confirmed',
        variant: 'success',
        line: 'Confirmed. The balances above were read again.',
      };
    case 'nothing-sent':
      return {
        label: 'Nothing was sent',
        variant: 'warning',
        line: 'The vault signature was valid, but the vault held less than the amount. No STX moved, and one withdrawal of the key was used.',
      };
    case 'already-used':
      return {
        label: 'Already used',
        variant: 'warning',
        line: 'Another vault signature already used this one-time key, so no STX moved. Withdraw again to sign with the next one.',
      };
    case 'dropped':
      return { label: 'Failed', variant: 'error', line: 'Failed: the network dropped it.' };
    case 'not-found':
      return {
        label: 'Failed',
        variant: 'error',
        line: 'Failed: the API did not find it within two minutes.',
      };
    case 'failed':
      return { label: 'Failed', variant: 'error', line: `Failed: ${outcome.reason}.` };
    default:
      return assertUnreachable(outcome);
  }
}

function getTxTitle(kind: VaultTxKind, amountMicroStx: bigint | null) {
  const amount = amountMicroStx !== null ? formatStxAmount(amountMicroStx) : '';
  switch (kind) {
    case 'register':
      return 'Create vault';
    case 'deposit':
      return `Deposit ${amount} STX`;
    case 'withdraw':
      return `Withdraw ${amount} STX`;
    case 'rotate':
      return 'Replace vault key';
    default:
      return assertUnreachable(kind);
  }
}

const requestCardCopy: Record<
  VaultRequestActivity,
  { title: string; badge: string; line: string }
> = {
  'vault-key': {
    title: 'Post-quantum vault key',
    badge: 'Approved',
    line: 'You approved it in Leather. Leather derived your post-quantum vault key and shared its public key with this page. Nothing went on chain.',
  },
  'vault-key-check': {
    title: 'Post-quantum vault key check',
    badge: 'Approved',
    line: 'You approved it in Leather. Leather shared your post-quantum vault key, and it matches the key your vault stores. Nothing went on chain.',
  },
  'vault-signature': {
    title: 'Post-quantum vault signature',
    badge: 'Signed',
    line: 'You approved it in Leather. Leather signed this with one of the one-time keys of your vault key. It is an LMS signature, which rests on hash functions only. The transaction above carries it.',
  },
};

interface ActivityCardProps {
  title: string;
  badge: React.ReactNode;
  line: string;
  children?: React.ReactNode;
  testId: string;
}

function ActivityCard({ title, badge, line, children, testId }: ActivityCardProps) {
  return (
    <Stack
      gap="space.02"
      p="space.04"
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="md"
      minWidth={0}
      data-testid={testId}
    >
      <Flex justifyContent="space-between" alignItems="center" gap="space.03">
        <styled.span textStyle="label.01">{title}</styled.span>
        {badge}
      </Flex>
      <styled.p maxWidth="60ch" textStyle="caption.01" color="ink.text-secondary">
        {line}
      </styled.p>
      {children}
    </Stack>
  );
}

function TxIdRow({ txId }: { txId: string }) {
  const { onCopy, hasCopied } = useClipboard(txId);
  const href = makeExplorerTxLink(txId, quantumVaultNetworkConfig.stacksNetworkName);
  return (
    <Flex alignItems="center" gap="space.02" minWidth={0}>
      <styled.a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        textStyle="caption.01"
        color="ink.text-primary"
        textDecoration="underline"
        minWidth={0}
      >
        {truncateMiddle(txId, 6)}
        <InlineIcon icon={ExternalLinkIcon} placement="end" tone="subdued" />
      </styled.a>
      <BasicTooltip label={hasCopied ? 'Copied!' : 'Copy transaction id'} side="bottom" asChild>
        <IconButton
          icon={hasCopied ? <CheckmarkIcon variant="small" /> : <CopyIcon variant="small" />}
          aria-label="Copy transaction id"
          onClick={() => void onCopy()}
        />
      </BasicTooltip>
    </Flex>
  );
}

interface ActivityProps {
  activity: VaultActivity;
  outcome: VaultTxOutcome | undefined;
}

function Activity({ activity, outcome }: ActivityProps) {
  if (activity.type === 'request') {
    const copy = requestCardCopy[activity.request];
    return (
      <ActivityCard
        title={copy.title}
        badge={<Badge variant="success" label={copy.badge} />}
        line={copy.line}
        testId={`quantum-vault-activity-${activity.request}`}
      />
    );
  }
  const status = getStatusCopy(outcome ?? { status: 'pending' });
  return (
    <ActivityCard
      title={getTxTitle(activity.kind, activity.amountMicroStx)}
      badge={<Badge variant={status.variant} label={status.label} />}
      line={status.line}
      testId={`quantum-vault-activity-${activity.kind}`}
    >
      {activity.recipient && (
        <styled.span textStyle="caption.01" color="ink.text-secondary" wordBreak="break-all">
          {`To ${activity.recipient}`}
        </styled.span>
      )}
      <TxIdRow txId={activity.txId} />
    </ActivityCard>
  );
}

interface QuantumVaultManageStepProps {
  flow: QuantumVaultFlow;
}

export function QuantumVaultManageStep({ flow }: QuantumVaultManageStepProps) {
  const { availability } = flow;
  const hasVaultedStx = (flow.vaultedMicroStx ?? 0n) > 0n;
  const depositAction = flow.hasVault || flow.hasRegisterSubmitted ? 'deposit' : 'create';

  return (
    <QuantumVaultStepCard step={4} subtitle={quantumVaultContent.stepSubtitles.manage}>
      <Stack gap="space.03" data-testid="quantum-vault-activities">
        {flow.activities.map(activity => (
          <Activity
            key={activity.id}
            activity={activity}
            outcome={
              activity.type === 'transaction' ? flow.txOutcomes.get(activity.txId) : undefined
            }
          />
        ))}
      </Stack>
      <Stack gap="space.03">
        <styled.h3 textStyle="label.01">Next steps</styled.h3>
        {flow.reads.pendingVaultCall.isError && (
          <QuantumVaultCallout variant="error">
            {quantumVaultContent.pendingReadFailedNote}
          </QuantumVaultCallout>
        )}
        {flow.isVaultCallPending && (
          <QuantumVaultCallout variant="info">
            {quantumVaultContent.pendingNote}
          </QuantumVaultCallout>
        )}
        <styled.p maxWidth="60ch" textStyle="body.02" color="ink.text-secondary">
          Deposit more, or take STX out. Your vault and its balance are on chain, so you can also
          come back to this page later and connect the same account.
        </styled.p>
        <Grid gridTemplateColumns={['minmax(0, 1fr)', 'repeat(3, minmax(0, 1fr))']} gap="space.03">
          <Button
            variant="outline"
            fullWidth
            minWidth={0}
            disabled={!availability.withdraw}
            onClick={() => flow.chooseAction('withdraw')}
          >
            Withdraw
          </Button>
          <Button
            variant="outline"
            fullWidth
            minWidth={0}
            disabled={!availability.rotate}
            onClick={() => flow.chooseAction('rotate')}
          >
            Replace vault key
          </Button>
          <Button
            variant="outline"
            fullWidth
            minWidth={0}
            disabled={!availability.deposit}
            onClick={() => flow.chooseAction(depositAction)}
          >
            {hasVaultedStx ? 'Deposit more' : 'Deposit'}
          </Button>
        </Grid>
      </Stack>
    </QuantumVaultStepCard>
  );
}
