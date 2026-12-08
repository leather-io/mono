import { z } from 'zod';

import {
  type JourneyBridgeStatus,
  activeBridgeReceipt,
  bridgeStatus,
  isBridgeAttentionJourney,
} from './journey-bridge';
import type { JourneyFeeSpeed } from './journey-types';

export type JourneyKind = 'connect' | 'message' | 'proposal' | 'sign' | 'transaction' | 'broadcast';
export type JourneySigner = 'software' | 'ledger';
type JourneyStage =
  | 'ready'
  | 'review'
  | 'device'
  | 'signed'
  | 'pending'
  | 'confirmed'
  | 'failed'
  | 'rejected';

type JourneyActionType = JourneyEvent['type'] | 'credit-sbtc' | 'fail' | 'confirm';

interface JourneyLogEntry {
  id: string;
  type: JourneyActionType;
  label: string;
  at: number;
}

export interface JourneyTransaction {
  requestId: string;
  stepIndex: number;
  status: 'pending' | 'confirmed' | 'failed';
  feePaid: boolean;
  feeSpeed?: JourneyFeeSpeed;
  amounts: Record<string, string>;
  signer?: JourneySigner;
  bridgeStatus?: JourneyBridgeStatus;
}

export interface JourneyRun {
  id: string;
  journeyId: string;
  stepIndex: number;
  stage: JourneyStage;
  connected: boolean;
  signer: JourneySigner;
  revision: number;
  events: JourneyLogEntry[];
  completedSteps: number[];
  startedAt: number;
  amounts: Record<string, string>;
  transactions: JourneyTransaction[];
  requestId?: string;
  requestKind?: JourneyKind;
  feePaid?: boolean;
  feeSpeed?: JourneyFeeSpeed;
}

interface JourneyEventContext {
  runId: string;
  revision: number;
  at: number;
}

interface JourneyRequestEvent extends JourneyEventContext {
  type: 'request';
  requestId: string;
  kind: JourneyKind;
}

interface JourneyRequestAction extends JourneyEventContext {
  type: 'approve' | 'device-approved' | 'reject' | 'continue' | 'retry-bridge-notification';
  requestId: string;
}

interface JourneyFeeEvent extends JourneyEventContext {
  type: 'select-fee';
  requestId: string;
  speed: JourneyFeeSpeed;
}

interface JourneyAccountEvent extends JourneyEventContext {
  type: 'select-account';
  requestId: string;
  signer: JourneySigner;
}

interface JourneyConfigureEvent extends JourneyEventContext {
  type: 'configure';
  signer?: JourneySigner;
  amount?: { stepId: string; value: string };
}

export type JourneyEvent =
  | JourneyRequestEvent
  | JourneyRequestAction
  | JourneyFeeEvent
  | JourneyAccountEvent
  | JourneyConfigureEvent;

interface CreateJourneyRunOptions {
  id: string;
  journeyId: string;
  signer: JourneySigner;
  startedAt: number;
}

export function createJourneyRun({
  id,
  journeyId,
  signer,
  startedAt,
}: CreateJourneyRunOptions): JourneyRun {
  return {
    id,
    journeyId,
    signer,
    startedAt,
    stepIndex: 0,
    stage: 'ready',
    connected: false,
    revision: 0,
    events: [],
    completedSteps: [],
    amounts: {},
    transactions: [],
  };
}

function recordTransition(
  run: JourneyRun,
  event: JourneyEvent,
  changes: Partial<JourneyRun>,
  label: string
): JourneyRun {
  const revision = run.revision + 1;
  return {
    ...run,
    ...changes,
    revision,
    events: [
      ...run.events,
      { id: `${run.id}:${revision}:${event.type}`, type: event.type, label, at: event.at },
    ],
  };
}

function settleApproval(run: JourneyRun, event: JourneyEvent): JourneyRun {
  if (run.requestKind === 'connect') {
    return recordTransition(
      run,
      event,
      { stage: 'confirmed', connected: true },
      'Connected to app'
    );
  }
  if (run.requestKind === 'transaction' || run.requestKind === 'broadcast') {
    if (!run.requestId) return run;
    const transaction: JourneyTransaction = {
      requestId: run.requestId,
      stepIndex: run.stepIndex,
      status: 'pending',
      feePaid: false,
      feeSpeed: run.feeSpeed,
      amounts: { ...run.amounts },
      signer: run.signer,
      ...(isBridgeAttentionJourney(run.journeyId) ? { bridgeStatus: 'notification-failed' } : {}),
    };
    return recordTransition(
      run,
      event,
      { stage: 'pending', transactions: [...run.transactions, transaction] },
      transaction.bridgeStatus
        ? 'Bitcoin deposit submitted; bridge notification failed'
        : 'Transaction submitted'
    );
  }
  if (run.requestKind === 'proposal') {
    return recordTransition(
      run,
      event,
      { stage: 'signed' },
      'Proposal signed; funds have not moved'
    );
  }
  return recordTransition(run, event, { stage: 'signed' }, 'Signature returned; nothing broadcast');
}

export function reduceJourneyRun(run: JourneyRun, event: JourneyEvent): JourneyRun {
  if (event.runId !== run.id || event.revision !== run.revision || !Number.isFinite(event.at))
    return run;
  if (event.type === 'configure') {
    if (run.stage !== 'ready' && run.stage !== 'rejected' && run.stage !== 'failed') return run;
    const signer = run.connected ? undefined : event.signer;
    if (!signer && !event.amount) return run;
    const amounts = event.amount
      ? { ...run.amounts, [event.amount.stepId]: event.amount.value }
      : run.amounts;
    return recordTransition(
      run,
      event,
      { signer: signer ?? run.signer, amounts },
      'Demo settings updated'
    );
  }
  if (event.type === 'request') {
    if (run.stage !== 'ready' && run.stage !== 'rejected' && run.stage !== 'failed') return run;
    if (
      !event.requestId ||
      run.transactions.some(transaction => transaction.requestId === event.requestId)
    )
      return run;
    return recordTransition(
      run,
      event,
      {
        stage: 'review',
        requestId: event.requestId,
        requestKind: event.kind,
        feePaid: false,
      },
      'Wallet review opened'
    );
  }
  if (!run.requestId || event.requestId !== run.requestId) return run;
  if (event.type === 'select-account') {
    if (
      run.stage !== 'review' ||
      run.requestKind !== 'connect' ||
      run.connected ||
      run.signer === event.signer
    )
      return run;
    return recordTransition(run, event, { signer: event.signer }, 'Connection account updated');
  }
  if (event.type === 'select-fee') {
    if (run.stage !== 'review' || run.requestKind !== 'transaction' || run.feeSpeed === event.speed)
      return run;
    return recordTransition(run, event, { feeSpeed: event.speed }, 'Network fee updated');
  }
  if (event.type === 'approve') {
    if (run.stage !== 'review') return run;
    if (run.signer === 'ledger' && run.requestKind !== 'broadcast' && run.requestKind !== 'connect')
      return recordTransition(run, event, { stage: 'device' }, 'Waiting for Ledger approval');
    return settleApproval(run, event);
  }
  if (event.type === 'device-approved') {
    if (run.stage !== 'device') return run;
    return settleApproval(run, event);
  }
  if (event.type === 'reject') {
    if (run.stage !== 'review' && run.stage !== 'device') return run;
    return recordTransition(
      run,
      event,
      { stage: 'rejected', feePaid: false },
      'Request rejected; no fee paid'
    );
  }
  const bridgeReceipt = activeBridgeReceipt(run);
  if (event.type === 'retry-bridge-notification') {
    if (!bridgeReceipt || bridgeStatus(bridgeReceipt) !== 'notification-failed') return run;
    const transactions = run.transactions.map(transaction =>
      transaction.requestId === bridgeReceipt.requestId
        ? ({ ...transaction, bridgeStatus: 'notified' } satisfies JourneyTransaction)
        : transaction
    );
    return recordTransition(run, event, { transactions }, 'Bridge notification retried');
  }
  if (run.stage !== 'confirmed' && run.stage !== 'signed' && run.stage !== 'pending') return run;
  if (bridgeReceipt && bridgeStatus(bridgeReceipt) === 'notification-failed') return run;
  const completedSteps = run.completedSteps.includes(run.stepIndex)
    ? run.completedSteps
    : [...run.completedSteps, run.stepIndex];
  return recordTransition(
    run,
    event,
    {
      stage: 'ready',
      stepIndex: run.stepIndex + 1,
      completedSteps,
      requestId: undefined,
      requestKind: undefined,
      feePaid: undefined,
      feeSpeed: undefined,
    },
    'Next step started'
  );
}

const nonNegativeIntegerSchema = z.number().int().nonnegative();
const feeSpeedSchema = z.enum(['slow', 'standard', 'fast']);
const signerSchema = z.enum(['software', 'ledger']);
const amountsSchema = z.record(z.string(), z.string());

const journeyKindSchema = z.enum([
  'connect',
  'message',
  'proposal',
  'sign',
  'transaction',
  'broadcast',
]);

const journeyStageSchema = z.enum([
  'ready',
  'review',
  'device',
  'signed',
  'pending',
  'confirmed',
  'failed',
  'rejected',
]);

const journeyLogEntrySchema = z.object({
  id: z.string(),
  type: z.enum([
    'configure',
    'select-fee',
    'select-account',
    'request',
    'approve',
    'device-approved',
    'reject',
    'confirm',
    'fail',
    'continue',
    'retry-bridge-notification',
    'credit-sbtc',
  ]),
  label: z.string(),
  at: z.number(),
});

const journeyTransactionSchema = z.object({
  requestId: z.string().min(1),
  stepIndex: nonNegativeIntegerSchema,
  status: z.enum(['pending', 'confirmed', 'failed']),
  feePaid: z.boolean(),
  feeSpeed: feeSpeedSchema.optional(),
  signer: signerSchema.optional(),
  bridgeStatus: z.enum(['notification-failed', 'notified', 'credited']).optional(),
  amounts: amountsSchema,
});

const journeyRunSchema = z
  .object({
    id: z.string().min(1),
    journeyId: z.string().min(1),
    stepIndex: nonNegativeIntegerSchema,
    stage: journeyStageSchema,
    connected: z.boolean(),
    signer: signerSchema,
    revision: nonNegativeIntegerSchema,
    startedAt: z.number(),
    events: z.array(journeyLogEntrySchema),
    transactions: z.array(journeyTransactionSchema),
    completedSteps: z.array(nonNegativeIntegerSchema),
    amounts: amountsSchema,
    feePaid: z.boolean().optional(),
    feeSpeed: feeSpeedSchema.optional(),
    requestId: z.string().optional(),
    requestKind: journeyKindSchema.optional(),
  })
  .refine(run =>
    run.stage === 'ready'
      ? run.requestId === undefined && run.requestKind === undefined
      : run.requestId !== undefined && run.requestId.length > 0 && run.requestKind !== undefined
  );

export function parseJourneyRun(value: unknown): JourneyRun | undefined {
  const result = journeyRunSchema.safeParse(value);
  return result.success ? result.data : undefined;
}

export function isJourneyRun(value: unknown) {
  return journeyRunSchema.safeParse(value).success;
}
