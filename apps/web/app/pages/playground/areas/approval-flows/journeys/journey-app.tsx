import { type ReactNode, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { isValidBitcoinAddress } from '@leather.io/bitcoin';
import { isValidStacksAddress } from '@leather.io/stacks';
import { Button } from '@leather.io/ui';

import { handshakeDirection } from '../directions/handshake-direction';
import { ApprovalDirectionProvider } from '../pattern/approval-direction';
import { truncateMiddle } from '../pattern/approval-format';
import { ApprovalLedgerDevice } from '../pattern/approval-ledger-device';
import { ApprovalLedgerSheet } from '../pattern/approval-ledger-sheet';
import motion from '../pattern/approval-motion.module.css';
import { ApprovalOptionsProvider } from '../pattern/approval-options';
import { approvalContentInsetStyle } from '../pattern/approval-spacing';
import { activeBridgeReceipt, bridgeStatus } from './journey-bridge';
import { JourneyBridgeProgress } from './journey-bridge-progress';
import { JourneyFlowPicker, JourneyFlowRail } from './journey-flow-rail';
import { journeyHandoff, journeySubmissionFeedback } from './journey-handoff';
import { prototypeUrl, testerUrl } from './journey-navigation';
import { JourneyReference } from './journey-reference';
import { JourneySourceContext, journeySourceActionLabel } from './journey-source-context';
import { type JourneyEvent, type JourneyRun, reduceJourneyRun } from './journey-state';
import { exportJourney, startJourney, useJourneyRun } from './journey-store';
import {
  JourneyConnectionFeedback,
  JourneySubmissionFeedback,
} from './journey-submission-feedback';
import type { JourneyDefinition, JourneyFeeSpeed, JourneyStep } from './journey-types';
import { JourneyWalletBrowser } from './journey-wallet-browser';
import { JourneyWalletPopover } from './journey-wallet-popover';
import { JourneyApprovalView, JourneyWalletReceipt, journeyAccount } from './journey-wallet-views';
import { effectiveStep, journeyBalances, resolveJourney } from './journey-world';

type JourneyDispatch = (event: JourneyEvent) => void;

interface JourneyButtonProps {
  children: ReactNode;
  onClick(): void;
  isDisabled?: boolean;
}

function JourneyButton({ children, onClick, isDisabled }: JourneyButtonProps) {
  return (
    <Button variant="outline" size="sm" onClick={onClick} disabled={isDisabled}>
      {children}
    </Button>
  );
}

function journeyUrl(run: JourneyRun, openSend = false) {
  const params = new URLSearchParams(prototypeUrl(window.location.search, run.journeyId, run.id));
  if (openSend) params.set('send', '1');
  return `${window.location.pathname}?${params.toString()}`;
}

interface JourneyControlProps {
  run: JourneyRun;
  dispatch: JourneyDispatch;
}

function requestAction(
  run: JourneyRun,
  dispatch: JourneyDispatch,
  type: 'approve' | 'device-approved' | 'reject' | 'continue' | 'retry-bridge-notification'
) {
  if (!run.requestId) return;
  dispatch({
    type,
    runId: run.id,
    revision: run.revision,
    requestId: run.requestId,
    at: Date.now(),
  });
}

interface WalletSurfaceProps extends JourneyControlProps {
  definition: JourneyDefinition;
  step: JourneyStep;
  onBack(): void;
}

interface JourneyWalletSurfaceProps extends WalletSurfaceProps {
  feedback?: ReturnType<typeof journeySubmissionFeedback>;
  isRefreshing?: boolean;
  showReceipt?: boolean;
}

function JourneyWalletSurface({
  run,
  dispatch,
  definition,
  step,
  onBack,
  feedback,
  isRefreshing,
  showReceipt,
}: JourneyWalletSurfaceProps) {
  function onReject() {
    requestAction(run, dispatch, 'reject');
  }
  function onAccountChange(signer: JourneyRun['signer']) {
    if (!run.requestId) return;
    dispatch({
      type: 'select-account',
      requestId: run.requestId,
      runId: run.id,
      revision: run.revision,
      at: Date.now(),
      signer,
    });
  }

  function onFeeChange(speed: JourneyFeeSpeed) {
    if (!run.requestId) return;
    dispatch({
      type: 'select-fee',
      requestId: run.requestId,
      runId: run.id,
      revision: run.revision,
      at: Date.now(),
      speed,
    });
  }
  const receipt = activeBridgeReceipt(run);
  const status = receipt ? bridgeStatus(receipt) : undefined;
  const bridge = receipt
    ? {
        receipt,
        onRetry: () => requestAction(run, dispatch, 'retry-bridge-notification'),
      }
    : undefined;
  const feedbackTone = isRefreshing ? 'waiting' : 'success';
  const tone = status === 'notification-failed' ? 'warning' : feedbackTone;
  const connected = Boolean(feedback && run.stage === 'confirmed' && step.kind === 'connect');
  if (run.stage === 'review' || run.stage === 'device' || feedback) {
    return (
      <Box height="100%" position="relative">
        <Box
          height="100%"
          className={connected ? motion.connectionReview : undefined}
          inert={run.stage === 'device' || Boolean(feedback)}
        >
          <JourneyApprovalView
            key={run.requestId}
            definition={definition}
            step={step}
            signer={run.signer}
            onApprove={() => requestAction(run, dispatch, 'approve')}
            onReject={onReject}
            onAccountChange={run.stage === 'review' && !run.connected ? onAccountChange : undefined}
            onFeeChange={run.stage === 'review' ? onFeeChange : undefined}
            feeBalances={journeyBalances(definition, run)}
          />
        </Box>
        {connected && (
          <JourneyConnectionFeedback
            origin={definition.origin}
            account={journeyAccount(definition, step, run.signer)}
          />
        )}
        {feedback && !connected && (
          <JourneySubmissionFeedback
            {...feedback}
            tone={tone}
            progress={bridge && <JourneyBridgeProgress {...bridge} />}
            inline={isRefreshing}
          />
        )}
        {run.stage === 'device' && (
          <ApprovalDirectionProvider direction={handshakeDirection}>
            <ApprovalOptionsProvider isSolo>
              <ApprovalLedgerSheet
                title="Check your Ledger"
                description="Simulated Ledger signing. No device is connected."
                isInteractive
                onDismiss={onReject}
              >
                <Stack
                  width="100%"
                  minHeight="0"
                  gap="space.04"
                  py="space.05"
                  style={approvalContentInsetStyle}
                  justifyContent="space-between"
                >
                  <ApprovalLedgerDevice stage="device" />
                  <Stack gap="space.03">
                    <styled.p textStyle="caption.01" color="ink.text-subdued">
                      Demo device · simulate the decision you would make on your Ledger.
                    </styled.p>
                    <Button onClick={() => requestAction(run, dispatch, 'device-approved')}>
                      Approve on demo device
                    </Button>
                    <JourneyButton onClick={onReject}>Reject on demo device</JourneyButton>
                  </Stack>
                </Stack>
              </ApprovalLedgerSheet>
            </ApprovalOptionsProvider>
          </ApprovalDirectionProvider>
        )}
      </Box>
    );
  }
  if (
    showReceipt &&
    (run.stage === 'pending' || run.stage === 'confirmed' || run.stage === 'failed')
  ) {
    return (
      <JourneyWalletReceipt
        definition={definition}
        step={step}
        signer={run.signer}
        failed={run.stage === 'failed'}
        feePaid={run.feePaid}
        onBack={onBack}
      />
    );
  }
  const outcome =
    run.stage === 'signed' || run.stage === 'pending' || run.stage === 'confirmed'
      ? journeySubmissionFeedback(run.stage, step, 'dismiss', status)
      : undefined;
  const isRejected = run.stage === 'rejected';
  const fallbackLabel = isRejected ? 'Request canceled' : 'Ready for the next request';
  const fallbackDetail = isRejected
    ? 'Nothing was signed or sent. No fee was paid. You can try again from the app.'
    : 'Return to the app to continue this journey.';
  const outcomeLabel =
    run.stage === 'failed' ? 'Submission failed' : (outcome?.label ?? fallbackLabel);
  const outcomeDetail =
    run.stage === 'failed' ? 'You can retry from the app.' : (outcome?.detail ?? fallbackDetail);
  return (
    <Stack
      height="100%"
      justifyContent="center"
      alignItems="center"
      gap="space.05"
      p="space.06"
      textAlign="center"
    >
      <styled.h2 textStyle="heading.04">{outcomeLabel}</styled.h2>
      <styled.p textStyle="body.02" color="ink.text-subdued">
        {outcomeDetail}
      </styled.p>
      <JourneyButton onClick={onBack}>Back to app</JourneyButton>
    </Stack>
  );
}

function StageMessage({ run, step }: { run: JourneyRun; step: JourneyStep }) {
  const messages = {
    ready: 'Ready when you are',
    review: 'Review the request in Leather',
    device: 'Waiting for your Ledger',
    signed: 'Signature received · nothing broadcast',
    pending: 'Submitted',
    confirmed: step.kind === 'connect' ? 'Wallet connected' : 'Submitted',
    failed: run.feePaid
      ? 'The call failed · only the fee was paid'
      : 'Submission failed · no fee paid',
    rejected: 'Canceled in Leather · nothing sent',
  };
  const bridgeReceipt = activeBridgeReceipt(run);
  const bridgeMessage =
    bridgeReceipt && bridgeStatus(bridgeReceipt) === 'notification-failed'
      ? 'Bridge notification failed'
      : undefined;
  return (
    <styled.p
      role="status"
      textStyle="label.02"
      color={run.stage === 'failed' ? 'red.action-primary-default' : 'ink.text-primary'}
    >
      {bridgeMessage ?? messages[run.stage]}
    </styled.p>
  );
}

interface JourneySiteProps extends JourneyControlProps {
  definition: JourneyDefinition;
  step: JourneyStep;
  participant: boolean;
  controlsOpen: boolean;
  onHideControls(): void;
  onStart(id: string, signer?: JourneyRun['signer']): void;
}

function JourneySite({
  run,
  dispatch,
  definition,
  step,
  participant,
  controlsOpen,
  onHideControls,
  onStart,
}: JourneySiteProps) {
  const isWalletSend = definition.id === 'internal-send';
  const [walletVisible, setWalletVisible] = useState(false);
  const [walletBrowsing, setWalletBrowsing] = useState(false);
  const [walletPlatform, setWalletPlatform] = useState<'extension' | 'mobile'>(
    new URLSearchParams(window.location.search).get('platform') === 'mobile'
      ? 'mobile'
      : 'extension'
  );
  const [completedHandoff, setCompletedHandoff] = useState<string>();
  const [dismissedReceipt, setDismissedReceipt] = useState<string>();

  const [amount, setAmount] = useState(
    (run.amounts[step.id] ?? step.movements[0]?.amount ?? '').replaceAll(',', '')
  );
  const connection = definition.steps.find(item => item.kind === 'connect');
  const connectedAccount =
    run.connected && connection ? journeyAccount(definition, connection, run.signer) : undefined;
  const canRequest = run.stage === 'ready' || run.stage === 'rejected' || run.stage === 'failed';
  const isFinished = run.stepIndex >= definition.steps.length;
  const isSettled = run.stage === 'confirmed' || run.stage === 'signed' || run.stage === 'pending';
  const { destination, delay } = journeyHandoff(definition, step);
  const submittedRequestId = isSettled ? run.requestId : undefined;
  const isBridgeAttention = destination === 'bridge-attention';
  const isHandingOff = Boolean(
    submittedRequestId &&
      completedHandoff !== submittedRequestId &&
      (!isBridgeAttention || walletVisible)
  );
  const bridgeReceipt = activeBridgeReceipt(run);
  const bridgePhase = bridgeReceipt ? bridgeStatus(bridgeReceipt) : undefined;
  const feedback =
    isHandingOff && (delay > 0 || isBridgeAttention)
      ? journeySubmissionFeedback(run.stage, step, destination, bridgePhase)
      : undefined;
  const walletReceiptId = run.stage === 'failed' ? run.requestId : submittedRequestId;
  const showWalletReceipt =
    isWalletSend &&
    walletReceiptId !== undefined &&
    walletReceiptId !== dismissedReceipt &&
    destination === 'wallet-receipt';
  const balances = journeyBalances(definition, run);
  const firstMovement = step.movements[0];
  const amountEditable =
    firstMovement?.direction === 'out' &&
    step.kind !== 'sign' &&
    step.kind !== 'broadcast' &&
    definition.id !== 'bns-register';
  const recipientValid =
    step.recipient === undefined ||
    (step.chain === 'bitcoin'
      ? isValidBitcoinAddress(step.recipient)
      : isValidStacksAddress(step.recipient));
  const nameValid = step.name === undefined || /^[a-z0-9-]{3,37}\.btc$/.test(step.name);
  const available = balances.find(item => item.symbol === firstMovement?.symbol);
  const needed =
    Number((firstMovement?.amount ?? '0').replaceAll(',', '')) +
    (step.fee?.symbol === firstMovement?.symbol ? Number(step.fee?.amount) : 0);
  const insufficientBalance =
    firstMovement?.direction === 'out' &&
    available !== undefined &&
    needed > Number(available.amount.replaceAll(',', ''));

  useEffect(() => {
    if (!submittedRequestId || !isHandingOff || destination === 'bridge-attention') return;

    function finishHandoff() {
      setCompletedHandoff(submittedRequestId);
      if (destination === 'dismiss') setWalletVisible(false);
    }

    if (delay === 0) {
      finishHandoff();
      return;
    }
    const timeout = window.setTimeout(finishHandoff, delay);
    return () => window.clearTimeout(timeout);
  }, [submittedRequestId, isHandingOff, destination, delay]);

  function openWallet() {
    setWalletVisible(true);
  }

  function closeWallet() {
    if (isBridgeAttention && submittedRequestId) setCompletedHandoff(submittedRequestId);
    if (!walletBrowsing && (run.stage === 'review' || run.stage === 'device'))
      requestAction(run, dispatch, 'reject');
    setWalletVisible(false);
    setWalletBrowsing(false);
  }

  function openWalletBrowser() {
    if (isBridgeAttention) setCompletedHandoff(submittedRequestId);
    setWalletBrowsing(true);
    setWalletVisible(false);
  }

  function request() {
    dispatch({
      type: 'request',
      runId: run.id,
      revision: run.revision,
      at: Date.now(),
      requestId: crypto.randomUUID(),
      kind: step.kind,
    });
    setWalletBrowsing(false);
    openWallet();
  }

  function reviewWalletSend(draft: { amount: string; recipient: string }) {
    const amountEvent: JourneyEvent = {
      type: 'configure',
      runId: run.id,
      revision: run.revision,
      at: Date.now(),
      amount: { stepId: step.id, value: draft.amount },
    };
    dispatch(amountEvent);
    const configured = reduceJourneyRun(run, amountEvent);
    const recipientEvent: JourneyEvent = {
      type: 'configure',
      runId: run.id,
      revision: configured.revision,
      at: Date.now(),
      amount: { stepId: 'field:recipient', value: draft.recipient },
    };
    dispatch(recipientEvent);
    const ready = reduceJourneyRun(configured, recipientEvent);
    dispatch({
      type: 'request',
      runId: run.id,
      revision: ready.revision,
      at: Date.now(),
      requestId: crypto.randomUUID(),
      kind: step.kind,
    });
  }

  function changeAmount(value: string) {
    const normalized = value.replaceAll(',', '');
    setAmount(normalized);
    if (/^\d+(\.\d{0,8})?$/.test(normalized) && Number(normalized) > 0) {
      dispatch({
        type: 'configure',
        runId: run.id,
        revision: run.revision,
        at: Date.now(),
        amount: { stepId: step.id, value: normalized },
      });
    }
  }

  function continueJourney() {
    requestAction(run, dispatch, 'continue');
    setWalletVisible(false);
  }

  const showWallet = walletVisible || walletBrowsing;
  return (
    <Stack
      data-journey-stage={run.stage}
      data-journey-complete={isFinished}
      data-journey-step={run.stepIndex}
      minHeight={participant ? '100dvh' : undefined}
      flex="1"
      bg="ink.background-secondary"
      color="ink.text-primary"
      gap="0"
    >
      {!isWalletSend && (
        <Flex
          as="header"
          alignItems="center"
          justifyContent="space-between"
          gap="space.03"
          flexWrap="wrap"
          px={{ base: 'space.05', md: 'space.08' }}
          py="space.04"
          bg="ink.background-primary"
          borderBottomWidth={1}
          borderColor="ink.border-default"
        >
          <Stack gap="space.01">
            <styled.span textStyle="label.02">{definition.appName}</styled.span>
            <styled.span textStyle="caption.02" color="ink.text-subdued">
              Demo experience · no real funds
            </styled.span>
          </Stack>
          <Flex gap="space.03" alignItems="center" flexWrap="wrap">
            <JourneyButton onClick={() => openWalletBrowser()}>Open Leather wallet</JourneyButton>
            {connectedAccount && (
              <styled.span textStyle="caption.01" title={connectedAccount.address}>
                {connectedAccount.name} · {run.signer === 'ledger' ? 'Ledger' : 'software'} ·{' '}
                {truncateMiddle(connectedAccount.address, 4)}
              </styled.span>
            )}
          </Flex>
        </Flex>
      )}
      {controlsOpen && !participant && (
        <Stack
          as="aside"
          aria-label="Review controls"
          gap="space.04"
          bg="ink.background-primary"
          borderBottomWidth={1}
          borderColor="ink.border-default"
          p="space.05"
        >
          <Flex gap="space.04" flexWrap="wrap" alignItems="center">
            <JourneyButton onClick={() => onStart(run.journeyId)}>Restart</JourneyButton>
            <JourneyButton onClick={onHideControls}>Hide controls</JourneyButton>
            <JourneyButton onClick={() => exportJourney(run)}>Export session</JourneyButton>
            <styled.label textStyle="caption.01">
              Wallet context{' '}
              <styled.select
                aria-label="Wallet context"
                value={walletPlatform}
                onChange={event => {
                  if (event.target.value !== 'extension' && event.target.value !== 'mobile') return;
                  setWalletPlatform(event.target.value);
                  const url = new URL(window.location.href);
                  url.searchParams.set('platform', event.target.value);
                  window.history.replaceState(window.history.state, '', url);
                }}
                borderWidth={1}
                borderColor="ink.border-default"
                p="space.02"
              >
                <option value="extension">Extension</option>
                <option value="mobile">Mobile navigation preview</option>
              </styled.select>
            </styled.label>
            {canRequest && !run.connected && (
              <styled.label textStyle="caption.01">
                Signing account{' '}
                <styled.select
                  aria-label="Signing account"
                  value={run.signer}
                  onChange={event => {
                    if (event.target.value === 'ledger' || event.target.value === 'software')
                      dispatch({
                        type: 'configure',
                        runId: run.id,
                        revision: run.revision,
                        at: Date.now(),
                        signer: event.target.value,
                      });
                  }}
                  display="block"
                  width="100%"
                  borderWidth={1}
                  borderColor="ink.border-default"
                  p="space.03"
                  mt="space.02"
                >
                  <option value="software">Account 1 · software</option>
                  <option value="ledger">Account 2 · Ledger</option>
                </styled.select>
              </styled.label>
            )}
            <styled.a
              href={testerUrl(window.location.search, run.journeyId)}
              target="_blank"
              rel="noreferrer"
              textStyle="caption.01"
              textDecoration="underline"
            >
              Open tester view ↗
            </styled.a>
            <styled.p textStyle="caption.02" color="ink.text-subdued">
              Tester view starts fresh in a new tab, without review controls.
            </styled.p>
          </Flex>
          <styled.p textStyle="caption.01" color="ink.text-subdued">
            Illustrative fixtures, not live app requests. Catalog and journeys use the same approval
            and outcome views. Session export contains demo actions and states; it is not a screen
            recording.
          </styled.p>
          <styled.details>
            <styled.summary textStyle="caption.01" cursor="pointer">
              Compare with current wallet reference
            </styled.summary>
            <Box mt="space.04">
              <JourneyReference step={step} />
            </Box>
          </styled.details>
        </Stack>
      )}
      {isWalletSend ? (
        <Stack alignItems="center" p={{ base: 'space.03', md: 'space.07' }} gap="space.04">
          <Box
            width="100%"
            maxWidth="390px"
            height="min(756px, calc(100dvh - 100px))"
            minHeight="540px"
            bg="ink.background-primary"
            borderWidth={1}
            borderColor="ink.border-default"
            borderRadius="lg"
            overflow="hidden"
          >
            {run.stage === 'review' || run.stage === 'device' || showWalletReceipt ? (
              <JourneyWalletSurface
                run={run}
                dispatch={dispatch}
                definition={definition}
                step={step}
                feedback={feedback}
                isRefreshing={delay > 0}
                showReceipt
                onBack={() => {
                  if (showWalletReceipt) {
                    setDismissedReceipt(walletReceiptId);
                    if (run.stage !== 'failed') continueJourney();
                  } else {
                    requestAction(run, dispatch, 'reject');
                  }
                }}
              />
            ) : (
              <JourneyWalletBrowser
                key={
                  run.stage === 'pending' || run.stage === 'confirmed' || run.stage === 'failed'
                    ? 'receipt'
                    : 'home'
                }
                definition={definition}
                run={run}
                platform={walletPlatform}
                initialScreen={
                  new URLSearchParams(window.location.search).get('send') === '1' &&
                  canRequest &&
                  run.transactions.length === 0
                    ? 'send'
                    : 'home'
                }
                onChooseSendAsset={canRequest ? id => onStart(id, run.signer) : undefined}
                onReviewSend={canRequest ? reviewWalletSend : undefined}
              />
            )}
          </Box>
        </Stack>
      ) : (
        <JourneySourceContext definition={definition} run={run} step={step}>
          <Stack gap="space.06" minWidth="0">
            <Stack
              bg="ink.background-primary"
              borderWidth={1}
              borderColor="ink.border-default"
              borderRadius="lg"
              p={{ base: 'space.05', md: 'space.07' }}
              gap="space.05"
            >
              <styled.h2 textStyle="heading.04">
                {isFinished ? 'You’re all set' : step.title}
              </styled.h2>
              {isFinished ? (
                <styled.p role="status" textStyle="label.02">
                  Journey complete
                </styled.p>
              ) : (
                run.stage !== 'ready' && <StageMessage run={run} step={step} />
              )}
              {!isFinished && canRequest && (
                <Stack gap="space.04">
                  {step.recipient !== undefined && (
                    <styled.label textStyle="label.03">
                      Recipient
                      <styled.input
                        aria-label="Recipient"
                        value={step.recipient}
                        onChange={event =>
                          dispatch({
                            type: 'configure',
                            runId: run.id,
                            revision: run.revision,
                            at: Date.now(),
                            amount: { stepId: 'field:recipient', value: event.target.value },
                          })
                        }
                        display="block"
                        width="100%"
                        borderWidth={1}
                        borderColor="ink.border-default"
                        p="space.03"
                        mt="space.02"
                      />
                      {!recipientValid && (
                        <styled.span
                          role="alert"
                          color="red.action-primary-default"
                          textStyle="caption.01"
                        >
                          Enter a valid {step.chain === 'bitcoin' ? 'Bitcoin' : 'Stacks'} address.
                        </styled.span>
                      )}
                    </styled.label>
                  )}
                  {step.name !== undefined && (
                    <styled.label textStyle="label.03">
                      Name
                      <styled.input
                        aria-label="BNS name"
                        value={step.name}
                        readOnly={step.id === 'register'}
                        onChange={event =>
                          dispatch({
                            type: 'configure',
                            runId: run.id,
                            revision: run.revision,
                            at: Date.now(),
                            amount: {
                              stepId: 'field:name',
                              value: event.target.value.toLowerCase(),
                            },
                          })
                        }
                        display="block"
                        width="100%"
                        borderWidth={1}
                        borderColor="ink.border-default"
                        p="space.03"
                        mt="space.02"
                      />
                      {!nameValid && (
                        <styled.span
                          role="alert"
                          color="red.action-primary-default"
                          textStyle="caption.01"
                        >
                          Use a demo name such as fab-demo.btc.
                        </styled.span>
                      )}
                    </styled.label>
                  )}
                  {step.movements.length > 0 && (
                    <styled.label textStyle="label.03">
                      Amount ({step.movements[0]?.symbol})
                      <styled.input
                        aria-label="Amount"
                        inputMode="decimal"
                        readOnly={!amountEditable}
                        value={amount}
                        onChange={event => changeAmount(event.target.value)}
                        display="block"
                        width="100%"
                        borderWidth={1}
                        borderColor="ink.border-default"
                        borderRadius="sm"
                        p="space.04"
                        mt="space.02"
                        textStyle="heading.04"
                      />
                    </styled.label>
                  )}
                  {insufficientBalance && (
                    <styled.p
                      role="alert"
                      textStyle="caption.01"
                      color="red.action-primary-default"
                    >
                      Not enough {firstMovement?.symbol} in the demo portfolio.
                    </styled.p>
                  )}
                  <Button
                    data-journey-request=""
                    size="lg"
                    fullWidth
                    onClick={request}
                    disabled={
                      !recipientValid ||
                      !nameValid ||
                      insufficientBalance ||
                      (step.movements.length > 0 &&
                        (!/^\d+(\.\d{0,8})?$/.test(amount.replaceAll(',', '')) ||
                          Number(amount.replaceAll(',', '')) <= 0))
                    }
                  >
                    {journeySourceActionLabel(definition, step)}
                  </Button>
                </Stack>
              )}
              {(run.stage === 'review' || run.stage === 'device') && (
                <Stack gap="space.03">
                  <styled.p textStyle="body.02">
                    Review the request in Leather. Canceling leaves this page ready to try again.
                  </styled.p>
                  <JourneyButton onClick={openWallet}>Open Leather</JourneyButton>
                </Stack>
              )}
              {bridgeReceipt && (
                <JourneyBridgeProgress
                  receipt={bridgeReceipt}
                  onRetry={() => requestAction(run, dispatch, 'retry-bridge-notification')}
                />
              )}
              {isSettled &&
                !isFinished &&
                !isHandingOff &&
                (!bridgeReceipt || bridgePhase !== 'notification-failed') && (
                  <Stack gap="space.03">
                    <styled.p textStyle="body.02">
                      {step.kind === 'connect'
                        ? 'You can now continue in the app. Spending still needs a separate approval.'
                        : step.note}
                    </styled.p>
                    <Button data-journey-request="" onClick={continueJourney}>
                      {run.stepIndex + 1 < definition.steps.length
                        ? `Continue: ${definition.steps[run.stepIndex + 1]?.title}`
                        : 'Finish journey'}
                    </Button>
                  </Stack>
                )}
              {isFinished && (
                <JourneyButton onClick={() => onStart(run.journeyId)}>
                  Try again from the start
                </JourneyButton>
              )}
            </Stack>
            {!participant && (
              <styled.details>
                <styled.summary textStyle="caption.01" cursor="pointer">
                  Session events ({run.events.length})
                </styled.summary>
                <Stack gap="space.02" mt="space.03">
                  {run.events.map(event => (
                    <styled.p key={event.id} textStyle="caption.02">
                      {new Date(event.at).toLocaleTimeString()} · {event.label}
                    </styled.p>
                  ))}
                </Stack>
              </styled.details>
            )}
          </Stack>
        </JourneySourceContext>
      )}
      {!isWalletSend && showWallet && (
        <JourneyWalletPopover
          onClose={closeWallet}
          label={walletBrowsing ? 'Leather wallet' : undefined}
          caption={
            walletBrowsing && walletPlatform === 'mobile'
              ? 'Leather · Mobile navigation preview'
              : undefined
          }
        >
          {walletBrowsing ? (
            <JourneyWalletBrowser
              key={walletPlatform}
              definition={definition}
              run={run}
              platform={walletPlatform}
              onReturnToApp={closeWallet}
            />
          ) : (
            <JourneyWalletSurface
              run={run}
              dispatch={dispatch}
              definition={definition}
              step={step}
              onBack={closeWallet}
              feedback={feedback}
              isRefreshing={destination === 'app-receipt'}
              showReceipt={destination === 'app-receipt'}
            />
          )}
        </JourneyWalletPopover>
      )}
      <styled.footer
        textStyle="caption.02"
        color="ink.text-subdued"
        textAlign="center"
        p="space.05"
      >
        Browser simulation · shared Leather views · no wallet extension, device or network
        transaction is used.
      </styled.footer>
    </Stack>
  );
}

interface JourneyAppProps {
  toolbar?: ReactNode;
}

function JourneyAppContent({ toolbar }: JourneyAppProps) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [controlsOpen, setControlsOpen] = useState(false);
  const runId = params.get('run') ?? '';
  const { run, dispatch } = useJourneyRun(runId);
  const isWallet = params.get('surface') === 'wallet';
  const participant = params.get('mode') === 'participant';
  const controlsHidden = params.get('controls') === 'hidden';
  const requestedJourney = params.get('journey') ?? 'connect';
  const activeJourney = run?.journeyId ?? requestedJourney;
  const definition = resolveJourney(activeJourney);

  useEffect(() => {
    if (run || isWallet) return;
    const requested = resolveJourney(requestedJourney);
    const fresh = startJourney(requested ? requestedJourney : 'connect');
    const next = new URL(window.location.href);
    next.searchParams.set('journey', fresh.journeyId);
    next.searchParams.set('run', fresh.id);
    if (requested?.id === 'internal-send' && !participant) next.searchParams.set('send', '1');
    void navigate(`${next.pathname}${next.search}${next.hash}`, { replace: true });
  }, [run, isWallet, navigate, participant, requestedJourney]);

  function start(id: string, signer?: JourneyRun['signer']) {
    const next = startJourney(id, signer);
    void navigate(journeyUrl(next, resolveJourney(id)?.id === 'internal-send'));
  }

  function selectFlow(id: string) {
    if (id !== activeJourney) start(id);
  }

  function setControlsHidden(hidden: boolean) {
    const url = new URL(window.location.href);
    if (hidden) url.searchParams.set('controls', 'hidden');
    else url.searchParams.delete('controls');
    setControlsOpen(!hidden);
    void navigate(`${url.pathname}${url.search}${url.hash}`, {
      replace: true,
      preventScrollReset: true,
    });
  }

  const originalStep =
    run && definition?.steps[Math.min(run.stepIndex, definition.steps.length - 1)];
  if (isWallet) {
    if (!run || !definition || !originalStep) {
      return (
        <Stack p={{ base: 'space.05', md: 'space.08' }} gap="space.03" maxWidth="1100px" mx="auto">
          <styled.h1 textStyle="heading.04">Session unavailable</styled.h1>
          <styled.a
            href={prototypeUrl(window.location.search, 'connect')}
            textStyle="caption.01"
            textDecoration="underline"
          >
            Open prototype
          </styled.a>
        </Stack>
      );
    }
    const step = effectiveStep(originalStep, run.amounts, run.feeSpeed);
    const { destination } = journeyHandoff(definition, step);
    return (
      <Box height="100dvh" bg="ink.background-primary" color="ink.text-primary">
        <JourneyWalletSurface
          run={run}
          dispatch={dispatch}
          definition={definition}
          step={step}
          showReceipt={destination === 'wallet-receipt' || destination === 'app-receipt'}
          onBack={() => {
            if (window.opener) window.close();
            else window.location.assign(journeyUrl(run));
          }}
        />
      </Box>
    );
  }
  const isControlsOpen = controlsOpen && !controlsHidden;
  const surface =
    run && definition && originalStep ? (
      <JourneySite
        key={`${run.id}:${run.stepIndex}`}
        run={run}
        dispatch={dispatch}
        definition={definition}
        step={effectiveStep(originalStep, run.amounts, run.feeSpeed)}
        participant={participant}
        controlsOpen={isControlsOpen}
        onHideControls={() => setControlsHidden(true)}
        onStart={start}
      />
    ) : (
      <styled.p role="status" textStyle="body.02" color="ink.text-subdued" p="space.05">
        Opening prototype…
      </styled.p>
    );
  if (participant) return surface;

  const controls = (
    <Button
      variant="outline"
      size="sm"
      aria-expanded={isControlsOpen}
      onClick={() => {
        if (controlsHidden) setControlsHidden(false);
        else setControlsOpen(open => !open);
      }}
    >
      {isControlsOpen ? 'Close controls' : 'Show controls'}
    </Button>
  );
  return (
    <Flex alignItems="flex-start" minHeight="100dvh" bg="ink.background-secondary">
      <JourneyFlowRail activeId={activeJourney} onSelect={selectFlow} controls={controls} />
      <Stack flex="1" minWidth="0" minHeight="100dvh" gap="0">
        {toolbar}
        <JourneyFlowPicker activeId={activeJourney} onSelect={selectFlow} controls={controls} />
        {surface}
      </Stack>
    </Flex>
  );
}

export function JourneyApp({ toolbar }: JourneyAppProps) {
  return (
    <>
      <style>{'[data-playground-dock] { display: none; }'}</style>
      <JourneyAppContent toolbar={toolbar} />
    </>
  );
}
