import { describe, expect, test } from 'vitest';

import {
  type RunnerEvent,
  type RunnerState,
  initialActions,
  initialRunner,
  runnerReduce,
  stepLine,
} from './flow-runner';

const steps = [
  { label: 'Home' },
  { label: 'Review', action: 'continue', target: 'continue' },
  { label: 'Sending', action: 'confirm', target: 'confirm' },
  { label: 'Sent', action: 'settled', auto: true },
];

function run(events: RunnerEvent[], from: RunnerState = initialRunner(steps)) {
  return events.reduce((state, event) => runnerReduce(steps, state, event), from);
}

function user(action: string): RunnerEvent {
  return { type: 'action', action, source: 'user' };
}

function auto(action: string): RunnerEvent {
  return { type: 'action', action, source: 'auto' };
}

describe('flow runner', () => {
  test('starts paused on the first step', () => {
    expect(initialRunner(steps)).toEqual({
      step: 0,
      from: 0,
      run: 0,
      status: 'paused',
      offScript: false,
    });
    expect(stepLine(steps, initialRunner(steps)).text).toBe('Step 1 of 4 · Home');
  });

  test('play advances one step at a time and ends on the last step', () => {
    const playing = run([{ type: 'play' }, { type: 'advance' }]);
    expect(playing).toMatchObject({ step: 1, status: 'playing' });
    const ended = run([{ type: 'advance' }, auto('settled')], playing);
    expect(ended).toMatchObject({ step: 3, status: 'ended' });
    expect(run([{ type: 'advance' }], ended)).toBe(ended);
  });

  test('replay after the end starts a new run from the first step', () => {
    const ended = run([
      { type: 'play' },
      { type: 'advance' },
      { type: 'advance' },
      { type: 'advance' },
    ]);
    expect(run([{ type: 'play' }], ended)).toMatchObject({ step: 0, run: 1, status: 'playing' });
  });

  test('pause stops play and keeps the step', () => {
    expect(run([{ type: 'play' }, { type: 'advance' }, { type: 'pause' }])).toMatchObject({
      step: 1,
      status: 'paused',
    });
  });

  test('a click that matches the next step pauses and follows along', () => {
    expect(run([{ type: 'play' }, user('continue')])).toMatchObject({
      step: 1,
      status: 'paused',
      offScript: false,
    });
  });

  test('a click that leaves the script pauses and marks it off script', () => {
    const off = run([{ type: 'play' }, { type: 'advance' }, user('back')]);
    expect(off).toMatchObject({ step: 1, status: 'paused', offScript: true });
    expect(stepLine(steps, off)).toEqual({ text: 'Off script', offScript: true });
    expect(run([user('confirm'), { type: 'advance' }], off)).toMatchObject({ step: 1 });
    expect(run([{ type: 'play' }], off)).toMatchObject({
      step: 0,
      run: 1,
      status: 'playing',
      offScript: false,
    });
  });

  test('something the prototype does by itself advances without pausing', () => {
    const sending = run([{ type: 'play' }, { type: 'advance' }, { type: 'advance' }]);
    expect(run([auto('unrelated')], sending)).toBe(sending);
    expect(run([auto('settled')], sending)).toMatchObject({ step: 3, status: 'ended' });
  });

  test('going to a step starts a new run there, paused', () => {
    const at = run([{ type: 'play' }, { type: 'goto', step: 2 }]);
    expect(at).toMatchObject({ step: 2, from: 2, run: 1, status: 'paused' });
    expect(initialActions(steps, at.from)).toEqual(['continue', 'confirm']);
    expect(run([{ type: 'goto', step: 99 }])).toMatchObject({ step: 3, status: 'ended' });
    expect(run([{ type: 'restart' }], at)).toMatchObject({ step: 0, from: 0, run: 2 });
  });

  test('a flow without steps is free exploration: never plays, never off script', () => {
    const free = initialRunner([]);
    expect(runnerReduce([], free, { type: 'play' })).toBe(free);
    expect(runnerReduce([], free, user('anything'))).toMatchObject({ offScript: false });
    expect(stepLine([], free).text).toBe('Free exploration');
  });
});
