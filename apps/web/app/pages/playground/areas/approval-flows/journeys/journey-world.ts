import BigNumber from 'bignumber.js';

import type { ActivityListBalance } from '../scenarios/activity-list-fixtures';
import type { JourneyBridgeStatus } from './journey-bridge';
import { findJourneyDefinition } from './journey-definitions';
import type { JourneyRun, JourneyTransaction } from './journey-state';
import type {
  JourneyDefinition,
  JourneyFee,
  JourneyFeeSpeed,
  JourneyMovement,
  JourneyStep,
} from './journey-types';

const openingBalances = [
  { symbol: 'BTC', amount: '0.0842153' },
  { symbol: 'STX', amount: '10000' },
  { symbol: 'sBTC', amount: '0.01' },
  { symbol: 'USDCx', amount: '500' },
];
const demoPrices: Record<string, number> = { BTC: 109778, STX: 0.8124, sBTC: 109778, USDCx: 1 };

export function journeyFeeFiat({ amount, symbol }: JourneyFee) {
  const price = demoPrices[symbol];
  if (price === undefined) return undefined;
  const value = new BigNumber(amount.replaceAll(',', '')).multipliedBy(price);
  if (!value.isFinite()) return undefined;
  if (value.gt(0) && value.lt(0.01)) return '< $0.01';
  return `$${value.toFormat(2)}`;
}

export function isJourneyFeeAffordable(
  step: JourneyStep,
  fee: JourneyFee,
  balances: { symbol: string; amount: string }[]
) {
  const balance = balances.find(item => item.symbol === fee.symbol);
  if (!balance) return false;
  const spent = step.movements
    .filter(movement => movement.direction === 'out' && movement.symbol === fee.symbol)
    .reduce(
      (total, movement) => total.plus(movement.amount.replaceAll(',', '')),
      new BigNumber(fee.amount)
    );
  return spent.lte(balance.amount.replaceAll(',', ''));
}

export function resolveJourney(id: string): JourneyDefinition | undefined {
  const [definitionId, variantId] = id.split(':');
  const definition = findJourneyDefinition(definitionId ?? '');
  if (!definition) return undefined;
  const variant = definition.variants?.find(item => item.id === variantId);
  return variant
    ? { ...definition, title: `${definition.title} · ${variant.label}`, steps: variant.steps }
    : definition;
}

export function effectiveStep(
  step: JourneyStep,
  amounts: Record<string, string>,
  feeSpeed?: JourneyFeeSpeed
): JourneyStep {
  const recipient = amounts['field:recipient'] ?? step.recipient;
  const name = amounts['field:name'] ?? step.name;
  const feeChoice = step.feeChoices?.find(choice => choice.speed === feeSpeed);
  const withFields = {
    ...step,
    fee: feeChoice && step.fee ? { ...step.fee, ...feeChoice } : step.fee,
    recipient,
    name,
    title: step.name && name ? step.title.replace(step.name, name) : step.title,
  };
  const proposalAmount =
    step.kind === 'sign' || step.kind === 'broadcast' ? amounts.propose : undefined;
  const amount = amounts[step.id] ?? proposalAmount;
  if (!amount) return withFields;
  const initial = step.movements[0];
  if (!initial) return withFields;
  const base = new BigNumber(initial.amount.replaceAll(',', ''));
  const replacement = new BigNumber(amount.replaceAll(',', ''));
  if (!base.isPositive() || !replacement.isPositive() || !replacement.isFinite()) return withFields;
  const ratio = replacement.dividedBy(base);
  function scaleMovement(movement: JourneyMovement) {
    return {
      ...movement,
      amount: new BigNumber(movement.amount.replaceAll(',', ''))
        .multipliedBy(ratio)
        .decimalPlaces(8)
        .toFormat(),
      fiat: undefined,
    };
  }
  return {
    ...withFields,
    title: withFields.title.replace(initial.amount, replacement.toFormat()),
    movements: step.movements.map(scaleMovement),
    ...(step.bridgeCredit ? { bridgeCredit: scaleMovement(step.bridgeCredit) } : {}),
  };
}

export function journeyOutcomeMovements(step: JourneyStep, bridgeStatus?: JourneyBridgeStatus) {
  const movements = step.outcomeMovements ?? step.movements;
  if (bridgeStatus === 'credited' && step.bridgeCredit) return [...movements, step.bridgeCredit];
  return movements;
}

function movementValue(movement: JourneyMovement) {
  const value = new BigNumber(movement.amount.replaceAll(',', ''));
  if (!value.isFinite() || movement.direction === 'neutral') return new BigNumber(0);
  return movement.direction === 'out' ? value.negated() : value;
}

export function receiptBalances(
  step: JourneyStep,
  receipt: JourneyTransaction
): ActivityListBalance[] {
  if (receipt.status !== 'confirmed') return [];
  const movements = journeyOutcomeMovements(step, receipt.bridgeStatus);
  const symbols = [
    ...new Set([...movements.map(item => item.symbol), ...(step.fee ? [step.fee.symbol] : [])]),
  ];
  return symbols.flatMap(symbol => {
    const moved = movements
      .filter(item => item.symbol === symbol)
      .reduce((sum, movement) => sum.plus(movementValue(movement)), new BigNumber(0));
    const fee =
      step.fee?.symbol === symbol && receipt.feePaid
        ? new BigNumber(step.fee.amount)
        : new BigNumber(0);
    const net = moved.minus(fee);
    if (net.isZero()) return [];
    const price = demoPrices[symbol];
    return [
      {
        symbol,
        amount: net.abs().toFormat(),
        direction: net.isPositive() ? 'in' : 'out',
        fiat: price === undefined ? '' : `$${net.abs().multipliedBy(price).toFormat(2)}`,
      },
    ];
  });
}

export function journeyBalances(definition: JourneyDefinition, run: JourneyRun) {
  const positionSymbols = [
    ...new Set(
      definition.steps.flatMap(step =>
        step.movements
          .filter(movement => movement.direction !== 'neutral')
          .map(movement => movement.symbol)
      )
    ),
  ];
  const balances = [
    ...openingBalances,
    ...positionSymbols
      .filter(symbol => !openingBalances.some(item => item.symbol === symbol))
      .map(symbol => ({ symbol, amount: '0' })),
  ];
  return balances.map(opening => {
    const amount = run.transactions.reduce((balance, receipt) => {
      const original = definition.steps[receipt.stepIndex];
      if (!original) return balance;
      const step = effectiveStep(original, receipt.amounts, receipt.feeSpeed);
      const moved =
        receipt.status === 'confirmed'
          ? journeyOutcomeMovements(step, receipt.bridgeStatus)
              .filter(item => item.symbol === opening.symbol)
              .reduce((sum, movement) => sum.plus(movementValue(movement)), new BigNumber(0))
          : new BigNumber(0);
      const fee =
        receipt.feePaid && step.fee?.symbol === opening.symbol
          ? new BigNumber(step.fee.amount)
          : new BigNumber(0);
      return balance.plus(moved).minus(fee);
    }, new BigNumber(opening.amount));
    return { symbol: opening.symbol, amount: amount.toFormat() };
  });
}

export function journeyPortfolioValue(definition: JourneyDefinition, run: JourneyRun) {
  const value = journeyBalances(definition, run).reduce((total, balance) => {
    const price = demoPrices[balance.symbol];
    if (price === undefined) return total;
    return total.plus(new BigNumber(balance.amount.replaceAll(',', '')).multipliedBy(price));
  }, new BigNumber(0));
  return `$${value.toFormat(2)}`;
}
