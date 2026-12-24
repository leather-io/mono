import { type ReactNode, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';

import { css } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import {
  ArrowRotateClockwiseIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Pressable,
} from '@leather.io/ui';

import type { PrototypeFlow, PrototypeHandle, PrototypeLink } from './exploration-modes';
import {
  type RunnerEvent,
  type RunnerState,
  autoStepTimeoutMs,
  initialActions,
  initialRunner,
  markMs,
  runnerReduce,
  stepLine,
  stepMs,
} from './flow-runner';
import { PrototypeAsideProvider } from './prototype-aside';
import { PrototypeMap } from './prototype-map';
import { type TargetRect, measureTarget } from './prototype-target';
import { plainPressable } from './rail';
import { ScaleToFit, useFitScale } from './scale-to-fit';

const markerClass = css({
  position: 'absolute',
  pointerEvents: 'none',
  zIndex: 6,
  borderWidth: '2px',
  borderStyle: 'solid',
  borderColor: 'blue.action-primary-default',
  borderRadius: 'xs',
  opacity: 0,
  transform: 'scale(1.08)',
  transitionProperty: 'opacity, transform',
  transitionDuration: '200ms',
  transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
  '&[data-on=true]': { opacity: 1, transform: 'scale(1)' },
  '@media (prefers-reduced-motion: reduce)': {
    transitionProperty: 'none',
    transform: 'none',
    '&[data-on=true]': { transform: 'none' },
  },
});

const asideClass = css({
  pt: 'space.04',
  '&:has(> [data-prototype-aside]:empty)': { display: 'none' },
});

interface MarkedFrameProps {
  target: string | undefined;
  onInterrupt(): void;
  aside?: boolean;
  children: ReactNode;
}

function MarkedFrame({ target, onInterrupt, aside = false, children }: MarkedFrameProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scale = useFitScale();
  const [rect, setRect] = useState<TargetRect>();
  const [on, setOn] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !target) return;
    setRect(measureTarget(root, target, scale));
    const frame = window.requestAnimationFrame(() => setOn(true));
    return () => {
      window.cancelAnimationFrame(frame);
      setOn(false);
      setRect(undefined);
    };
  }, [target, scale]);

  return (
    <Box
      ref={rootRef}
      position="relative"
      className={aside ? asideClass : undefined}
      onPointerDownCapture={onInterrupt}
      data-prototype-frame={aside ? undefined : ''}
    >
      {children}
      {rect ? (
        <div
          aria-hidden
          className={markerClass}
          data-on={on}
          data-prototype-marker={target}
          style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
        />
      ) : null}
    </Box>
  );
}

const controlHeight = '32px';

interface ControlProps {
  label: string;
  title?: string;
  disabled?: boolean;
  icon?: boolean;
  onClick(): void;
  children: ReactNode;
  'data-control': string;
}

function Control({ label, title, disabled, icon, onClick, children, ...rest }: ControlProps) {
  return (
    <Pressable
      {...plainPressable}
      type="button"
      aria-label={label}
      title={title ?? label}
      disabled={disabled}
      onClick={onClick}
      data-prototype-control={rest['data-control']}
      display="flex"
      alignItems="center"
      justifyContent="center"
      gap="space.02"
      flexShrink={0}
      style={{ height: controlHeight, width: icon ? controlHeight : 'auto' }}
      px={icon ? '0' : 'space.04'}
      borderWidth={1}
      borderStyle="solid"
      borderColor="ink.border-default"
      borderRadius="round"
      bg="ink.background-primary"
      color="ink.text-primary"
      textStyle="label.03"
      cursor="pointer"
      _hover={{ bg: 'ink.component-background-hover' }}
      _disabled={{ opacity: 0.4, cursor: 'default', _hover: { bg: 'ink.background-primary' } }}
      _focusVisible={{ outline: 'focus', outlineOffset: '2px' }}
    >
      {children}
    </Pressable>
  );
}

// The Leather icon set has no play or pause glyph, so the playground chrome
// draws its own at the small icon size, in the control's ink.
function PlayGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M5 3.2v9.6a.6.6 0 0 0 .92.5l7.3-4.8a.6.6 0 0 0 0-1l-7.3-4.8a.6.6 0 0 0-.92.5Z" />
    </svg>
  );
}

function PauseGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <rect x="4" y="3" width="3" height="10" rx="0.75" />
      <rect x="9" y="3" width="3" height="10" rx="0.75" />
    </svg>
  );
}

function PlayIcon({ state }: { state: RunnerState }) {
  if (state.status === 'playing') return <PauseGlyph />;
  if (state.status === 'ended') return <ArrowRotateClockwiseIcon variant="small" />;
  return <PlayGlyph />;
}

function playLabel(state: RunnerState) {
  if (state.status === 'playing') return 'Pause';
  if (state.status === 'ended') return 'Replay';
  return 'Play';
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.closest('input, select, textarea') !== null;
}

function isInteractive(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return isTyping(target) || target.closest('button, a, summary') !== null;
}

interface SegmentProps {
  label: string;
  options: string[];
  value: string;
  onChange(value: string): void;
}

function Segment({ label, options, value, onChange }: SegmentProps) {
  return (
    <Flex
      role="group"
      aria-label={label}
      alignItems="center"
      gap="2px"
      bg="ink.component-background-default"
      borderRadius="round"
      p="2px"
    >
      {options.map(option => (
        <Pressable
          key={option}
          {...plainPressable}
          type="button"
          aria-pressed={option === value}
          bg={option === value ? 'ink.background-primary' : 'transparent'}
          color={option === value ? 'ink.text-primary' : 'ink.text-secondary'}
          boxShadow={option === value ? '0 1px 2px rgba(0, 0, 0, 0.12)' : undefined}
          borderRadius="round"
          alignItems="center"
          justifyContent="center"
          flex="none"
          width="auto"
          px="space.03"
          height="28px"
          textStyle="label.03"
          cursor="pointer"
          whiteSpace="nowrap"
          _hover={{ color: 'ink.text-primary' }}
          onClick={() => onChange(option)}
        >
          {option}
        </Pressable>
      ))}
    </Flex>
  );
}

const controls = css({
  display: 'grid',
  gridTemplateColumns: '1fr minmax(0, 1fr) 1fr',
  alignItems: 'center',
  gap: 'space.02',
  width: '100%',
  px: 'space.03',
  py: 'space.03',
  flexShrink: 0,
  borderTopWidth: 1,
  borderColor: 'ink.border-default',
  bg: 'ink.background-primary',
  '@container (max-width: 860px)': {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
});

interface PrototypeRun {
  start: string | undefined;
  count: number;
}

interface PrototypeModeProps {
  flow: PrototypeFlow;
  flows?: PrototypeFlow[];
  today?: ReactNode;
  initialStep: number;
  frameLabel: string;
  onStep(step: number): void;
  renderFrame(run: PrototypeRun, link: PrototypeLink): ReactNode;
}

export function PrototypeMode(props: PrototypeModeProps) {
  return <PrototypeRunner key={props.flow.id} {...props} />;
}

function PrototypeRunner({
  flow,
  flows = [flow],
  today,
  initialStep,
  frameLabel,
  onStep,
  renderFrame,
}: PrototypeModeProps) {
  const { steps } = flow;
  const [state, dispatch] = useReducer(
    (current: RunnerState, event: RunnerEvent) => runnerReduce(steps, current, event),
    initialRunner(steps, initialStep)
  );
  const [marked, setMarked] = useState<string>();
  const [aside, setAside] = useState<HTMLDivElement | null>(null);
  const handleRef = useRef<PrototypeHandle>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const scripted = steps.length > 1;
  const [query, setQuery] = useSearchParams();
  const canMap = flows.some(item => item.steps.length > 1);
  const map = canMap && query.get('map') === '1';
  const [zoom, setZoom] = useState('Fit');
  function changeView(view: string) {
    dispatch({ type: 'pause' });
    const updated = new URLSearchParams(query);
    if (view === 'Flow map') updated.set('map', '1');
    else updated.delete('map');
    setQuery(updated, { replace: true, preventScrollReset: true });
  }
  const next = steps[state.step + 1];
  const line = stepLine(steps, state);

  const link = useMemo<PrototypeLink>(
    () => ({
      initialActions: initialActions(steps, state.from),
      connect(handle) {
        handleRef.current = handle;
        return () => {
          if (handleRef.current === handle) handleRef.current = null;
        };
      },
      onAction(action, source) {
        dispatch({ type: 'action', action, source });
      },
    }),
    [steps, state.from]
  );

  const onStepRef = useRef(onStep);
  useEffect(() => {
    onStepRef.current = onStep;
  });
  const reportedStep = useRef(state.step);
  useEffect(() => {
    if (reportedStep.current === state.step) return;
    reportedStep.current = state.step;
    onStepRef.current(state.step);
  }, [state.step]);

  useEffect(() => {
    if (state.status !== 'playing') return;
    const current = steps[state.step];
    const upcoming = steps[state.step + 1];
    if (!current || !upcoming?.action) return;
    const { action, target, auto } = upcoming;
    const timers: number[] = [];
    if (auto) {
      timers.push(
        window.setTimeout(() => {
          handleRef.current?.perform(action, { instant: true });
          dispatch({ type: 'advance' });
        }, current.waitMs ?? autoStepTimeoutMs)
      );
    } else {
      const dwell = Math.max(current.waitMs ?? stepMs, markMs);
      timers.push(
        window.setTimeout(() => setMarked(target), dwell - markMs),
        window.setTimeout(() => {
          setMarked(undefined);
          handleRef.current?.perform(action);
          dispatch({ type: 'advance' });
        }, dwell)
      );
    }
    return () => {
      timers.forEach(timer => window.clearTimeout(timer));
      setMarked(undefined);
    };
  }, [state.status, state.step, state.run, steps]);

  function togglePlay() {
    dispatch({ type: state.status === 'playing' ? 'pause' : 'play' });
  }

  function stepForward() {
    if (!next?.action || state.offScript) return;
    dispatch({ type: 'pause' });
    handleRef.current?.perform(next.action, { instant: Boolean(next.auto) });
    dispatch({ type: 'advance' });
  }

  function stepBack() {
    if (state.step > 0 && !state.offScript) dispatch({ type: 'goto', step: state.step - 1 });
  }

  function onKey(event: KeyboardEvent) {
    if (map || event.metaKey || event.ctrlKey || event.altKey || !scripted) return;
    if (event.target instanceof Node && frameRef.current?.contains(event.target)) return;
    if (event.key === ' ') {
      if (isInteractive(event.target)) return;
      togglePlay();
    } else if (isTyping(event.target)) return;
    else if (event.key === 'ArrowRight') stepForward();
    else if (event.key === 'ArrowLeft') stepBack();
    else return;
    event.preventDefault();
  }

  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <Flex
      direction="column"
      alignItems="center"
      gap="space.04"
      height="100%"
      containerType="inline-size"
      pt="space.04"
      data-prototype-mode={flow.id}
      data-prototype-status={state.status}
      data-prototype-step={state.offScript ? 'off-script' : state.step}
    >
      {map ? (
        <PrototypeMap
          flows={flows}
          current={flow.id}
          step={state.offScript ? -1 : state.step}
          search={query.toString()}
        />
      ) : null}
      <Flex
        direction="column"
        width="100%"
        minHeight="0"
        flex="1"
        px="space.04"
        display={map ? 'none' : 'flex'}
      >
        <ScaleToFit
          fitHeight
          scale={zoom === 'Fit' ? undefined : Number.parseInt(zoom, 10) / 100}
          below={
            <MarkedFrame aside target={marked} onInterrupt={() => dispatch({ type: 'pause' })}>
              <Flex ref={setAside} justifyContent="center" data-prototype-aside />
            </MarkedFrame>
          }
        >
          <Flex gap="space.05" alignItems="start">
            {today}
            <Stack gap="space.02" alignItems="center">
              <styled.span textStyle="caption.01" color="ink.text-secondary">
                {frameLabel}
              </styled.span>
              <Box ref={frameRef}>
                <MarkedFrame target={marked} onInterrupt={() => dispatch({ type: 'pause' })}>
                  <PrototypeAsideProvider value={aside}>
                    {renderFrame({ start: flow.start, count: state.run }, link)}
                  </PrototypeAsideProvider>
                </MarkedFrame>
              </Box>
            </Stack>
          </Flex>
        </ScaleToFit>
      </Flex>
      <div className={controls} data-prototype-controls>
        <Flex
          gap="space.02"
          alignItems="center"
          justifySelf="start"
          flexWrap="wrap"
          justifyContent="center"
        >
          {canMap ? (
            <Segment
              label="Prototype view"
              options={['Player', 'Flow map']}
              value={map ? 'Flow map' : 'Player'}
              onChange={changeView}
            />
          ) : null}
          {!map && scripted ? (
            <Control label={playLabel(state)} data-control="play" onClick={togglePlay}>
              <PlayIcon state={state} />
              {playLabel(state)}
            </Control>
          ) : null}
          {!map ? (
            <Control
              icon
              label="Restart"
              data-control="restart"
              onClick={() => dispatch({ type: 'restart' })}
            >
              <ArrowRotateClockwiseIcon variant="small" />
            </Control>
          ) : null}
        </Flex>
        {map ? (
          <styled.span textAlign="center" textStyle="caption.01" color="ink.text-secondary">
            Choose a step to open the player
          </styled.span>
        ) : (
          <>
            <Flex alignItems="center" justifyContent="center" gap="space.02" minWidth="0">
              {scripted ? (
                <Control
                  icon
                  label="Previous step"
                  title="Previous step (←)"
                  data-control="previous"
                  disabled={state.step === 0 || state.offScript}
                  onClick={stepBack}
                >
                  <ChevronLeftIcon variant="small" />
                </Control>
              ) : null}
              <styled.span
                textStyle="label.03"
                color="ink.text-primary"
                textAlign="center"
                aria-live="polite"
                data-prototype-indicator
              >
                {line.text}
              </styled.span>
              {scripted ? (
                <Control
                  icon
                  label="Next step"
                  title="Next step (→)"
                  data-control="next"
                  disabled={!next || state.offScript}
                  onClick={stepForward}
                >
                  <ChevronRightIcon variant="small" />
                </Control>
              ) : null}
            </Flex>
            <Box justifySelf="end">
              <Segment
                label="Zoom"
                options={['Fit', '100%', '75%']}
                value={zoom}
                onChange={setZoom}
              />
            </Box>
          </>
        )}
      </div>
    </Flex>
  );
}
