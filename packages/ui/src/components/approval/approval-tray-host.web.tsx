import {
  type MouseEvent,
  type PointerEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

const trayKeySettleMs = 600;
const trayQuietMs = 600;
const trayPressGuardMs = 1500;
const trayPressLinkMs = 350;
const trayPressDriftPx = 16;
const trayPointMarginPx = 24;
const traySelector = '[data-approval-tray]';
const trayControlSelector = 'button, a, input, [role=radio]';
const trayClosingControlSelector = 'button:not([role=radio]), a';

interface ApprovalTrayHost {
  element: HTMLElement | null;
  register(readReturnTarget: () => HTMLElement | null): () => void;
  accept(isDismiss: boolean, canFire: boolean): boolean;
}

const ApprovalTrayHostContext = createContext<ApprovalTrayHost | undefined>(undefined);

export const ApprovalTrayHostProvider = ApprovalTrayHostContext.Provider;

export function useApprovalTrayHost() {
  return useContext(ApprovalTrayHostContext);
}

export interface TrayQuietTimes {
  lastPressAt?: number;
  lastAcceptedAt?: number;
}

function isTrayQuiet(lastAt: number | undefined, now: number) {
  return lastAt === undefined || now - lastAt >= trayQuietMs;
}

export function readTrayEventTime() {
  return window.event?.timeStamp ?? performance.now();
}

export function takeTrayPress(
  times: TrayQuietTimes,
  now: number,
  isDismiss: boolean,
  canFire: boolean
) {
  const lastAt = isDismiss ? times.lastAcceptedAt : times.lastPressAt;
  const isAccepted = canFire && isTrayQuiet(lastAt, now);
  times.lastPressAt = now;
  if (isAccepted) times.lastAcceptedAt = now;
  return isAccepted;
}

interface PressBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface TrayPress {
  x: number;
  y: number;
  box: PressBox;
  isDown: boolean;
  releasedAt?: number;
}

interface TrayPressGuard {
  x: number;
  y: number;
  box: PressBox;
  shellBox?: PressBox | null;
  until: number;
}

interface TrayClose {
  at: number;
  returnTarget: HTMLElement | null;
  freshKeys: Set<string>;
  guard?: TrayPressGuard;
}

interface TrayGate {
  openCount: number;
  dropUntil: number;
  quiet: TrayQuietTimes;
  closedBy?: Event;
  focusTarget?: HTMLElement | null;
  press?: TrayPress;
  acceptedPress?: TrayPress;
  close?: TrayClose;
}

function isInsideTray(target: EventTarget | null) {
  return target instanceof Element && target.closest(traySelector) !== null;
}

function isInsideBox(box: PressBox, x: number, y: number) {
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

function growBox(box: PressBox, margin: number) {
  return {
    left: box.left - margin,
    top: box.top - margin,
    right: box.right + margin,
    bottom: box.bottom + margin,
  };
}

function readPressBox(target: EventTarget, x: number, y: number) {
  const control = target instanceof Element ? target.closest(trayControlSelector) : null;
  if (!control) return growBox({ left: x, top: y, right: x, bottom: y }, trayPointMarginPx);
  return growBox(control.getBoundingClientRect(), trayPressDriftPx);
}

function readShellBox(x: number, y: number) {
  const control = document.elementFromPoint(x, y)?.closest(trayControlSelector);
  return control ? growBox(control.getBoundingClientRect(), trayPressDriftPx) : null;
}

function isPressLinked(press: TrayPress | undefined, now: number) {
  if (!press) return false;
  if (press.isDown) return true;
  return press.releasedAt !== undefined && now - press.releasedAt <= trayPressLinkMs;
}

function readLiveGuard(gate: TrayGate, now: number) {
  const guard = gate.close?.guard;
  if (!gate.close || !guard) return undefined;
  if (now < guard.until) return guard;
  gate.close.guard = undefined;
  return undefined;
}

function isOnGuardedSpot(guard: TrayPressGuard, x: number, y: number) {
  if (isInsideBox(guard.box, x, y)) return true;
  if (guard.shellBox === undefined) guard.shellBox = readShellBox(guard.x, guard.y);
  return guard.shellBox !== null && isInsideBox(guard.shellBox, x, y);
}

function isActivationKey(key: string) {
  return key === 'Enter' || key === ' ';
}

function isClosingKey(event: KeyboardEvent) {
  if (event.key === 'Escape') return true;
  if (!isActivationKey(event.key) || !isInsideTray(event.target)) return false;
  return (
    event.target instanceof Element && event.target.closest(trayClosingControlSelector) !== null
  );
}

function shouldDropFreshKey(close: TrayClose, event: ReactKeyboardEvent, now: number) {
  if (now - close.at >= trayKeySettleMs) return false;
  if (event.key === 'Escape') return true;
  return isActivationKey(event.key) && event.target === close.returnTarget;
}

export function useApprovalTrayGate() {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [trayCount, setTrayCount] = useState(0);
  const gate = useRef<TrayGate>({ openCount: 0, dropUntil: 0, quiet: {} });

  const register = useCallback((readReturnTarget: () => HTMLElement | null) => {
    const opened = gate.current;
    const isNewOpen = opened.openCount === 0 && opened.closedBy !== window.event;
    if (isNewOpen) opened.quiet.lastAcceptedAt = undefined;
    opened.openCount += 1;
    setTrayCount(count => count + 1);
    return () => {
      const state = gate.current;
      state.openCount -= 1;
      setTrayCount(count => count - 1);
      if (state.openCount > 0) return;
      state.closedBy = window.event;
      const now = performance.now();
      const until = now + trayPressGuardMs;
      const linked = isPressLinked(state.press, now) ? state.press : undefined;
      const press = state.acceptedPress ?? linked;
      const returnTarget = readReturnTarget();
      state.focusTarget = returnTarget;
      state.close = {
        at: now,
        returnTarget,
        freshKeys: new Set(),
        guard: press ? { x: press.x, y: press.y, box: press.box, until } : undefined,
      };
      state.dropUntil = state.press?.isDown ? until : 0;
      state.press = undefined;
      state.acceptedPress = undefined;
    };
  }, []);

  const accept = useCallback((isDismiss: boolean, canFire: boolean) => {
    const state = gate.current;
    const now = readTrayEventTime();
    const isAccepted = takeTrayPress(state.quiet, now, isDismiss, canFire);
    if (isAccepted) state.acceptedPress = isPressLinked(state.press, now) ? state.press : undefined;
    return isAccepted;
  }, []);

  useLayoutEffect(() => {
    if (trayCount > 0) return;
    gate.current.focusTarget?.focus();
    gate.current.focusTarget = undefined;
  }, [trayCount]);

  useEffect(() => {
    function forgetPress(event: KeyboardEvent) {
      const state = gate.current;
      if (isClosingKey(event) && !state.press?.isDown) state.press = undefined;
    }
    document.addEventListener('keydown', forgetPress, true);
    return () => document.removeEventListener('keydown', forgetPress, true);
  }, []);

  const host = useMemo(() => ({ element, register, accept }), [element, register, accept]);

  const handlers = useMemo(() => {
    function isDropping(target: EventTarget) {
      return performance.now() < gate.current.dropUntil && !isInsideTray(target);
    }
    return {
      onPointerDownCapture(event: PointerEvent) {
        const state = gate.current;
        if (isInsideTray(event.target)) {
          state.dropUntil = 0;
          state.press = {
            x: event.clientX,
            y: event.clientY,
            box: readPressBox(event.target, event.clientX, event.clientY),
            isDown: true,
          };
          return;
        }
        const guard = readLiveGuard(state, performance.now());
        const isOnSpot =
          guard !== undefined && isOnGuardedSpot(guard, event.clientX, event.clientY);
        state.dropUntil = guard && isOnSpot ? guard.until : 0;
        if (guard && !isOnSpot && state.close) state.close.guard = undefined;
        if (!isOnSpot) return;
        event.preventDefault();
        event.stopPropagation();
      },
      onPointerMoveCapture(event: PointerEvent) {
        const state = gate.current;
        const guard = state.close?.guard;
        if (!state.close || !guard || event.buttons !== 0) return;
        if (!isOnGuardedSpot(guard, event.clientX, event.clientY)) state.close.guard = undefined;
      },
      onPointerLeave(event: PointerEvent) {
        const state = gate.current;
        const hasHoveringPointer = event.pointerType === 'mouse' && event.buttons === 0;
        if (state.close && hasHoveringPointer) state.close.guard = undefined;
      },
      onPointerUpCapture(event: PointerEvent) {
        const state = gate.current;
        if (state.press) {
          state.press.isDown = false;
          state.press.releasedAt = performance.now();
        }
        if (isDropping(event.target)) event.stopPropagation();
      },
      onPointerCancelCapture() {
        const state = gate.current;
        state.press = undefined;
        state.dropUntil = 0;
      },
      onMouseDownCapture(event: MouseEvent) {
        if (!isDropping(event.target)) return;
        event.preventDefault();
        event.stopPropagation();
      },
      onMouseUpCapture(event: MouseEvent) {
        if (isDropping(event.target)) event.stopPropagation();
      },
      onClickCapture(event: MouseEvent) {
        if (event.detail === 0) return;
        const isDropped = isDropping(event.target);
        gate.current.dropUntil = 0;
        if (!isDropped) return;
        event.preventDefault();
        event.stopPropagation();
      },
      onKeyDownCapture(event: ReactKeyboardEvent) {
        const state = gate.current;
        const { close } = state;
        if (state.openCount > 0 || !close) return;
        const isDropped = event.repeat
          ? !close.freshKeys.has(event.key)
          : shouldDropFreshKey(close, event, performance.now());
        if (!isDropped) {
          close.freshKeys.add(event.key);
          return;
        }
        close.freshKeys.delete(event.key);
        event.preventDefault();
        event.stopPropagation();
      },
    };
  }, []);

  return { isCovered: trayCount > 0, host, handlers, setElement };
}
