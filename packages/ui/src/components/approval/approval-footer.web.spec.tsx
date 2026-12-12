import { type ComponentProps, act, useLayoutEffect, useRef } from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { deriveApprovalGate } from './approval-confirm.web';
import { ApprovalFooter } from './approval-footer.web';

type FooterProps = ComponentProps<typeof ApprovalFooter>;
type Confirmation = NonNullable<FooterProps['confirmation']>;
type GateInput = Partial<Parameters<typeof deriveApprovalGate>[0]>;
type Acknowledge = Extract<Confirmation, { mode: 'acknowledge' }>;

const reviewTimeMs = 600;
const holdDurationMs = 1200;
const holdDoneResetMs = 1600;
const frameMs = 10;
const address = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';
const range = { start: 16, length: 4 };
const longUnbroken = 'x'.repeat(180);
const requestKey = 'request-1';
const statement = 'I understand this isn’t Bitflow’s contract';
const accentedStatement = 'I understand caf\u00E9';
const shorteningStyles = ['nowrap', 'trunc_', 'lc_', 'tov_', 'title=', '…'];
const hold: Confirmation = { mode: 'hold', holdLabel: 'Hold to approve' };
const stxTotal = { amount: { value: '1.000000', symbol: 'STX' } };
const lockedTotal = { label: 'Locked', amount: { value: '5', symbol: 'STX' } };
const frames: { run?: FrameRequestCallback } = {};

function acknowledge(acknowledgedStatement?: string, onAcknowledgedChange = vi.fn()): Acknowledge {
  const acknowledged =
    acknowledgedStatement === undefined
      ? undefined
      : { requestKey, statement: acknowledgedStatement };
  return { mode: 'acknowledge', statement, acknowledged, onAcknowledgedChange };
}

function acknowledgeOf(shown: string, acknowledgedStatement: string): Acknowledge {
  return { ...acknowledge(acknowledgedStatement), statement: shown };
}

function retype(typed: string, onEntryChange = vi.fn()): Extract<Confirmation, { mode: 'retype' }> {
  return {
    mode: 'retype',
    prompt: 'Type the highlighted characters',
    value: address,
    ...range,
    entry: { typed, requestKey, value: address, ...range },
    onEntryChange,
  };
}

function retypeOf(value: string, start: number, length: number, typed: string): Confirmation {
  return {
    ...retype(typed),
    value,
    start,
    length,
    entry: { typed, requestKey, value, start, length },
  };
}

function withRequestKey(key: unknown) {
  const input: { requestKey?: string } = {};
  Reflect.set(input, 'requestKey', key);
  return input;
}

function advanceTime(durationMs: number) {
  act(() => {
    vi.advanceTimersByTime(durationMs);
  });
}

function footer(props: Partial<FooterProps>, onPrimaryClick = vi.fn(), onSecondaryClick = vi.fn()) {
  return (
    <ApprovalFooter
      requestKey={requestKey}
      primaryLabel="Approve"
      onPrimaryClick={onPrimaryClick}
      onSecondaryClick={onSecondaryClick}
      {...props}
    />
  );
}

function primary(name = 'Approve') {
  return screen.getByRole('button', { name });
}

function cancel(name = 'Cancel') {
  return screen.getByRole('button', { name });
}

function holdButton() {
  return screen.getByRole('button', { name: 'Hold to approve' });
}

function runLastFrame() {
  act(() => frames.run?.(performance.now()));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent() {
      return true;
    },
  }));
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.run = callback;
    return window.setTimeout(() => callback(performance.now()), frameMs);
  });
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => window.clearTimeout(handle));
});

afterEach(() => {
  cleanup();
  frames.run = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const gateCases: [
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

function isHoldCase(input: GateInput) {
  return input.confirmation?.mode === 'hold';
}

describe(deriveApprovalGate.name, () => {
  test.each(gateCases)('%s', (_, input, expected) => {
    expect(deriveApprovalGate({ requestKey, ...input })).toMatchObject(expected);
  });
});

describe('ApprovalFooter gate', () => {
  test.each(gateCases.filter(([, input]) => !isHoldCase(input)))(
    'tap: %s',
    (_, input, { isDisabled, canConfirm }) => {
      const onPrimaryClick = vi.fn();
      render(footer(input, onPrimaryClick));
      advanceTime(reviewTimeMs);
      expect(primary().hasAttribute('disabled')).toBe(isDisabled || Boolean(input.isBusy));
      fireEvent.click(primary());
      expect(onPrimaryClick).toHaveBeenCalledTimes(canConfirm ? 1 : 0);
    }
  );

  test.each(gateCases.filter(([, input]) => isHoldCase(input)))(
    'hold by pointer and by Space: %s',
    (_, input, { isDisabled, canConfirm }) => {
      const onPrimaryClick = vi.fn();
      render(footer(input, onPrimaryClick));
      advanceTime(reviewTimeMs);
      expect(holdButton().hasAttribute('disabled')).toBe(isDisabled || Boolean(input.isBusy));
      fireEvent.click(holdButton());
      fireEvent.pointerDown(holdButton(), { button: 0 });
      advanceTime(holdDurationMs);
      expect(onPrimaryClick).toHaveBeenCalledTimes(canConfirm ? 1 : 0);
      advanceTime(holdDoneResetMs + reviewTimeMs);
      fireEvent.keyDown(holdButton(), { key: ' ' });
      advanceTime(holdDurationMs);
      expect(onPrimaryClick).toHaveBeenCalledTimes(canConfirm ? 2 : 0);
    }
  );

  test('refuses before the review time, then fires once per review time', () => {
    const onPrimaryClick = vi.fn();
    render(footer({}, onPrimaryClick));
    fireEvent.click(primary());
    advanceTime(reviewTimeMs - 1);
    fireEvent.click(primary());
    expect(onPrimaryClick).not.toHaveBeenCalled();
    advanceTime(1);
    act(() => {
      primary().click();
      primary().click();
    });
    fireEvent.click(primary());
    expect(onPrimaryClick).toHaveBeenCalledOnce();
    advanceTime(reviewTimeMs - 1);
    fireEvent.click(primary());
    expect(onPrimaryClick).toHaveBeenCalledOnce();
    advanceTime(1);
    fireEvent.click(primary());
    expect(onPrimaryClick).toHaveBeenCalledTimes(2);
  });

  test('Space confirms only from a fresh press on the button', () => {
    render(footer({}));
    expect(fireEvent.keyDown(primary(), { key: ' ', repeat: true })).toBe(false);
    expect(fireEvent.keyUp(primary(), { key: ' ' })).toBe(false);
    expect(fireEvent.keyDown(primary(), { key: ' ' })).toBe(true);
    expect(fireEvent.keyUp(primary(), { key: ' ' })).toBe(true);
    fireEvent.keyDown(primary(), { key: ' ' });
    fireEvent.blur(primary());
    expect(fireEvent.keyUp(primary(), { key: ' ' })).toBe(false);
  });

  test('never confirms on Enter', () => {
    render(footer({}));
    expect(fireEvent.keyDown(primary(), { key: 'Enter' })).toBe(false);
  });

  test.each<[string, Partial<Exclude<FooterProps, { isSingle: true }>>]>([
    ['blocked', { blockedReason: 'No.' }],
    ['busy', { isBusy: true }],
    ['disabled by the caller', { isPrimaryDisabled: true }],
    ['another request', { requestKey: 'request-2' }],
  ])(
    'a hold in progress never fires after a change to %s, even if its last frame still runs',
    (_, change) => {
      const onPrimaryClick = vi.fn();
      const { rerender } = render(footer({ confirmation: hold }, onPrimaryClick));
      advanceTime(reviewTimeMs);
      fireEvent.keyDown(holdButton(), { key: ' ' });
      advanceTime(holdDurationMs - frameMs);
      rerender(footer({ confirmation: hold, ...change }, onPrimaryClick));
      expect(holdButton().getAttribute('data-hold-state')).toBe('idle');
      advanceTime(frameMs);
      runLastFrame();
      advanceTime(holdDurationMs);
      expect(onPrimaryClick).not.toHaveBeenCalled();
    }
  );

  test('a hold never fires on a change the caller has made but React has not drawn yet', () => {
    const onPrimaryClick = vi.fn();
    const { rerender } = render(footer({ confirmation: hold }, onPrimaryClick));
    advanceTime(reviewTimeMs);
    fireEvent.keyDown(holdButton(), { key: ' ' });
    advanceTime(holdDurationMs - frameMs);
    act(() => {
      rerender(footer({ confirmation: hold, blockedReason: 'No.' }, onPrimaryClick));
      vi.advanceTimersByTime(frameMs);
    });
    expect(onPrimaryClick).not.toHaveBeenCalled();
  });

  test('a hold in progress never fires after the footer is gone', () => {
    const onPrimaryClick = vi.fn();
    const { unmount } = render(footer({ confirmation: hold }, onPrimaryClick));
    advanceTime(reviewTimeMs);
    fireEvent.keyDown(holdButton(), { key: ' ' });
    advanceTime(holdDurationMs - frameMs);
    unmount();
    advanceTime(frameMs);
    runLastFrame();
    expect(onPrimaryClick).not.toHaveBeenCalled();
  });

  test('a hold calls the handler of the latest render', () => {
    const first = vi.fn();
    const latest = vi.fn();
    const { rerender } = render(footer({ confirmation: hold }, first));
    advanceTime(reviewTimeMs);
    fireEvent.keyDown(holdButton(), { key: ' ' });
    advanceTime(holdDurationMs / 2);
    rerender(footer({ confirmation: hold }, latest));
    advanceTime(holdDurationMs / 2);
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledOnce();
  });
});

const reviewKeyCases: [string, Partial<FooterProps>, Partial<FooterProps>][] = [
  ['the request', {}, { requestKey: 'request-2' }],
  ['single mode', {}, { isSingle: true }],
  ['the primary label', {}, { primaryLabel: 'Sign' }],
  ['the secondary label', {}, { secondaryLabel: 'Reject' }],
  ['the intent', {}, { primaryIntent: 'danger' }],
  ['the total label', { total: stxTotal }, { total: { ...stxTotal, label: 'Maximum out' } }],
  [
    'the fiat value',
    { total: { ...stxTotal, fiat: '$1' } },
    { total: { ...stxTotal, fiat: '$9' } },
  ],
  [
    'the price age',
    { total: { ...stxTotal, fiat: '$1', priced: 'Priced now' } },
    { total: { ...stxTotal, fiat: '$1', priced: 'Priced 1 min ago' } },
  ],
  ['the amount', { total: stxTotal }, { total: { amount: { value: '9.000000', symbol: 'STX' } } }],
  ['the symbol', { total: stxTotal }, { total: { amount: { value: '1.000000', symbol: 'BTC' } } }],
  [
    'the amount list',
    {
      total: {
        amount: [
          { value: '1', symbol: 'A' },
          { value: '2', symbol: 'B' },
        ],
      },
    },
    { total: { amount: [{ value: '1', symbol: 'A|2|B' }] } },
  ],
  [
    'the secondary total label',
    { secondaryTotal: lockedTotal },
    { secondaryTotal: { ...lockedTotal, label: 'Fee' } },
  ],
  [
    'the secondary total amount',
    { secondaryTotal: lockedTotal },
    { secondaryTotal: { ...lockedTotal, amount: { value: '900', symbol: 'STX' } } },
  ],
  [
    'the secondary total symbol',
    { secondaryTotal: lockedTotal },
    { secondaryTotal: { ...lockedTotal, amount: { value: '5', symbol: 'BTC' } } },
  ],
  [
    'the secondary total caption',
    { secondaryTotal: lockedTotal },
    { secondaryTotal: { ...lockedTotal, caption: '$4' } },
  ],
  ['the hint', { hint: 'One' }, { hint: 'Two' }],
  ['the reversibility', { reversibility: 'replaceable' }, { reversibility: 'signed-copy' }],
  ['the outcome', { outcome: 'Sends 1 STX' }, { outcome: 'Sends 9,000 STX' }],
  [
    'the statement',
    { confirmation: acknowledge(statement) },
    { confirmation: { ...acknowledge('Another warning'), statement: 'Another warning' } },
  ],
  [
    'the retype prompt',
    { confirmation: retype('2V5R') },
    { confirmation: { ...retype('2V5R'), prompt: 'Type them' } },
  ],
  [
    'the retype address',
    { confirmation: retype('2V5R') },
    { confirmation: retypeOf(`${address.slice(0, 40)}8`, 16, 4, '2V5R') },
  ],
  [
    'the retype start',
    { confirmation: retypeOf('AAAAAAAA', 0, 4, 'AAAA') },
    { confirmation: retypeOf('AAAAAAAA', 1, 4, 'AAAA') },
  ],
  [
    'the retype length',
    { confirmation: retypeOf('AAAAAAAA', 0, 4, 'AAAA') },
    { confirmation: retypeOf('AAAAAAAA', 0, 5, 'AAAAA') },
  ],
];

interface ClickInCommitProps {
  isOn: boolean;
}

function ClickInCommit({ isOn }: ClickInCommitProps) {
  useLayoutEffect(() => {
    if (isOn) primary().click();
  });
  return null;
}

describe('ApprovalFooter review time', () => {
  test.each(reviewKeyCases)('starts again when %s changes', (_, before, after) => {
    const onPrimaryClick = vi.fn();
    const { rerender } = render(footer(before, onPrimaryClick));
    advanceTime(reviewTimeMs);
    rerender(footer(after, onPrimaryClick));
    fireEvent.click(screen.getAllByRole('button').slice(-1)[0]);
    expect(onPrimaryClick).not.toHaveBeenCalled();
    advanceTime(reviewTimeMs);
    fireEvent.click(screen.getAllByRole('button').slice(-1)[0]);
    expect(onPrimaryClick).toHaveBeenCalledOnce();
  });

  test('starts again, and cancels a hold in progress, when the hold label changes', () => {
    const onPrimaryClick = vi.fn();
    const { rerender } = render(footer({ confirmation: hold }, onPrimaryClick));
    advanceTime(reviewTimeMs);
    fireEvent.keyDown(holdButton(), { key: ' ' });
    advanceTime(holdDurationMs / 2);
    rerender(footer({ confirmation: { mode: 'hold', holdLabel: 'Hold to sign' } }, onPrimaryClick));
    const changed = screen.getByRole('button', { name: 'Hold to sign' });
    fireEvent.keyDown(changed, { key: ' ' });
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).not.toHaveBeenCalled();
    fireEvent.keyUp(changed, { key: ' ' });
    fireEvent.keyDown(changed, { key: ' ' });
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).toHaveBeenCalledOnce();
  });

  test.each<[string, Partial<FooterProps>]>([
    ['busy', { isBusy: true }],
    ['blocked', { blockedReason: 'No.' }],
    ['disabled', { isPrimaryDisabled: true }],
  ])('starts again after armed, then %s, then ready', (_, off) => {
    const onPrimaryClick = vi.fn();
    const { rerender } = render(footer({}, onPrimaryClick));
    advanceTime(reviewTimeMs);
    rerender(footer(off, onPrimaryClick));
    rerender(footer({}, onPrimaryClick));
    fireEvent.click(primary());
    expect(onPrimaryClick).not.toHaveBeenCalled();
    advanceTime(reviewTimeMs);
    fireEvent.click(primary());
    expect(onPrimaryClick).toHaveBeenCalledOnce();
  });

  test('refuses a click made in the same commit that changes the request', () => {
    const onPrimaryClick = vi.fn();
    const { rerender } = render(
      <>
        {footer({}, onPrimaryClick)}
        <ClickInCommit isOn={false} />
      </>
    );
    advanceTime(reviewTimeMs);
    rerender(
      <>
        {footer({ requestKey: 'request-2' }, onPrimaryClick)}
        <ClickInCommit isOn />
      </>
    );
    expect(onPrimaryClick).not.toHaveBeenCalled();
  });

  test('starts again after the action becomes available and after it fires', () => {
    const onPrimaryClick = vi.fn();
    const { rerender } = render(footer({ confirmation: acknowledge() }, onPrimaryClick));
    advanceTime(reviewTimeMs);
    rerender(footer({ confirmation: acknowledge(statement) }, onPrimaryClick));
    fireEvent.click(primary());
    expect(onPrimaryClick).not.toHaveBeenCalled();
    advanceTime(reviewTimeMs);
    fireEvent.click(primary());
    expect(onPrimaryClick).toHaveBeenCalledOnce();
  });
});

type HoldGesture = (button: HTMLElement) => void;

const cancelledHolds: [string, HoldGesture][] = [
  ['the pointer is released', button => fireEvent.pointerUp(button)],
  ['the pointer leaves', button => fireEvent.pointerLeave(button)],
  ['the pointer is cancelled', button => fireEvent.pointerCancel(button)],
  [
    'the pointer moves outside the button',
    button => fireEvent.pointerMove(button, { clientX: 400, clientY: 0 }),
  ],
  [
    'the pointer moves below the button',
    button => fireEvent.pointerMove(button, { clientX: 0, clientY: 400 }),
  ],
  ['focus leaves', button => fireEvent.blur(button)],
  ['Space is released', button => fireEvent.keyUp(button, { key: ' ' })],
];

const refusedHoldStarts: [string, HoldGesture][] = [
  ['Enter', button => fireEvent.keyDown(button, { key: 'Enter' })],
  ['a repeated Space', button => fireEvent.keyDown(button, { key: ' ', repeat: true })],
  ['another mouse button', button => fireEvent.pointerDown(button, { button: 2 })],
  ['a click', button => fireEvent.click(button)],
];

describe('ApprovalFooter hold', () => {
  test.each(cancelledHolds)('is cancelled when %s', (_, gesture) => {
    const onPrimaryClick = vi.fn();
    render(footer({ confirmation: hold }, onPrimaryClick));
    advanceTime(reviewTimeMs);
    fireEvent.pointerDown(holdButton(), { button: 0 });
    advanceTime(holdDurationMs - frameMs);
    gesture(holdButton());
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).not.toHaveBeenCalled();
    expect(holdButton().getAttribute('data-hold-state')).toBe('idle');
  });

  test.each(refusedHoldStarts)('does not start on %s', (_, gesture) => {
    const onPrimaryClick = vi.fn();
    render(footer({ confirmation: hold }, onPrimaryClick));
    advanceTime(reviewTimeMs);
    gesture(holdButton());
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).not.toHaveBeenCalled();
  });

  test('does not start before the review time', () => {
    const onPrimaryClick = vi.fn();
    render(footer({ confirmation: hold }, onPrimaryClick));
    advanceTime(reviewTimeMs - 1);
    fireEvent.pointerDown(holdButton(), { button: 0 });
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).not.toHaveBeenCalled();
  });

  test('keeps going while the pointer moves inside the button', () => {
    const onPrimaryClick = vi.fn();
    render(footer({ confirmation: hold }, onPrimaryClick));
    advanceTime(reviewTimeMs);
    fireEvent.pointerDown(holdButton(), { button: 0 });
    fireEvent.pointerMove(holdButton(), { clientX: 0, clientY: 0 });
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).toHaveBeenCalledOnce();
  });

  test('needs the full time, fires once, shows the action as done and then resets', () => {
    const onPrimaryClick = vi.fn();
    render(footer({ confirmation: hold }, onPrimaryClick));
    advanceTime(reviewTimeMs);
    fireEvent.keyDown(holdButton(), { key: ' ' });
    advanceTime(holdDurationMs - 1);
    expect(onPrimaryClick).not.toHaveBeenCalled();
    advanceTime(1);
    expect(onPrimaryClick).toHaveBeenCalledOnce();
    expect(primary().getAttribute('data-hold-state')).toBe('done');
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).toHaveBeenCalledOnce();
    advanceTime(holdDoneResetMs);
    expect(holdButton().getAttribute('data-hold-state')).toBe('idle');
    advanceTime(reviewTimeMs + holdDurationMs);
    expect(onPrimaryClick).toHaveBeenCalledOnce();
  });

  test('a second hold cannot start while the first shows done', () => {
    const onPrimaryClick = vi.fn();
    render(footer({ confirmation: hold }, onPrimaryClick));
    advanceTime(reviewTimeMs);
    fireEvent.pointerDown(holdButton(), { button: 0 });
    advanceTime(holdDurationMs);
    advanceTime(holdDoneResetMs - frameMs);
    fireEvent.pointerDown(primary(), { button: 0 });
    expect(primary().getAttribute('data-hold-state')).toBe('done');
    advanceTime(frameMs);
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).toHaveBeenCalledOnce();
  });

  test('the done look does not carry to another request', () => {
    const onPrimaryClick = vi.fn();
    const { rerender } = render(footer({ confirmation: hold }, onPrimaryClick));
    advanceTime(reviewTimeMs);
    fireEvent.pointerDown(holdButton(), { button: 0 });
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).toHaveBeenCalledOnce();
    rerender(footer({ confirmation: hold, requestKey: 'request-2' }, onPrimaryClick));
    expect(holdButton().getAttribute('data-hold-state')).toBe('idle');
  });

  test('a blank hold label draws a fixed text', () => {
    render(footer({ confirmation: { mode: 'hold', holdLabel: ' ' } }));
    expect(screen.getByRole('button', { name: 'Hold to confirm' })).toBeTruthy();
  });
});

describe('ApprovalFooter confirmation', () => {
  test('reports the statement when switched on and nothing when switched off', () => {
    const onAcknowledgedChange = vi.fn();
    const { rerender } = render(
      footer({ confirmation: acknowledge(undefined, onAcknowledgedChange) })
    );
    fireEvent.click(screen.getByRole('switch', { name: statement }));
    expect(onAcknowledgedChange).toHaveBeenLastCalledWith({ requestKey, statement });
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
    rerender(footer({ confirmation: acknowledge(statement, onAcknowledgedChange) }));
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('switch'));
    expect(onAcknowledgedChange).toHaveBeenLastCalledWith(undefined);
  });

  test('an acknowledgement does not carry to a different statement, also across a block', () => {
    const onPrimaryClick = vi.fn();
    const next = { ...acknowledge(statement), statement: 'A different warning' };
    const { rerender } = render(footer({ confirmation: acknowledge(statement) }, onPrimaryClick));
    rerender(
      footer({ blockedReason: 'No.', confirmation: acknowledge(statement) }, onPrimaryClick)
    );
    rerender(footer({ confirmation: next }, onPrimaryClick));
    advanceTime(reviewTimeMs);
    expect(
      screen.getByRole('switch', { name: 'A different warning' }).getAttribute('aria-checked')
    ).toBe('false');
    expect(primary().hasAttribute('disabled')).toBe(true);
    fireEvent.click(primary());
    expect(onPrimaryClick).not.toHaveBeenCalled();
  });

  test.each<[string, Partial<FooterProps>]>([
    ['the same statement on another request', { confirmation: acknowledge(statement) }],
    ['the same address and range on another request', { confirmation: retype('2V5R') }],
  ])('a check passed for one request does not carry to %s', (_, props) => {
    const onPrimaryClick = vi.fn();
    const { rerender } = render(footer(props, onPrimaryClick));
    rerender(footer({ ...props, requestKey: 'request-2' }, onPrimaryClick));
    advanceTime(reviewTimeMs);
    expect(primary().hasAttribute('disabled')).toBe(true);
    fireEvent.click(primary());
    expect(onPrimaryClick).not.toHaveBeenCalled();
  });

  test.each<[string, Partial<FooterProps>]>([
    ['a blank statement', { confirmation: acknowledgeOf('', '') }],
    ['a retype range outside the value', { confirmation: retypeOf(address, 40, 4, '') }],
    ['a blank request key', { requestKey: ' ' }],
    ['a blank request key in single mode', { requestKey: '', isSingle: true }],
    ['a request key that is not a string', withRequestKey(7)],
    ['a blank request key with a statement', { requestKey: '', confirmation: acknowledge() }],
  ])('%s draws a fixed text tied to the disabled primary and no control', (_, props) => {
    render(footer(props));
    const message = screen.getByText('This check is unavailable');
    expect(primary().getAttribute('aria-describedby')).toBe(message.id);
    expect(primary().hasAttribute('disabled')).toBe(true);
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  test('retype shows only what was typed for this address and range, and reports typing with both', () => {
    const onEntryChange = vi.fn();
    const { rerender } = render(footer({ confirmation: retype('2V', onEntryChange) }));
    const input = screen.getByLabelText<HTMLInputElement>('Type the highlighted characters');
    expect(input.value).toBe('2V');
    expect(input.getAttribute('autocomplete')).toBe('off');
    fireEvent.change(input, { target: { value: '2V5' } });
    expect(onEntryChange).toHaveBeenLastCalledWith({
      typed: '2V5',
      requestKey,
      value: address,
      ...range,
    });
    rerender(footer({ confirmation: { ...retype('2V5R', onEntryChange), value: `${address}9` } }));
    expect(input.value).toBe('');
  });

  test.each([
    [' 2V5R', '2V5R'],
    ['2 V\t5\nR', '2V5R'],
    ['2V5RB9', '2V5R'],
    ['  2V', '2V'],
  ])(
    'retype drops white space as it is typed or pasted, then cuts to the length: %j',
    (entered, typed) => {
      const onEntryChange = vi.fn();
      render(footer({ confirmation: retype('', onEntryChange) }));
      expect(screen.getByRole('textbox').hasAttribute('maxlength')).toBe(false);
      fireEvent.change(screen.getByRole('textbox'), { target: { value: entered } });
      expect(onEntryChange).toHaveBeenLastCalledWith(expect.objectContaining({ typed }));
    }
  );

  test('retype names a mismatch in one live paragraph tied to the field', () => {
    const { container, rerender } = render(footer({ confirmation: retype('2V5') }));
    const input = screen.getByRole('textbox');
    const message = container.querySelector('p[aria-live="polite"]');
    expect(input.getAttribute('aria-describedby')).toBe(message?.id);
    expect(message?.textContent).toBe('');
    expect(input.getAttribute('aria-invalid')).toBe('false');
    rerender(footer({ confirmation: retype('2v5r') }));
    expect(container.querySelector('p[aria-live="polite"]')).toBe(message);
    expect(input.getAttribute('aria-describedby')).toBe(message?.id);
    expect(message?.textContent).toBe('These don’t match the highlighted characters.');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    rerender(footer({ confirmation: retype('2V5R') }));
    expect(message?.textContent).toBe('');
  });

  test('Enter in the retype field does not submit an enclosing form', () => {
    render(footer({ confirmation: retype('') }));
    expect(fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })).toBe(false);
    expect(fireEvent.keyDown(screen.getByRole('textbox'), { key: 'a' })).toBe(true);
  });
});

describe('ApprovalFooter blocked', () => {
  test('draws the reason as an alert tied to both buttons, and nothing else that signs', () => {
    const onSecondaryClick = vi.fn();
    const { container } = render(
      footer(
        {
          blockedReason: 'Leather won’t sign an output it can’t read.',
          confirmation: acknowledge(statement),
          reversibility: 'replaceable',
          outcome: 'Nothing moves.',
          isBusy: true,
        },
        vi.fn(),
        onSecondaryClick
      )
    );
    const reason = screen.getByText('Leather won’t sign an output it can’t read.');
    expect(screen.getByRole('alert').contains(reason)).toBe(true);
    expect(cancel().getAttribute('aria-describedby')).toBe(reason.id);
    expect(primary().getAttribute('aria-describedby')).toBe(reason.id);
    expect(primary().getAttribute('aria-busy')).toBe('false');
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.queryByText('Nothing moves.')).toBeNull();
    const buttons = Array.from(container.querySelectorAll('button'));
    expect(buttons.map(button => [button.textContent, button.disabled])).toEqual([
      ['Cancel', false],
      ['Approve', true],
    ]);
    fireEvent.click(cancel());
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('a blank reason still blocks and draws a fixed text', () => {
    render(footer({ blockedReason: ' ' }));
    expect(screen.getByRole('alert').textContent).toBe('Leather can’t sign this request.');
    expect(primary().hasAttribute('disabled')).toBe(true);
  });

  test('ties nothing to the buttons when not blocked', () => {
    render(footer({}));
    expect(cancel().hasAttribute('aria-describedby')).toBe(false);
    expect(primary().hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('ApprovalFooter cancel', () => {
  test.each<[string, Partial<FooterProps>]>([
    ['ready', {}],
    ['warned', { confirmation: acknowledge() }],
    ['blocked', { blockedReason: 'No.' }],
    ['busy', { isBusy: true }],
    ['disabled by the caller', { isPrimaryDisabled: true }],
  ])('is enabled and works at once when %s', (_, props) => {
    const onPrimaryClick = vi.fn();
    const onSecondaryClick = vi.fn();
    render(footer({ ...props, secondaryLabel: 'Reject' }, onPrimaryClick, onSecondaryClick));
    expect(cancel('Reject').hasAttribute('disabled')).toBe(false);
    fireEvent.click(cancel('Reject'));
    expect(onSecondaryClick).toHaveBeenCalledOnce();
    expect(onPrimaryClick).not.toHaveBeenCalled();
  });

  test('a double click calls it once', () => {
    const onSecondaryClick = vi.fn();
    render(footer({}, vi.fn(), onSecondaryClick));
    fireEvent.click(cancel(), { detail: 1 });
    fireEvent.click(cancel(), { detail: 2 });
    advanceTime(reviewTimeMs - 1);
    fireEvent.click(cancel(), { detail: 1 });
    expect(onSecondaryClick).toHaveBeenCalledOnce();
    advanceTime(1);
    fireEvent.click(cancel(), { detail: 3 });
    expect(onSecondaryClick).toHaveBeenCalledTimes(2);
  });

  test('a click queued behind a slow handler is ignored', () => {
    const onSecondaryClick = vi.fn(() => {
      vi.advanceTimersByTime(reviewTimeMs + 100);
    });
    render(footer({}, vi.fn(), onSecondaryClick));
    fireEvent.click(cancel());
    fireEvent.click(cancel());
    expect(onSecondaryClick).toHaveBeenCalledOnce();
    advanceTime(reviewTimeMs);
    fireEvent.click(cancel());
    expect(onSecondaryClick).toHaveBeenCalledTimes(2);
  });

  test('a first click that arrives with a higher click count cancels', () => {
    const onSecondaryClick = vi.fn();
    render(footer({}, vi.fn(), onSecondaryClick));
    fireEvent.click(cancel(), { detail: 2 });
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('a swallowed click followed by clicks with a higher click count cancels', () => {
    const onSecondaryClick = vi.fn();
    render(footer({ isSingle: true, isBusy: true }, vi.fn(), onSecondaryClick));
    advanceTime(reviewTimeMs / 2);
    fireEvent.click(cancel(), { detail: 1 });
    expect(onSecondaryClick).not.toHaveBeenCalled();
    advanceTime(reviewTimeMs / 2);
    fireEvent.click(cancel(), { detail: 2 });
    fireEvent.click(cancel(), { detail: 3 });
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test.each(['Enter', ' '])('ignores a repeated %j and a key that went down elsewhere', key => {
    render(footer({}));
    expect(fireEvent.keyDown(cancel(), { key, repeat: true })).toBe(false);
    expect(fireEvent.keyUp(cancel(), { key })).toBe(false);
    expect(fireEvent.keyDown(cancel(), { key })).toBe(true);
    expect(fireEvent.keyUp(cancel(), { key })).toBe(true);
    expect(fireEvent.keyUp(cancel(), { key })).toBe(false);
    fireEvent.keyDown(cancel(), { key });
    fireEvent.blur(cancel());
    expect(fireEvent.keyUp(cancel(), { key })).toBe(false);
    expect(fireEvent.keyDown(cancel(), { key: 'Tab', repeat: true })).toBe(true);
  });

  test('blank labels draw fixed texts', () => {
    render(footer({ primaryLabel: ' ', secondaryLabel: '' }));
    expect(primary('Confirm')).toBeTruthy();
    expect(cancel()).toBeTruthy();
  });
});

describe('ApprovalFooter single', () => {
  test('draws only the primary, disabled when the caller says so', () => {
    const onPrimaryClick = vi.fn();
    const { container, rerender } = render(
      footer({ isSingle: true, primaryLabel: 'Close' }, onPrimaryClick)
    );
    expect(Array.from(container.querySelectorAll('button')).map(b => b.textContent)).toEqual([
      'Close',
    ]);
    advanceTime(reviewTimeMs - 1);
    fireEvent.click(primary('Close'));
    expect(onPrimaryClick).not.toHaveBeenCalled();
    advanceTime(1);
    fireEvent.click(primary('Close'));
    expect(onPrimaryClick).toHaveBeenCalledOnce();
    rerender(footer({ isSingle: true, primaryLabel: 'Close', isPrimaryDisabled: true }));
    expect(primary('Close').hasAttribute('disabled')).toBe(true);
  });

  test('while busy draws only Cancel, which waits for the review time and calls the secondary handler', () => {
    const onPrimaryClick = vi.fn();
    const onSecondaryClick = vi.fn();
    const { container, rerender } = render(
      footer({ isSingle: true, primaryLabel: 'Close' }, onPrimaryClick, onSecondaryClick)
    );
    rerender(
      footer(
        { isSingle: true, primaryLabel: 'Close', isBusy: true },
        onPrimaryClick,
        onSecondaryClick
      )
    );
    expect(Array.from(container.querySelectorAll('button')).map(b => b.textContent)).toEqual([
      'Cancel',
    ]);
    advanceTime(reviewTimeMs - 1);
    fireEvent.click(cancel());
    expect(onSecondaryClick).not.toHaveBeenCalled();
    advanceTime(1);
    fireEvent.click(cancel());
    expect(onSecondaryClick).toHaveBeenCalledOnce();
    expect(onPrimaryClick).not.toHaveBeenCalled();
  });
});

interface FocusHostProps {
  props: Partial<FooterProps>;
  isFocusTakenOutside?: boolean;
}

function FocusHost({ props, isFocusTakenOutside }: FocusHostProps) {
  const outside = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (isFocusTakenOutside) outside.current?.focus();
  });
  return (
    <>
      <button ref={outside} type="button">
        Outside
      </button>
      {footer(props)}
    </>
  );
}

describe('ApprovalFooter focus', () => {
  test.each<[string, Partial<FooterProps>, () => HTMLElement, Partial<FooterProps>]>([
    [
      'the focused switch goes away',
      { confirmation: acknowledge() },
      () => screen.getByRole('switch'),
      { blockedReason: 'No.' },
    ],
    ['the focused primary is disabled', {}, () => primary(), { isBusy: true }],
    [
      'the focused retype field goes away',
      { confirmation: retype('') },
      () => screen.getByRole('textbox'),
      { blockedReason: 'No.' },
    ],
  ])('moves to the footer itself, never to an action, when %s', (_, before, target, after) => {
    const { container, rerender } = render(footer(before));
    act(() => target().focus());
    rerender(footer(after));
    expect(document.activeElement).toBe(container.querySelector('footer'));
  });

  test.each<[string, Partial<FooterProps>, () => HTMLElement, Partial<FooterProps>]>([
    ['Cancel', {}, () => cancel(), { hint: 'Changed' }],
    ['an enabled primary', {}, () => primary(), { hint: 'Changed' }],
    [
      'the retype field while typing',
      { confirmation: retype('2') },
      () => screen.getByRole('textbox'),
      { confirmation: retype('2V') },
    ],
  ])('leaves focus on %s', (_, before, target, after) => {
    const { rerender } = render(footer(before));
    act(() => target().focus());
    rerender(footer(after));
    expect(document.activeElement).toBe(target());
  });

  test.each([
    ['keeps', false, 'FOOTER'],
    ['clears', true, 'BODY'],
  ])('%s its focus memory on a blur when the window has focus: %s', (_, hasFocus, tagName) => {
    const { rerender } = render(footer({ confirmation: acknowledge() }));
    act(() => screen.getByRole('switch').focus());
    const windowFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(hasFocus);
    fireEvent.blur(screen.getByRole('switch'));
    windowFocus.mockRestore();
    rerender(footer({ blockedReason: 'No.' }));
    expect(document.activeElement?.tagName).toBe(tagName);
  });

  test('takes no focus on mount or on a change when it never had it', () => {
    const { rerender } = render(footer({ confirmation: acknowledge() }));
    rerender(footer({ blockedReason: 'No.' }));
    expect(document.activeElement).toBe(document.body);
  });

  test('leaves focus alone when it has moved outside the footer', () => {
    const { rerender } = render(<FocusHost props={{ confirmation: acknowledge() }} />);
    act(() => screen.getByRole('switch').focus());
    rerender(<FocusHost props={{ blockedReason: 'No.' }} isFocusTakenOutside />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Outside' }));
  });
});

describe('ApprovalFooter content', () => {
  test('draws totals from typed amounts, with the price age and the caption', () => {
    const { container } = render(
      footer({
        total: {
          amount: [
            { value: '0.01003000', symbol: 'sBTC' },
            { value: '0.003000', symbol: 'STX' },
          ],
          fiat: '$1,101.07',
          priced: 'Priced now',
        },
        secondaryTotal: {
          label: 'Fee',
          amount: { value: '0.003000', symbol: 'STX' },
          caption: '$0.01',
        },
      })
    );
    expect(container.textContent).toContain(
      'TotalPriced now0.01003000 sBTC0.003000 STX$1,101.07Fee0.003000 STX$0.01'
    );
  });

  test.each<[NonNullable<FooterProps['reversibility']>, string, string]>([
    ['replaceable', 'Can be sped up or replaced while pending', 'arrow-rotate-clockwise'],
    ['signed-copy', 'Once signed, it stays valid until it’s used', 'note-text'],
    ['proposal', 'Can be replaced by a newer proposal until it’s sent', 'pencil'],
    ['cycle-end', 'Can be ended from Leather, at the end of any cycle', 'settings-gear'],
  ])('writes the %s line with its own icon', (reversibility, copy, icon) => {
    render(footer({ reversibility }));
    const line = screen.getByText(copy);
    expect(line.previousElementSibling?.innerHTML).toContain(icon);
    expect(line.previousElementSibling?.hasAttribute('aria-hidden')).toBe(true);
  });

  test('prefers the given outcome over the fixed line, and reads a hint as a status', () => {
    render(footer({ reversibility: 'signed-copy', outcome: 'Nothing moves.', hint: 'Waiting.' }));
    expect(screen.getByText('Nothing moves.').previousElementSibling?.innerHTML).toContain(
      'note-text'
    );
    expect(screen.queryByText('Once signed, it stays valid until it’s used')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Waiting.');
  });

  test('uses the danger look only when asked, and sets its own text colour', () => {
    const { container, rerender } = render(footer({}));
    expect(primary().className).not.toContain('red.action-primary-default');
    expect(container.querySelector('footer')?.className).toContain('c_ink.text-primary');
    rerender(footer({ primaryIntent: 'danger' }));
    expect(primary().className).toContain('red.action-primary-default');
  });

  test('shows long labels and texts in full', () => {
    const { container } = render(
      footer({
        primaryLabel: longUnbroken,
        secondaryLabel: longUnbroken,
        blockedReason: longUnbroken,
        hint: longUnbroken,
        total: {
          label: longUnbroken,
          amount: { value: '1', symbol: longUnbroken },
          fiat: longUnbroken,
        },
      })
    );
    expect(screen.getAllByRole('button', { name: longUnbroken })).toHaveLength(2);
    shorteningStyles.forEach(style => expect(container.innerHTML).not.toContain(style));
  });
});

describe('ApprovalFooter outside a shell', () => {
  test('the blocked reason is an alert that takes no focus and has no tab stop', () => {
    render(footer({ blockedReason: 'Switch networks' }));
    const alert = screen.getByRole('alert');
    expect(alert.hasAttribute('tabindex')).toBe(false);
    expect(alert.className).not.toContain('focus');
    expect(document.activeElement).toBe(document.body);
  });

  test('is one block: texts, checks and buttons are direct parts of the same stack', () => {
    render(footer({ total: stxTotal, hint: 'Waiting for your Ledger' }));
    const parts = document.querySelector('footer')?.children;
    expect(parts).toHaveLength(1);
    expect(parts?.[0]?.textContent).toContain('Total');
    expect(parts?.[0]?.contains(primary())).toBe(true);
  });
});
