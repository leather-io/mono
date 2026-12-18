import type { PrototypeActionSource, PrototypeFlowStep } from './exploration-modes';

export const stepMs = 1600;
export const markMs = 400;
export const autoStepTimeoutMs = 8000;

type RunnerStatus = 'paused' | 'playing' | 'ended';

export interface RunnerState {
  step: number;
  from: number;
  run: number;
  status: RunnerStatus;
  offScript: boolean;
}

export type RunnerEvent =
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'restart' }
  | { type: 'advance' }
  | { type: 'goto'; step: number }
  | { type: 'action'; action: string; source: PrototypeActionSource };

type Steps = readonly Pick<PrototypeFlowStep, 'action'>[];

function lastStep(steps: Steps) {
  return Math.max(0, steps.length - 1);
}

function isScripted(steps: Steps) {
  return steps.length > 1;
}

function statusAt(steps: Steps, step: number, otherwise: RunnerStatus): RunnerStatus {
  return isScripted(steps) && step >= lastStep(steps) ? 'ended' : otherwise;
}

export function initialRunner(steps: Steps, step = 0): RunnerState {
  const start = Math.min(Math.max(step, 0), lastStep(steps));
  return {
    step: start,
    from: start,
    run: 0,
    status: start > 0 ? statusAt(steps, start, 'paused') : 'paused',
    offScript: false,
  };
}

function startAt(steps: Steps, state: RunnerState, step: number, status: RunnerStatus) {
  const start = Math.min(Math.max(step, 0), lastStep(steps));
  return {
    step: start,
    from: start,
    run: state.run + 1,
    status: start > 0 ? statusAt(steps, start, status) : status,
    offScript: false,
  };
}

export function runnerReduce(steps: Steps, state: RunnerState, event: RunnerEvent): RunnerState {
  const expected = steps[state.step + 1]?.action;
  switch (event.type) {
    case 'play':
      if (!isScripted(steps)) return state;
      if (state.status === 'ended' || state.offScript) return startAt(steps, state, 0, 'playing');
      return { ...state, status: 'playing' };
    case 'pause':
      return state.status === 'playing' ? { ...state, status: 'paused' } : state;
    case 'restart':
      return startAt(steps, state, 0, 'paused');
    case 'goto':
      return startAt(steps, state, event.step, 'paused');
    case 'advance': {
      if (state.offScript || state.step >= lastStep(steps)) return state;
      const step = state.step + 1;
      return { ...state, step, status: statusAt(steps, step, state.status) };
    }
    case 'action': {
      const matches = !state.offScript && expected !== undefined && expected === event.action;
      if (event.source === 'auto') {
        if (!matches) return state;
        const step = state.step + 1;
        return { ...state, step, status: statusAt(steps, step, state.status) };
      }
      const status: RunnerStatus = state.status === 'playing' ? 'paused' : state.status;
      if (!isScripted(steps) || state.offScript) return { ...state, status };
      if (!matches) return { ...state, status: 'paused', offScript: true };
      const step = state.step + 1;
      return { ...state, step, status: statusAt(steps, step, status) };
    }
    default:
      return state;
  }
}

export function initialActions(steps: readonly PrototypeFlowStep[], upTo: number) {
  return steps.slice(1, upTo + 1).flatMap(step => (step.action ? [step.action] : []));
}

interface StepLine {
  text: string;
  offScript: boolean;
}

export function stepLine(steps: readonly PrototypeFlowStep[], state: RunnerState): StepLine {
  if (steps.length < 2) return { text: 'Free exploration', offScript: false };
  if (state.offScript) return { text: 'Off script', offScript: true };
  const label = steps[state.step]?.label ?? '';
  return { text: `Step ${state.step + 1} of ${steps.length} · ${label}`, offScript: false };
}
