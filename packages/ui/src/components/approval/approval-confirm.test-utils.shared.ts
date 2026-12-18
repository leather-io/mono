import { vi } from 'vitest';

import type { ApprovalConfirmation, deriveApprovalGate } from './approval-confirm.shared';

export type GateInput = Partial<Parameters<typeof deriveApprovalGate>[0]>;
type Acknowledge = Extract<ApprovalConfirmation, { mode: 'acknowledge' }>;

export const address = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';
export const range = { start: 16, length: 4 };
export const requestKey = 'request-1';
export const statement = 'I understand this isn’t Bitflow’s contract';
const accentedStatement = 'I understand caf\u00E9';
export const hold: ApprovalConfirmation = { mode: 'hold', holdLabel: 'Hold to approve' };

export function acknowledge(
  acknowledgedStatement?: string,
  onAcknowledgedChange = vi.fn()
): Acknowledge {
  const acknowledged =
    acknowledgedStatement === undefined
      ? undefined
      : { requestKey, statement: acknowledgedStatement };
  return { mode: 'acknowledge', statement, acknowledged, onAcknowledgedChange };
}

export function acknowledgeOf(shown: string, acknowledgedStatement: string): Acknowledge {
  return { ...acknowledge(acknowledgedStatement), statement: shown };
}

export function retype(
  typed: string,
  onEntryChange = vi.fn()
): Extract<ApprovalConfirmation, { mode: 'retype' }> {
  return {
    mode: 'retype',
    prompt: 'Type the highlighted characters',
    value: address,
    ...range,
    entry: { typed, requestKey, value: address, ...range },
    onEntryChange,
  };
}

export function retypeOf(
  value: string,
  start: number,
  length: number,
  typed: string
): ApprovalConfirmation {
  return {
    ...retype(typed),
    value,
    start,
    length,
    entry: { typed, requestKey, value, start, length },
  };
}

export function withRequestKey(key: unknown) {
  const input: { requestKey?: string } = {};
  Reflect.set(input, 'requestKey', key);
  return input;
}

export const gateCases: [
  string,
  GateInput,
  { isBlocked: boolean; isDisabled: boolean; canConfirm: boolean },
][] = [
  ['ready', {}, { isBlocked: false, isDisabled: false, canConfirm: true }],
  ['ready, busy', { isBusy: true }, { isBlocked: false, isDisabled: false, canConfirm: false }],
  [
    'disabled by the caller',
    { isPrimaryDisabled: true },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'disabled by the caller, busy',
    { isPrimaryDisabled: true, isBusy: true },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'disabled by the caller, acknowledged',
    { isPrimaryDisabled: true, confirmation: acknowledge(statement) },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'disabled by the caller, hold',
    { isPrimaryDisabled: true, confirmation: hold },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'warned, not acknowledged',
    { confirmation: acknowledge() },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'warned, another statement acknowledged',
    { confirmation: acknowledge('An earlier warning') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'warned, acknowledged',
    { confirmation: acknowledge(statement) },
    { isBlocked: false, isDisabled: false, canConfirm: true },
  ],
  [
    'warned, acknowledged, busy',
    { confirmation: acknowledge(statement), isBusy: true },
    { isBlocked: false, isDisabled: false, canConfirm: false },
  ],
  [
    'warned, not acknowledged, busy',
    { confirmation: acknowledge(), isBusy: true },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'blank statement, acknowledged',
    { confirmation: { ...acknowledge(' '), statement: ' ' } },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'warned, acknowledged for another request',
    {
      confirmation: {
        ...acknowledge(),
        acknowledged: { requestKey: 'request-0', statement },
      },
    },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'warned, acknowledged text with a trailing space',
    { confirmation: acknowledge(`${statement} `) },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'warned, acknowledged text in another case',
    { confirmation: acknowledge(statement.toUpperCase()) },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'warned, acknowledged text in another normal form',
    { confirmation: acknowledgeOf(accentedStatement, accentedStatement.normalize('NFD')) },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, typed for another request',
    {
      confirmation: {
        ...retype('2V5R'),
        entry: { typed: '2V5R', requestKey: 'request-0', value: address, ...range },
      },
    },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, a full-width digit',
    { confirmation: retype('\uFF12V5R') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, a zero-width space',
    { confirmation: retype('2V\u200B5R') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'blank request key',
    { requestKey: '' },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'white-space request key',
    { requestKey: ' \n' },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'blank request key, hold',
    { requestKey: '', confirmation: hold },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'blank request key, acknowledged for it',
    {
      requestKey: '',
      confirmation: { ...acknowledge(), acknowledged: { requestKey: '', statement } },
    },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'warned, acknowledged for a key with a trailing space',
    {
      confirmation: {
        ...acknowledge(),
        acknowledged: { requestKey: `${requestKey} `, statement },
      },
    },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'warned, acknowledged for a key in another case',
    {
      confirmation: {
        ...acknowledge(),
        acknowledged: { requestKey: requestKey.toUpperCase(), statement },
      },
    },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, typed for a key with a trailing space',
    {
      confirmation: {
        ...retype('2V5R'),
        entry: { typed: '2V5R', requestKey: `${requestKey} `, value: address, ...range },
      },
    },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, a stored text longer than the range',
    { confirmation: retype('2V5RB') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'request key missing',
    withRequestKey(undefined),
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'request key null',
    withRequestKey(null),
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'request key a number',
    withRequestKey(0),
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, nothing typed',
    { confirmation: retype('') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, wrong characters',
    { confirmation: retype('ABCD') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, wrong case',
    { confirmation: retype('2v5r') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, a look-alike letter',
    { confirmation: retypeOf('ASSET', 0, 5, 'AſſET') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, a prefix',
    { confirmation: retype('2V5') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, right characters',
    { confirmation: retype('2V5R') },
    { isBlocked: false, isDisabled: false, canConfirm: true },
  ],
  [
    'retype, right characters with white space',
    { confirmation: retype(' 2V\t5 R\n') },
    { isBlocked: false, isDisabled: false, canConfirm: true },
  ],
  [
    'retype, right characters, busy',
    { confirmation: retype('2V5R'), isBusy: true },
    { isBlocked: false, isDisabled: false, canConfirm: false },
  ],
  [
    'retype, range ends on the last character',
    { confirmation: retypeOf(address, 37, 4, '9EJ7') },
    { isBlocked: false, isDisabled: false, canConfirm: true },
  ],
  [
    'retype, typed for another address',
    { confirmation: { ...retype('2V5R'), value: `${address.slice(0, 40)}8` } },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, typed for another range',
    {
      confirmation: {
        ...retype('2V5R'),
        entry: { typed: '2V5R', requestKey, value: address, start: 0, length: 4 },
      },
    },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, typed for another length',
    {
      confirmation: {
        ...retype('2V5R'),
        entry: { typed: '2V5R', requestKey, value: address, start: 16, length: 5 },
      },
    },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, value with a space outside the range',
    { confirmation: retypeOf('SP2J 6ZY4', 0, 4, 'SP2J') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, value outside printable ASCII',
    { confirmation: retypeOf('SP2Jé6ZY4', 3, 3, 'Jé6') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, fractional start',
    { confirmation: retypeOf(address, 1.5, 4, 'P2J6') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, fractional length',
    { confirmation: retypeOf(address, 1, 4.5, 'P2J6') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, start not a number',
    { confirmation: retypeOf(address, Number.NaN, 4, '') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, negative start',
    { confirmation: retypeOf(address, -1, 4, '') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, no length',
    { confirmation: retypeOf(address, 0, 0, '') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  [
    'retype, range past the end',
    { confirmation: retypeOf(address, 39, 4, 'J7') },
    { isBlocked: false, isDisabled: true, canConfirm: false },
  ],
  ['hold', { confirmation: hold }, { isBlocked: false, isDisabled: false, canConfirm: true }],
  [
    'hold, busy',
    { confirmation: hold, isBusy: true },
    { isBlocked: false, isDisabled: false, canConfirm: false },
  ],
  ['blocked', { blockedReason: 'No.' }, { isBlocked: true, isDisabled: true, canConfirm: false }],
  [
    'blocked with a blank reason',
    { blockedReason: '' },
    { isBlocked: true, isDisabled: true, canConfirm: false },
  ],
  [
    'blocked, acknowledged',
    { blockedReason: 'No.', confirmation: acknowledge(statement) },
    { isBlocked: true, isDisabled: true, canConfirm: false },
  ],
  [
    'blocked, acknowledged, busy',
    { blockedReason: 'No.', confirmation: acknowledge(statement), isBusy: true },
    { isBlocked: true, isDisabled: true, canConfirm: false },
  ],
  [
    'blocked, right characters',
    { blockedReason: 'No.', confirmation: retype('2V5R') },
    { isBlocked: true, isDisabled: true, canConfirm: false },
  ],
  [
    'blocked, hold',
    { blockedReason: 'No.', confirmation: hold },
    { isBlocked: true, isDisabled: true, canConfirm: false },
  ],
];
