import { type ComponentProps, Fragment, type RefObject, act, createRef } from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ApprovalFooter } from './approval-footer.web';
import { ApprovalHeader } from './approval-header.web';
import { ApprovalOptionsProvider } from './approval-options.web';
import { ApprovalShell } from './approval-shell.web';
import { ApprovalPanel, ApprovalTray, readScrollStart } from './approval-tray.web';

type TrayProps = ComponentProps<typeof ApprovalTray>;
type FooterProps = ComponentProps<typeof ApprovalFooter>;

const reviewTimeMs = 600;
const quietMs = 600;
const burstGapMs = 150;
const burstLength = 12;
const earlyPressMs = 200;
const armTimeMs = 860;
const keySettleMs = 600;
const pressGuardMs = 1500;
const pressLinkMs = 350;
const holdDurationMs = 1200;
const frameMs = 10;
const bodyFloor = 120;
const partHeight = 60;
const roomyMax = 500;
const roomHeight = 640;
const longContent = 2000;
const thresholdMax = partHeight + bodyFloor + partHeight;
const pageRoom = partHeight + bodyFloor + partHeight;
const driftPx = 16;
const pointMarginPx = 24;
const controlWidth = 150;
const controlHeight = 48;
const fullHeight = '100%';
const farAway = 300;
const blockedReason = 'Leather won’t sign requests from a reported site.';
const longUnbroken = 'x'.repeat(180);
const layout = {
  max: roomyMax,
  room: roomHeight,
  header: partHeight,
  footer: partHeight,
  content: longContent,
};
const resizeCallbacks: (() => void)[] = [];

class ResizeObserverStub {
  constructor(callback: ResizeObserverCallback) {
    resizeCallbacks.push(() => callback([], this));
  }
  observe() {
    return undefined;
  }
  unobserve() {
    return undefined;
  }
  disconnect() {
    return undefined;
  }
}

function resize(patch: Partial<typeof layout>) {
  Object.assign(layout, patch);
  act(() => resizeCallbacks.forEach(callback => callback()));
}

function advanceTime(durationMs: number) {
  act(() => {
    vi.advanceTimersByTime(durationMs);
  });
}

function dialog() {
  return screen.getByRole('dialog');
}

function trayBody() {
  const body = dialog().querySelector<HTMLElement>('[data-approval-tray-body]');
  if (!body) throw new Error('The tray body is missing');
  return body;
}

function trayFrame() {
  const frame = trayBody().parentElement;
  if (!frame) throw new Error('The tray frame is missing');
  return frame;
}

function visibleTitle() {
  const title = trayFrame().querySelector<HTMLElement>('p[tabindex="-1"]');
  if (!title) throw new Error('The tray title is missing');
  return title;
}

function isTrayBody(element: Element) {
  return element.hasAttribute('data-approval-tray-body');
}

function isTrayRoom(element: Element) {
  return element.firstElementChild?.getAttribute('role') === 'dialog';
}

function bodyHeight(body: Element) {
  const sheet = body.closest<HTMLElement>('[role=dialog]');
  const cap = sheet?.style.maxHeight === fullHeight ? layout.room : layout.max;
  return Math.max(0, Math.min(layout.content, cap - layout.header - layout.footer));
}

function tray(props: Partial<TrayProps> = {}, returnFocusRef?: RefObject<HTMLElement | null>) {
  return (
    <ApprovalTray
      title="Network fee"
      action={{ label: 'Apply fee', onClick: vi.fn() }}
      returnFocusRef={returnFocusRef ?? createRef<HTMLElement>()}
      onDismiss={vi.fn()}
      {...props}
    >
      {props.children ?? <p>Tray content</p>}
    </ApprovalTray>
  );
}

function trayButton(name: string) {
  return screen.getByRole('button', { name });
}

interface ShellOptions {
  footer?: Partial<FooterProps>;
  overlay?: TrayProps['children'];
  content?: TrayProps['children'];
  isLaunching?: boolean;
  onPrimaryClick?(): void;
  onSecondaryClick?(): void;
}

function shell({
  footer,
  overlay,
  content,
  isLaunching,
  onPrimaryClick = vi.fn(),
  onSecondaryClick = vi.fn(),
}: ShellOptions = {}) {
  return (
    <ApprovalOptionsProvider isSolo={false}>
      <ApprovalShell
        title="Send BTC"
        isLaunching={isLaunching}
        overlay={overlay}
        header={
          <ApprovalHeader
            requester={{ origin: 'https://app.bitflow.finance', connection: 'connected' }}
            network={{ id: 'mainnet', name: 'Mainnet' }}
          />
        }
        footer={
          <ApprovalFooter
            requestKey="request-1"
            primaryLabel="Approve"
            onPrimaryClick={onPrimaryClick}
            onSecondaryClick={onSecondaryClick}
            {...footer}
          />
        }
      >
        <button type="button">Change fee</button>
        {content}
      </ApprovalShell>
    </ApprovalOptionsProvider>
  );
}

function region() {
  const section = document.querySelector('[data-approval-shell]');
  if (!section) throw new Error('The shell is missing');
  return section;
}

function shellButton(name: string) {
  const button = Array.from(region().querySelectorAll('button')).find(
    candidate => candidate.textContent === name
  );
  if (!button) throw new Error(`No ${name} button in the shell`);
  return button;
}

function pressAt(element: Element, x: number, y: number) {
  const point = { clientX: x, clientY: y, button: 0, buttons: 1 };
  const wasTaken = fireEvent.pointerDown(element, point);
  fireEvent.pointerUp(element, { ...point, buttons: 0 });
  fireEvent.click(element, { ...point, buttons: 0, detail: 1 });
  return wasTaken;
}

function EmptyOverlay() {
  return null;
}

beforeEach(() => {
  Object.assign(layout, {
    max: roomyMax,
    room: roomHeight,
    header: partHeight,
    footer: partHeight,
    content: longContent,
  });
  resizeCallbacks.length = 0;
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (
    this: HTMLElement
  ) {
    if (isTrayBody(this)) return bodyHeight(this);
    if (isTrayRoom(this)) return layout.room;
    return 0;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
    this: HTMLElement
  ) {
    if (this.nextElementSibling && isTrayBody(this.nextElementSibling)) return layout.header;
    if (this.previousElementSibling && isTrayBody(this.previousElementSibling)) {
      return layout.footer;
    }
    return 0;
  });
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function (this: Element) {
    return isTrayBody(this) ? layout.content : 0;
  });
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
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
    window.setTimeout(() => callback(performance.now()), frameMs)
  );
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => window.clearTimeout(handle));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe(ApprovalTray.name, () => {
  test('is a dialog named by its title, drawn in place, with the title, Close and the content', () => {
    const { container } = render(tray());
    expect(container.contains(dialog())).toBe(true);
    expect(screen.getByRole('dialog', { name: 'Network fee' })).toBe(dialog());
    expect(visibleTitle().textContent).toBe('Network fee');
    expect(trayButton('Close')).toBeTruthy();
    expect(trayBody().textContent).toBe('Tray content');
    expect(screen.getByRole('group', { name: 'Network fee' })).toBe(trayBody());
    expect(screen.getAllByRole('heading')).toHaveLength(1);
  });

  test('a blank title draws the fixed text', () => {
    render(tray({ title: ' \u200B' }));
    expect(screen.getByRole('dialog', { name: 'Details' })).toBeTruthy();
    expect(visibleTitle().textContent).toBe('Details');
  });

  test('draws Close, Cancel and the action, in that order', () => {
    render(tray());
    const labels = screen
      .getAllByRole('button')
      .map(button => button.getAttribute('aria-label') ?? button.textContent);
    expect(labels).toEqual(['Close', 'Cancel', 'Apply fee']);
  });

  test('a blank action label draws the fixed text', () => {
    render(tray({ action: { label: '', onClick: vi.fn() } }));
    expect(trayButton('Done')).toBeTruthy();
  });

  test('moves focus to the title on open, and again once the focus scope is live', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    render(tray());
    expect(document.activeElement).toBe(visibleTitle());
    const before = focus.mock.contexts.filter(target => target === visibleTitle()).length;
    advanceTime(frameMs);
    const after = focus.mock.contexts.filter(target => target === visibleTitle()).length;
    expect(after).toBe(before + 1);
    advanceTime(armTimeMs);
    expect(document.activeElement).toBe(visibleTitle());
  });

  test('does not take focus back from a control the user moved to before the first frame', () => {
    render(tray());
    trayButton('Cancel').focus();
    advanceTime(frameMs);
    expect(document.activeElement).toBe(trayButton('Cancel'));
  });

  test('returns focus to the trigger when it closes', () => {
    const triggerRef = createRef<HTMLButtonElement>();
    function host(isOpen: boolean) {
      return (
        <>
          <button ref={triggerRef} type="button">
            Change fee
          </button>
          <button type="button">Approve</button>
          {isOpen && tray({}, triggerRef)}
        </>
      );
    }
    const view = render(host(true));
    expect(document.activeElement).toBe(visibleTitle());
    view.rerender(host(false));
    advanceTime(reviewTimeMs);
    expect(document.activeElement).toBe(triggerRef.current);
  });

  test('a missing trigger leaves focus alone when it closes', () => {
    const view = render(<>{tray()}</>);
    view.rerender(<></>);
    advanceTime(reviewTimeMs);
    expect(document.activeElement).toBe(document.body);
  });

  test('a new ref object on every render does not pull focus back to the title', () => {
    const triggerRef = createRef<HTMLButtonElement>();
    function host(ref: RefObject<HTMLElement | null>, isOpen = true) {
      return (
        <>
          <button ref={triggerRef} type="button">
            Change fee
          </button>
          {isOpen && tray({}, ref)}
        </>
      );
    }
    const view = render(host({ current: null }));
    advanceTime(frameMs);
    trayButton('Cancel').focus();
    view.rerender(host({ current: null }));
    view.rerender(host({ current: triggerRef.current }));
    expect(document.activeElement).toBe(trayButton('Cancel'));
    view.rerender(host({ current: triggerRef.current }, false));
    expect(document.activeElement).toBe(triggerRef.current);
  });

  test.each([
    ['Close', () => fireEvent.click(trayButton('Close'))],
    ['Cancel', () => fireEvent.click(trayButton('Cancel'))],
    ['Escape', () => fireEvent.keyDown(document, { key: 'Escape' })],
  ])('%s asks to dismiss and never fires the action', (_, press) => {
    const onDismiss = vi.fn();
    const onClick = vi.fn();
    render(tray({ action: { label: 'Apply fee', onClick }, onDismiss }));
    advanceTime(armTimeMs);
    press();
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(onClick).not.toHaveBeenCalled();
  });

  test('a press on the scrim dismisses once, a press inside the tray does not', () => {
    const onDismiss = vi.fn();
    render(tray({ onDismiss }));
    advanceTime(frameMs);
    const scrim = dialog().parentElement ?? dialog();
    fireEvent.pointerDown(trayBody());
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.pointerDown(scrim);
    fireEvent.pointerDown(scrim);
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  test('Escape handled by the tray is marked as handled', () => {
    render(tray());
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    act(() => {
      document.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);
  });

  test.each([
    ['the action', () => fireEvent.click(trayButton('Apply fee')), 1, 0],
    ['Cancel', () => fireEvent.click(trayButton('Cancel')), 0, 1],
    ['Close', () => fireEvent.click(trayButton('Close')), 0, 1],
    ['Escape', () => fireEvent.keyDown(document, { key: 'Escape' }), 0, 1],
  ])(
    '%s first: in a burst the action adds nothing and a dismiss comes once per two rounds',
    (_, first, applied, dismissed) => {
      const onDismiss = vi.fn();
      const onClick = vi.fn();
      render(tray({ action: { label: 'Apply fee', onClick }, onDismiss }));
      advanceTime(armTimeMs);
      first();
      Array.from({ length: burstLength }).forEach(() => {
        advanceTime(quietMs - 1);
        fireEvent.click(trayButton('Apply fee'));
        trayButton('Apply fee').click();
        fireEvent.click(trayButton('Cancel'));
        fireEvent.click(trayButton('Close'));
        fireEvent.keyDown(document, { key: 'Escape' });
      });
      const inBurst = dismissed + burstLength / 2;
      expect(onClick).toHaveBeenCalledTimes(applied);
      expect(onDismiss).toHaveBeenCalledTimes(inBurst);
      advanceTime(quietMs);
      fireEvent.click(trayButton('Apply fee'));
      fireEvent.click(trayButton('Cancel'));
      expect(onClick).toHaveBeenCalledTimes(applied + 1);
      expect(onDismiss).toHaveBeenCalledTimes(inBurst);
      advanceTime(quietMs);
      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.click(trayButton('Apply fee'));
      expect(onClick).toHaveBeenCalledTimes(applied + 1);
      expect(onDismiss).toHaveBeenCalledTimes(inBurst + 1);
    }
  );

  test.each([
    ['Cancel', () => fireEvent.click(trayButton('Cancel'))],
    ['Close', () => fireEvent.click(trayButton('Close'))],
    ['Escape', () => fireEvent.keyDown(document, { key: 'Escape' })],
  ])('an early press on the action does not block %s', (_, dismiss) => {
    const onDismiss = vi.fn();
    const onClick = vi.fn();
    render(tray({ action: { label: 'Apply fee', onClick }, onDismiss }));
    advanceTime(earlyPressMs);
    fireEvent.click(trayButton('Apply fee'));
    advanceTime(burstGapMs);
    fireEvent.click(trayButton('Apply fee'));
    dismiss();
    expect(onClick).not.toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  test.each([
    ['Cancel', () => fireEvent.click(trayButton('Cancel'))],
    ['Close', () => fireEvent.click(trayButton('Close'))],
    ['Escape', () => fireEvent.keyDown(document, { key: 'Escape' })],
  ])('after an apply, %s works at 650ms even with refused presses in between', (_, dismiss) => {
    const onDismiss = vi.fn();
    const onClick = vi.fn();
    render(tray({ action: { label: 'Apply fee', onClick }, onDismiss }));
    advanceTime(armTimeMs);
    fireEvent.click(trayButton('Apply fee'));
    advanceTime(300);
    fireEvent.click(trayButton('Apply fee'));
    dismiss();
    advanceTime(quietMs - 301);
    fireEvent.click(trayButton('Apply fee'));
    dismiss();
    expect(onDismiss).not.toHaveBeenCalled();
    advanceTime(51);
    dismiss();
    expect(onClick).toHaveBeenCalledOnce();
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  test.each([
    ['outside a shell', (node: TrayProps['children']) => <>{node}</>],
    ['over a shell', (node: TrayProps['children']) => shell({ overlay: node })],
  ])('%s a second click handled late is judged by its own time', (_, host) => {
    const onClick = vi.fn();
    render(host(tray({ action: { label: 'Apply fee', onClick } })));
    advanceTime(armTimeMs);
    const firstAt = performance.now();
    vi.stubGlobal('event', { timeStamp: firstAt });
    fireEvent.click(trayButton('Apply fee'));
    advanceTime(quietMs + 100);
    vi.stubGlobal('event', { timeStamp: firstAt + burstGapMs });
    fireEvent.click(trayButton('Apply fee'));
    expect(onClick).toHaveBeenCalledOnce();
    vi.stubGlobal('event', { timeStamp: firstAt + burstGapMs + quietMs });
    fireEvent.click(trayButton('Apply fee'));
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  test('a press one tick short of the quiet time is refused and starts the wait again', () => {
    const onClick = vi.fn();
    render(tray({ action: { label: 'Apply fee', onClick } }));
    advanceTime(armTimeMs);
    fireEvent.click(trayButton('Apply fee'));
    advanceTime(quietMs - 1);
    fireEvent.click(trayButton('Apply fee'));
    advanceTime(1);
    fireEvent.click(trayButton('Apply fee'));
    expect(onClick).toHaveBeenCalledOnce();
    advanceTime(quietMs);
    fireEvent.click(trayButton('Apply fee'));
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  test('new handlers and a new title on every render do not let a burst through', () => {
    const calls = vi.fn();
    const dismissals = vi.fn();
    function rerendered(round: number) {
      return tray({
        title: round % 2 === 0 ? 'Network fee' : 'Other',
        action: {
          label: 'Apply fee',
          onClick() {
            calls();
          },
        },
        onDismiss() {
          dismissals();
        },
      });
    }
    const view = render(rerendered(0));
    advanceTime(armTimeMs);
    fireEvent.click(trayButton('Apply fee'));
    Array.from({ length: burstLength }).forEach((_, round) => {
      view.rerender(rerendered(round + 1));
      advanceTime(burstGapMs);
      fireEvent.click(trayButton('Apply fee'));
      fireEvent.click(trayButton('Cancel'));
    });
    expect(calls).toHaveBeenCalledOnce();
    expect(dismissals).toHaveBeenCalledTimes((burstLength * burstGapMs) / quietMs);
  });

  test('a second step swapped into the same slot has its own review time, then takes one press', () => {
    const next = vi.fn();
    const finish = vi.fn();
    const onRowClick = vi.fn();
    const onDismiss = vi.fn();
    const row = (
      <button type="button" onClick={onRowClick}>
        Row
      </button>
    );
    const view = render(
      tray({ title: 'Step one', action: { label: 'Next', onClick: next }, onDismiss })
    );
    advanceTime(armTimeMs);
    fireEvent.click(trayButton('Next'));
    view.rerender(
      tray({
        title: 'Step two',
        children: row,
        action: { label: 'Finish', onClick: finish },
        onDismiss,
      })
    );
    expect(fireEvent.click(trayButton('Row'))).toBe(false);
    advanceTime(armTimeMs - 1);
    expect(fireEvent.click(trayButton('Row'))).toBe(false);
    advanceTime(1);
    expect(fireEvent.click(trayButton('Row'))).toBe(true);
    fireEvent.click(trayButton('Finish'));
    fireEvent.click(trayButton('Finish'));
    expect(next).toHaveBeenCalledOnce();
    expect(finish).toHaveBeenCalledOnce();
    expect(onRowClick).toHaveBeenCalledOnce();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  test('a burst that runs across the swap fires the first step only', () => {
    const next = vi.fn();
    const finish = vi.fn();
    const view = render(tray({ title: 'Step one', action: { label: 'Next', onClick: next } }));
    advanceTime(armTimeMs);
    fireEvent.click(trayButton('Next'));
    view.rerender(tray({ title: 'Step two', action: { label: 'Finish', onClick: finish } }));
    Array.from({ length: burstLength }).forEach(() => {
      advanceTime(burstGapMs);
      fireEvent.click(trayButton('Finish'));
    });
    expect(burstLength * burstGapMs).toBeGreaterThan(armTimeMs + quietMs);
    expect(finish).not.toHaveBeenCalled();
    advanceTime(quietMs);
    fireEvent.click(trayButton('Finish'));
    expect(next).toHaveBeenCalledOnce();
    expect(finish).toHaveBeenCalledOnce();
  });

  test('a title that changes back is not armed by the earlier wait', () => {
    const onClick = vi.fn();
    const action = { label: 'Apply fee', onClick };
    const view = render(tray({ title: 'Step one', action }));
    advanceTime(armTimeMs);
    view.rerender(tray({ title: 'Step two', action }));
    view.rerender(tray({ title: 'Step one', action }));
    fireEvent.click(trayButton('Apply fee'));
    expect(onClick).not.toHaveBeenCalled();
  });

  test('a wait cut short by a title change does not arm the title when it comes back', () => {
    const onClick = vi.fn();
    const action = { label: 'Apply fee', onClick };
    const view = render(tray({ title: 'Step one', action }));
    advanceTime(armTimeMs - 1);
    view.rerender(tray({ title: 'Step two', action }));
    view.rerender(tray({ title: 'Step one', action }));
    advanceTime(1);
    fireEvent.click(trayButton('Apply fee'));
    expect(onClick).not.toHaveBeenCalled();
  });

  test('a tray that opens again takes an action again', () => {
    const onClick = vi.fn();
    const view = render(<>{tray({ action: { label: 'Apply fee', onClick } })}</>);
    advanceTime(armTimeMs);
    fireEvent.click(trayButton('Apply fee'));
    view.rerender(<></>);
    view.rerender(<>{tray({ action: { label: 'Apply fee', onClick } })}</>);
    advanceTime(armTimeMs);
    fireEvent.click(trayButton('Apply fee'));
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  test('a key that repeats or went down elsewhere does not fire the action', () => {
    render(tray());
    const apply = trayButton('Apply fee');
    expect(fireEvent.keyDown(apply, { key: 'Enter', repeat: true })).toBe(false);
    expect(fireEvent.keyUp(apply, { key: ' ' })).toBe(false);
    expect(fireEvent.keyDown(apply, { key: 'Enter' })).toBe(true);
  });

  test('a disabled action is a disabled button', () => {
    render(tray({ action: { label: 'Apply fee', isDisabled: true, onClick: vi.fn() } }));
    expect(trayButton('Apply fee')).toHaveProperty('disabled', true);
  });

  test('the action takes no press until the tray has slid in and the review time has passed', () => {
    const onClick = vi.fn();
    render(tray({ action: { label: 'Apply fee', onClick } }));
    fireEvent.click(trayButton('Apply fee'));
    advanceTime(armTimeMs - 1);
    fireEvent.click(trayButton('Apply fee'));
    advanceTime(1);
    fireEvent.click(trayButton('Apply fee'));
    expect(onClick).not.toHaveBeenCalled();
    advanceTime(quietMs);
    fireEvent.click(trayButton('Apply fee'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  test('with no press before it, the action fires as soon as the wait is over', () => {
    const onClick = vi.fn();
    render(tray({ action: { label: 'Apply fee', onClick } }));
    advanceTime(armTimeMs);
    fireEvent.click(trayButton('Apply fee'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  test('the content takes no press and no key until then; Tab passes, Escape still dismisses', () => {
    const onRowClick = vi.fn();
    const onDismiss = vi.fn();
    const row = (
      <button type="button" onClick={onRowClick}>
        Row
      </button>
    );
    render(tray({ children: row, onDismiss }));
    advanceTime(armTimeMs - 1);
    expect(fireEvent.click(trayButton('Row'))).toBe(false);
    expect(fireEvent.keyDown(trayButton('Row'), { key: 'ArrowDown' })).toBe(false);
    expect(fireEvent.keyDown(trayButton('Row'), { key: 'End' })).toBe(false);
    expect(fireEvent.keyDown(trayButton('Row'), { key: 'Enter' })).toBe(false);
    expect(fireEvent.keyDown(trayButton('Row'), { key: 'Tab' })).toBe(true);
    expect(onRowClick).not.toHaveBeenCalled();
    advanceTime(1);
    expect(fireEvent.keyDown(trayButton('Row'), { key: 'ArrowDown' })).toBe(true);
    expect(fireEvent.click(trayButton('Row'))).toBe(true);
    expect(onRowClick).toHaveBeenCalledOnce();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  test('Escape from a row dismisses while the tray is still sliding in', () => {
    const onDismiss = vi.fn();
    const row = <button type="button">Row</button>;
    render(tray({ children: row, onDismiss }));
    fireEvent.keyDown(trayButton('Row'), { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  test('Cancel, Close and Escape work while the tray is still sliding in', () => {
    const onDismiss = vi.fn();
    const view = render(<>{tray({ onDismiss })}</>);
    fireEvent.click(trayButton('Cancel'));
    view.rerender(<></>);
    view.rerender(<>{tray({ onDismiss })}</>);
    fireEvent.click(trayButton('Close'));
    view.rerender(<></>);
    view.rerender(<>{tray({ onDismiss })}</>);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledTimes(3);
  });

  test('passes the height limit to the sheet and fills it only when tall', () => {
    const view = render(tray());
    expect(dialog().style.maxHeight).toBe('78%');
    expect(trayFrame().className).not.toContain('100vh');
    view.rerender(tray({ maxHeight: 'calc(100% - 64px)', isTall: true }));
    expect(dialog().style.maxHeight).toBe('calc(100% - 64px)');
    expect(trayFrame().className).toContain('100vh');
    expect(trayBody().className).toContain('100vh');
  });

  test('draws the body scrollbar, wraps the header and cuts no text', () => {
    render(tray({ title: longUnbroken, action: { label: longUnbroken, onClick: vi.fn() } }));
    const footer = trayBody().nextElementSibling;
    const header = trayBody().previousElementSibling;
    const html = `${visibleTitle().outerHTML}${trayBody().outerHTML}${footer?.outerHTML}`;
    ['nowrap', 'trunc_', 'lc_', 'tov_', 'ov_hidden', 'title=', '…'].forEach(style =>
      expect(html).not.toContain(style)
    );
    expect(html).toContain(longUnbroken);
    expect(header?.className).toContain('flex-wrap_wrap');
    expect(trayBody().className).toContain('::-webkit-scrollbar');
    expect(trayBody().className).toContain('ov-y_auto');
    expect(trayFrame().className).not.toContain('ov-y_auto');
  });

  test('the Close button carries a focus ring', () => {
    render(tray());
    expect(trayButton('Close').className).toContain('focusVisible:leather-ring_2px');
  });
});

describe('ApprovalTray layout', () => {
  test('the title and the buttons are outside the one scroller, at every height', () => {
    render(tray());
    [roomyMax, thresholdMax, thresholdMax - 1, partHeight].forEach(max => {
      resize({ max });
      expect(trayBody().contains(visibleTitle())).toBe(false);
      expect(trayBody().contains(trayButton('Cancel'))).toBe(false);
      expect(trayBody().className).toContain('ov-y_auto');
    });
  });

  test('the body is a tab stop only while it overflows', () => {
    layout.content = 40;
    render(tray());
    expect(trayBody().hasAttribute('tabindex')).toBe(false);
    resize({ content: longContent });
    expect(trayBody().getAttribute('tabindex')).toBe('0');
  });

  test.each([
    [thresholdMax + 1, '78%'],
    [thresholdMax, '78%'],
    [thresholdMax - 1, fullHeight],
  ])('with %i px for the tray its height limit is %s', (max, limit) => {
    layout.max = max;
    render(tray());
    expect(dialog().style.maxHeight).toBe(limit);
  });

  test('a full-height tray fills the frame like a tall one', () => {
    layout.max = thresholdMax - 1;
    render(tray());
    expect(trayFrame().className).toContain('100vh');
    expect(trayBody().className).toContain('100vh');
  });

  test('short content that fits never takes the full height', () => {
    layout.content = 40;
    layout.max = thresholdMax - 1;
    render(tray());
    expect(dialog().style.maxHeight).toBe('78%');
  });

  test('stays full at one frame size and measures again when the frame changes', () => {
    render(tray());
    resize({ max: thresholdMax - 1 });
    expect(dialog().style.maxHeight).toBe(fullHeight);
    resize({ max: roomyMax });
    resize({});
    expect(dialog().style.maxHeight).toBe(fullHeight);
    resize({ room: roomHeight + 1 });
    expect(dialog().style.maxHeight).toBe('78%');
    resize({ room: roomHeight + 2, max: thresholdMax - 1 });
    expect(dialog().style.maxHeight).toBe(fullHeight);
  });
});

describe('ApprovalTray in a frame too small for its title and buttons', () => {
  function scroller() {
    const found = dialog().querySelectorAll('[data-approval-tray-scroller]');
    expect(found).toHaveLength(1);
    return found[0];
  }

  test.each([
    [pageRoom, false],
    [pageRoom - 1, true],
  ])('with a %i px frame the whole tray scrolls: %s', (room, isPage) => {
    layout.room = room;
    render(tray());
    expect(scroller() === trayFrame()).toBe(isPage);
    expect(scroller() === trayBody()).toBe(!isPage);
    expect(trayFrame().className.includes('ov_auto')).toBe(isPage);
    expect(trayBody().className.includes('ov-y_visible')).toBe(isPage);
    expect(trayBody().className.includes('ov-y_auto')).toBe(!isPage);
    expect(trayBody().hasAttribute('tabindex')).toBe(!isPage);
    expect(trayFrame().className).toContain('::-webkit-scrollbar');
  });

  test('takes the full height, and nothing in it shrinks', () => {
    layout.room = pageRoom - 1;
    render(tray({ isTall: true }));
    expect(dialog().style.maxHeight).toBe(fullHeight);
    expect(trayFrame().className).not.toContain('100vh');
    expect(trayBody().className).not.toContain('100vh');
    expect(trayBody().className).toContain('flex-sh_0');
  });

  test('short content counts with its own height', () => {
    layout.content = 10;
    layout.room = partHeight + 10 + partHeight;
    render(tray());
    expect(scroller()).toBe(trayBody());
    resize({ room: partHeight + 10 + partHeight - 1 });
    expect(scroller()).toBe(trayFrame());
  });

  test('is held at one frame size and measured again when the frame changes', () => {
    render(tray());
    resize({ room: pageRoom - 1 });
    expect(scroller()).toBe(trayFrame());
    resize({ header: 0, footer: 0 });
    expect(scroller()).toBe(trayFrame());
    resize({ room: roomHeight });
    resize({});
    expect(scroller()).toBe(trayBody());
  });

  test('a full-height tray turns into a scrolling one when its buttons grow', () => {
    layout.max = thresholdMax - 1;
    render(tray());
    expect(dialog().style.maxHeight).toBe(fullHeight);
    expect(scroller()).toBe(trayBody());
    resize({ footer: roomHeight });
    expect(scroller()).toBe(trayFrame());
  });
});

describe('ApprovalTray bringing a row into view', () => {
  const rowTop = 500;
  const otherRowTop = 900;
  const rowSize = 60;
  const rows = (
    <>
      <button type="button" role="radio" aria-checked="true">
        Checked
      </button>
      <button type="button" role="radio" aria-checked="false">
        Other
      </button>
    </>
  );

  function stubRows() {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element
    ) {
      if (this.textContent === 'Checked') return new DOMRect(0, rowTop, 0, rowSize);
      if (this.textContent === 'Other') return new DOMRect(0, otherRowTop, 0, rowSize);
      return new DOMRect(0, 0, 0, 0);
    });
  }

  function stubFocusVisible(isVisible: boolean) {
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
      this: Element,
      selector: string
    ) {
      return selector === ':focus-visible' ? isVisible : matches.call(this, selector);
    });
  }

  test('a change to the scrolling tray and back keeps the checked row in view', () => {
    stubRows();
    render(tray({ children: rows }));
    visibleTitle().blur();
    resize({ room: pageRoom - 1 });
    expect(trayFrame().scrollTop).toBe(rowTop);
    resize({ room: roomHeight });
    resize({});
    const listHeight = roomyMax - partHeight - partHeight;
    expect(trayBody().scrollTop).toBe(rowTop + rowSize - listHeight);
  });

  test('a focused row wins over the checked one', () => {
    stubRows();
    stubFocusVisible(false);
    render(tray({ children: rows }));
    screen.getByRole('radio', { name: 'Other' }).focus();
    resize({ room: pageRoom - 1 });
    expect(trayFrame().scrollTop).toBe(otherRowTop);
  });

  test('focus outside the list, on a pinned button, shows the checked row', () => {
    stubRows();
    render(tray({ children: rows }));
    resize({ room: pageRoom - 1 });
    trayFrame().scrollTop = 0;
    trayButton('Cancel').focus();
    resize({ room: roomHeight });
    resize({});
    expect(trayBody().scrollTop).toBeGreaterThan(0);
  });

  test('a measure that changes no mode moves nothing', () => {
    stubRows();
    render(tray({ children: rows }));
    resize({ max: roomyMax - 1 });
    resize({ max: thresholdMax - 1 });
    expect(trayBody().scrollTop).toBe(0);
    expect(trayFrame().scrollTop).toBe(0);
  });

  test('focus by keyboard is brought into view', () => {
    stubRows();
    stubFocusVisible(true);
    render(tray({ children: rows }));
    screen.getByRole('radio', { name: 'Other' }).focus();
    expect(trayBody().scrollTop).toBeGreaterThan(0);
  });

  test('focus by a press scrolls nothing', () => {
    stubRows();
    stubFocusVisible(false);
    render(tray({ children: rows }));
    screen.getByRole('radio', { name: 'Other' }).focus();
    expect(trayBody().scrollTop).toBe(0);
  });
});

describe(readScrollStart.name, () => {
  const view = 300;
  const row = 60;

  test.each([
    ['whole in view', 100, row, 50, 50],
    ['at the top edge', 50, row, 50, 50],
    ['at the bottom edge', 50 + view - row, row, 50, 50],
    ['as tall as the view', 50, view, 50, 50],
    ['cut at the top', 40, row, 50, 40],
    ['wholly above', 0, row, 500, 0],
    ['cut at the bottom', 320, row, 50, 320 + row - view],
    ['wholly below', 900, row, 0, 900 + row - view],
    ['taller than the view, below it', 400, 500, 0, 400],
    ['taller than the view, cut at the bottom', 100, 500, 50, 100],
    ['taller than the view, covering it', 100, 500, 200, 100],
  ])('a row %s', (_, start, size, offset, expected) => {
    expect(readScrollStart(start, size, offset, view)).toBe(expected);
  });
});

describe('ApprovalTray quiet time over a shell', () => {
  test('survives a keyed second step: a burst across it fires the first step only', () => {
    const next = vi.fn();
    const finish = vi.fn();
    const one = tray({ title: 'Step one', action: { label: 'Next', onClick: next } });
    const two = tray({ title: 'Step two', action: { label: 'Finish', onClick: finish } });
    const view = render(shell({ overlay: <Fragment key="one">{one}</Fragment> }));
    advanceTime(armTimeMs);
    const first = visibleTitle();
    fireEvent.click(trayButton('Next'));
    view.rerender(shell({ overlay: <Fragment key="two">{two}</Fragment> }));
    expect(visibleTitle()).not.toBe(first);
    Array.from({ length: burstLength }).forEach(() => {
      advanceTime(burstGapMs);
      fireEvent.click(trayButton('Finish'));
    });
    expect(finish).not.toHaveBeenCalled();
    advanceTime(quietMs);
    fireEvent.click(trayButton('Finish'));
    expect(next).toHaveBeenCalledOnce();
    expect(finish).toHaveBeenCalledOnce();
  });

  test.each([
    ['Apply fee', 1, 2],
    ['Cancel', 0, 3],
  ])('a burst on %s in a tray the host keeps: one apply, a dismiss per 600ms', (name, a, d) => {
    const onClick = vi.fn();
    const onDismiss = vi.fn();
    const kept = tray({ action: { label: 'Apply fee', onClick }, onDismiss });
    const view = render(shell({ overlay: kept }));
    advanceTime(armTimeMs);
    Array.from({ length: burstLength }).forEach(() => {
      fireEvent.click(trayButton(name));
      fireEvent.keyDown(document, { key: 'Escape', repeat: true });
      view.rerender(shell({ overlay: kept }));
      advanceTime(burstGapMs);
    });
    expect(onClick).toHaveBeenCalledTimes(a);
    expect(onDismiss).toHaveBeenCalledTimes(d);
  });

  test('a tray opened again by a later event takes a dismiss at once', () => {
    const onDismiss = vi.fn();
    const view = render(shell({ overlay: tray({ onDismiss }) }));
    vi.stubGlobal('event', { timeStamp: performance.now() });
    fireEvent.click(trayButton('Cancel'));
    view.rerender(shell());
    vi.stubGlobal('event', { timeStamp: performance.now() });
    view.rerender(shell({ overlay: tray({ onDismiss }) }));
    fireEvent.click(trayButton('Close'));
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });

  test('a tray mounted in the event that closed the last one keeps the wait', () => {
    const onDismiss = vi.fn();
    const one = tray({ title: 'Step one', onDismiss });
    const two = tray({ title: 'Step two', onDismiss });
    const view = render(shell({ overlay: <Fragment key="one">{one}</Fragment> }));
    vi.stubGlobal('event', { timeStamp: performance.now() });
    fireEvent.click(trayButton('Cancel'));
    view.rerender(shell({ overlay: <Fragment key="two">{two}</Fragment> }));
    advanceTime(quietMs - 1);
    vi.stubGlobal('event', undefined);
    fireEvent.click(trayButton('Close'));
    expect(onDismiss).toHaveBeenCalledOnce();
    advanceTime(1);
    fireEvent.click(trayButton('Close'));
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });

  test('two shells keep their own quiet time', () => {
    const first = vi.fn();
    const second = vi.fn();
    render(shell({ overlay: tray({ title: 'First', onDismiss: first }) }));
    render(shell({ overlay: tray({ title: 'Second', onDismiss: second }) }));
    const closes = document.querySelectorAll('button[aria-label=Close]');
    expect(closes).toHaveLength(2);
    closes.forEach(close => fireEvent.click(close));
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
  });
});

describe('ApprovalTray over a shell', () => {
  test('is drawn beside the shell region, which is inert while it is open', () => {
    const view = render(shell());
    const section = region();
    const frame = section.parentElement;
    expect(section.hasAttribute('inert')).toBe(false);
    view.rerender(shell({ overlay: tray() }));
    expect(region()).toBe(section);
    expect(section.hasAttribute('inert')).toBe(true);
    expect(section.contains(dialog())).toBe(false);
    expect(frame?.contains(dialog())).toBe(true);
    view.rerender(shell());
    expect(region()).toBe(section);
    expect(section.hasAttribute('inert')).toBe(false);
  });

  test('a tray drawn in the shell content covers the shell and sits outside the region', () => {
    const onPrimaryClick = vi.fn();
    const view = render(shell({ onPrimaryClick, content: tray() }));
    const section = region();
    expect(section.hasAttribute('inert')).toBe(true);
    expect(section.contains(dialog())).toBe(false);
    expect(section.parentElement?.contains(dialog())).toBe(true);
    advanceTime(reviewTimeMs * 2);
    expect(shellButton('Approve')).toHaveProperty('disabled', true);
    view.rerender(shell({ onPrimaryClick }));
    expect(section.hasAttribute('inert')).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test.each([
    ['a component that draws nothing', <EmptyOverlay key="empty" />],
    ['an empty list', []],
    ['an empty fragment', <></>],
  ])('an overlay that is %s leaves the shell live', (_, overlay) => {
    const onPrimaryClick = vi.fn();
    const onSecondaryClick = vi.fn();
    render(shell({ onPrimaryClick, onSecondaryClick, overlay }));
    advanceTime(reviewTimeMs);
    expect(region().hasAttribute('inert')).toBe(false);
    fireEvent.click(shellButton('Approve'));
    fireEvent.click(shellButton('Cancel'));
    expect(onPrimaryClick).toHaveBeenCalledOnce();
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('two trays keep the shell covered until both are gone', () => {
    const view = render(shell({ overlay: tray(), content: tray({ title: 'Second' }) }));
    expect(region().hasAttribute('inert')).toBe(true);
    view.rerender(shell({ overlay: tray() }));
    expect(region().hasAttribute('inert')).toBe(true);
    view.rerender(shell());
    expect(region().hasAttribute('inert')).toBe(false);
  });

  test('the primary cannot fire while the tray is open, by click or by key', () => {
    const onPrimaryClick = vi.fn();
    const view = render(shell({ onPrimaryClick }));
    advanceTime(reviewTimeMs);
    view.rerender(shell({ onPrimaryClick, overlay: tray() }));
    advanceTime(reviewTimeMs * 2);
    const primary = shellButton('Approve');
    expect(primary).toHaveProperty('disabled', true);
    fireEvent.click(primary);
    primary.click();
    fireEvent.keyDown(primary, { key: 'Enter' });
    fireEvent.keyUp(primary, { key: 'Enter' });
    fireEvent.keyDown(primary, { key: ' ' });
    fireEvent.keyUp(primary, { key: ' ' });
    expect(onPrimaryClick).not.toHaveBeenCalled();
  });

  test('the shell Cancel refuses a scripted click under a tray and works once it is gone', () => {
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    advanceTime(reviewTimeMs);
    shellButton('Cancel').click();
    fireEvent.click(shellButton('Cancel'));
    expect(onSecondaryClick).not.toHaveBeenCalled();
    view.rerender(shell({ onSecondaryClick }));
    shellButton('Cancel').click();
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('a hold in flight is cancelled when the tray opens', () => {
    const onPrimaryClick = vi.fn();
    const confirmation: FooterProps['confirmation'] = {
      mode: 'hold',
      holdLabel: 'Hold to approve',
    };
    const view = render(shell({ footer: { confirmation }, onPrimaryClick }));
    advanceTime(reviewTimeMs);
    const button = shellButton('Hold to approve');
    fireEvent.pointerDown(button, { button: 0 });
    advanceTime(holdDurationMs - frameMs);
    expect(button.getAttribute('data-hold-state')).toBe('holding');
    view.rerender(shell({ footer: { confirmation }, onPrimaryClick, overlay: tray() }));
    expect(button.getAttribute('data-hold-state')).toBe('idle');
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).not.toHaveBeenCalled();
  });

  test('closing the tray confirms nothing, cancels nothing and needs a new wait', () => {
    const onPrimaryClick = vi.fn();
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onPrimaryClick, onSecondaryClick, overlay: tray() }));
    advanceTime(reviewTimeMs * 2);
    view.rerender(shell({ onPrimaryClick, onSecondaryClick }));
    const primary = shellButton('Approve');
    expect(primary).toHaveProperty('disabled', false);
    fireEvent.click(primary);
    advanceTime(reviewTimeMs - 1);
    fireEvent.click(primary);
    expect(onPrimaryClick).not.toHaveBeenCalled();
    expect(onSecondaryClick).not.toHaveBeenCalled();
    advanceTime(1);
    fireEvent.click(primary);
    expect(onPrimaryClick).toHaveBeenCalledOnce();
  });

  test('dismissing the tray calls neither footer handler', () => {
    const onPrimaryClick = vi.fn();
    const onSecondaryClick = vi.fn();
    const onDismiss = vi.fn();
    render(shell({ onPrimaryClick, onSecondaryClick, overlay: tray({ onDismiss }) }));
    advanceTime(reviewTimeMs);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(onPrimaryClick).not.toHaveBeenCalled();
    expect(onSecondaryClick).not.toHaveBeenCalled();
  });

  test('a footer inside the tray takes nothing from the shell', () => {
    const onPrimaryClick = vi.fn();
    const inner = (
      <ApprovalFooter
        requestKey="inner"
        primaryLabel="Save"
        blockedReason={blockedReason}
        onPrimaryClick={vi.fn()}
        onSecondaryClick={vi.fn()}
      />
    );
    const ready = (
      <ApprovalFooter
        requestKey="inner"
        primaryLabel="Save"
        onPrimaryClick={onPrimaryClick}
        onSecondaryClick={vi.fn()}
      />
    );
    const view = render(
      shell({ footer: { blockedReason }, isLaunching: true, content: tray({ children: inner }) })
    );
    const outerReason = region().querySelector('[role=alert]');
    const innerReason = dialog().querySelector('[role=alert]');
    expect(outerReason?.getAttribute('tabindex')).toBe('-1');
    expect(innerReason?.hasAttribute('tabindex')).toBe(false);
    view.rerender(shell({ isLaunching: true, content: tray({ children: ready }) }));
    advanceTime(armTimeMs);
    const save = trayButton('Save');
    expect(save).toHaveProperty('disabled', false);
    fireEvent.click(save);
    expect(onPrimaryClick).toHaveBeenCalledOnce();
  });

  test('focus moves from the shell into the tray and back to the trigger', () => {
    const triggerRef = createRef<HTMLElement>();
    const view = render(shell());
    const trigger = shellButton('Change fee');
    Object.assign(triggerRef, { current: trigger });
    trigger.focus();
    view.rerender(shell({ overlay: tray({}, triggerRef) }));
    expect(document.activeElement).toBe(visibleTitle());
    view.rerender(shell());
    advanceTime(reviewTimeMs);
    expect(document.activeElement).toBe(trigger);
  });
});

describe('ApprovalShell after a tray closes', () => {
  function closeByPress(onSecondaryClick: () => void, x = 0, y = 0) {
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    advanceTime(armTimeMs);
    pressAt(trayButton('Cancel'), x, y);
    view.rerender(shell({ onSecondaryClick }));
    return view;
  }

  test('a press on the spot of the last tray press is dropped, whole', () => {
    const onSecondaryClick = vi.fn();
    closeByPress(onSecondaryClick);
    const cancel = shellButton('Cancel');
    const point = { clientX: 0, clientY: 0, button: 0, buttons: 1, detail: 1 };
    expect(fireEvent.pointerDown(cancel, point)).toBe(false);
    expect(fireEvent.mouseDown(cancel, point)).toBe(false);
    fireEvent.pointerUp(cancel, point);
    expect(fireEvent.click(cancel, point)).toBe(false);
    expect(onSecondaryClick).not.toHaveBeenCalled();
  });

  test.each([590, 640, 900, 1400])(
    'a second press on that spot %i ms later is still dropped',
    wait => {
      const onSecondaryClick = vi.fn();
      closeByPress(onSecondaryClick);
      advanceTime(wait);
      pressAt(shellButton('Cancel'), 4, 4);
      expect(onSecondaryClick).not.toHaveBeenCalled();
    }
  );

  test('the spot is free again after the guard time', () => {
    const onSecondaryClick = vi.fn();
    closeByPress(onSecondaryClick);
    advanceTime(pressGuardMs - 1);
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).not.toHaveBeenCalled();
    advanceTime(1);
    expect(pressAt(shellButton('Cancel'), 0, 0)).toBe(true);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('a press anywhere else works at once and frees the spot', () => {
    const onSecondaryClick = vi.fn();
    closeByPress(onSecondaryClick);
    expect(pressAt(shellButton('Cancel'), farAway, farAway)).toBe(true);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
    advanceTime(reviewTimeMs);
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).toHaveBeenCalledTimes(2);
  });

  test('the spot is free once the pointer, released, has moved away', () => {
    const onSecondaryClick = vi.fn();
    closeByPress(onSecondaryClick);
    fireEvent.pointerMove(region(), { clientX: 2, clientY: 2, buttons: 0 });
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).not.toHaveBeenCalled();
    fireEvent.pointerMove(region(), { clientX: farAway, clientY: farAway, buttons: 1 });
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).not.toHaveBeenCalled();
    fireEvent.pointerMove(region(), { clientX: farAway, clientY: farAway, buttons: 0 });
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('the spot is free once the pointer has left the shell', () => {
    const onSecondaryClick = vi.fn();
    closeByPress(onSecondaryClick);
    const frame = region().parentElement ?? region();
    fireEvent.pointerLeave(frame, { buttons: 1, pointerType: 'mouse' });
    fireEvent.pointerLeave(frame, { buttons: 0, pointerType: 'touch' });
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).not.toHaveBeenCalled();
    fireEvent.pointerLeave(frame, { buttons: 0, pointerType: 'mouse' });
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  function stubControlBoxes(...controls: Element[]) {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element
    ) {
      return controls.includes(this)
        ? new DOMRect(0, 0, controlWidth, controlHeight)
        : new DOMRect(0, 0, 0, 0);
    });
  }

  test('the guarded spot ends 16px outside the pressed control', () => {
    const onSecondaryClick = vi.fn();
    closeByPress(onSecondaryClick);
    pressAt(shellButton('Cancel'), driftPx, driftPx);
    expect(onSecondaryClick).not.toHaveBeenCalled();
    closeByPress(onSecondaryClick);
    pressAt(shellButton('Cancel'), driftPx + 1, 0);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('the whole pressed control is guarded, not only the point', () => {
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    advanceTime(armTimeMs);
    stubControlBoxes(trayButton('Cancel'));
    pressAt(trayButton('Cancel'), 5, 5);
    view.rerender(shell({ onSecondaryClick }));
    pressAt(shellButton('Cancel'), controlWidth - 5, controlHeight - 5);
    expect(onSecondaryClick).not.toHaveBeenCalled();
  });

  test('the shell control under the press point is guarded too, with the same margin', () => {
    const onSecondaryClick = vi.fn();
    function closeOverShellCancel() {
      cleanup();
      const view = render(shell({ onSecondaryClick, overlay: tray() }));
      advanceTime(armTimeMs);
      pressAt(trayButton('Cancel'), 0, 0);
      view.rerender(shell({ onSecondaryClick }));
      stubControlBoxes(shellButton('Cancel'));
      vi.spyOn(document, 'elementFromPoint').mockImplementation((x, y) =>
        x === 0 && y === 0 ? shellButton('Cancel') : null
      );
    }
    closeOverShellCancel();
    pressAt(shellButton('Cancel'), controlWidth + driftPx, controlHeight);
    expect(onSecondaryClick).not.toHaveBeenCalled();
    closeOverShellCancel();
    fireEvent.pointerMove(region(), { clientX: controlWidth, clientY: 0, buttons: 0 });
    pressAt(shellButton('Cancel'), controlWidth, 0);
    expect(onSecondaryClick).not.toHaveBeenCalled();
    closeOverShellCancel();
    pressAt(shellButton('Cancel'), controlWidth + driftPx + 1, 0);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('a dropped press ends at its click: a later click with no pointer down works', () => {
    const onSecondaryClick = vi.fn();
    closeByPress(onSecondaryClick);
    pressAt(shellButton('Cancel'), 0, 0);
    fireEvent.click(shellButton('Cancel'), { detail: 1 });
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('the second click of a double press on the spot is dropped', () => {
    const onSecondaryClick = vi.fn();
    closeByPress(onSecondaryClick);
    const cancel = shellButton('Cancel');
    const point = { clientX: 0, clientY: 0, button: 0, buttons: 1 };
    fireEvent.pointerDown(cancel, point);
    expect(fireEvent.click(cancel, { ...point, detail: 2 })).toBe(false);
    expect(onSecondaryClick).not.toHaveBeenCalled();
  });

  test('a click with no pointer sequence is never dropped and does not end the drop', () => {
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    fireEvent.pointerDown(trayBody(), { clientX: 0, clientY: 0, buttons: 1 });
    view.rerender(shell({ onSecondaryClick }));
    expect(fireEvent.click(shellButton('Cancel'))).toBe(true);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
    advanceTime(reviewTimeMs);
    expect(fireEvent.click(shellButton('Cancel'), { detail: 1 })).toBe(false);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test.each(['Enter', ' ', 'Escape'])(
    'the key %j pressed in a tray that is already leaving keeps the guard',
    key => {
      const onSecondaryClick = vi.fn();
      const onDismiss = vi.fn();
      const view = render(shell({ onSecondaryClick, overlay: tray({ onDismiss }) }));
      advanceTime(armTimeMs);
      pressAt(trayButton('Cancel'), 0, 0);
      advanceTime(200);
      fireEvent.keyDown(trayButton('Cancel'), { key });
      advanceTime(500);
      view.rerender(shell({ onSecondaryClick }));
      pressAt(shellButton('Cancel'), 0, 0);
      expect(onDismiss).toHaveBeenCalledOnce();
      expect(onSecondaryClick).not.toHaveBeenCalled();
    }
  );

  test.each([
    ['Enter on a row', () => screen.getByRole('radio')],
    ['Enter outside the tray', () => shellButton('Change fee')],
    ['a letter on a tray button', () => trayButton('Cancel')],
  ])('%s does not forget the press', (what, target) => {
    const onSecondaryClick = vi.fn();
    const row = (
      <button type="button" role="radio" aria-checked="false">
        Row
      </button>
    );
    const view = render(shell({ onSecondaryClick, overlay: tray({ children: row }) }));
    pressAt(trayBody(), 0, 0);
    fireEvent.keyDown(target(), { key: what.startsWith('Enter') ? 'Enter' : 'a' });
    view.rerender(shell({ onSecondaryClick }));
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).not.toHaveBeenCalled();
  });

  test.each([
    ['Escape', () => trayBody()],
    ['Enter', () => trayButton('Cancel')],
    [' ', () => trayButton('Close')],
  ])('a close by the key %j forgets the pointer press before it', (key, target) => {
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    pressAt(trayBody(), 0, 0);
    fireEvent.keyDown(target(), { key });
    view.rerender(shell({ onSecondaryClick }));
    expect(pressAt(shellButton('Cancel'), 0, 0)).toBe(true);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test.each([
    ['Escape', () => trayBody()],
    ['Enter', () => trayButton('Cancel')],
  ])('a close by the key %j keeps a press that is still down', (key, target) => {
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    fireEvent.pointerDown(trayButton('Cancel'), { clientX: 0, clientY: 0, buttons: 1 });
    fireEvent.keyDown(target(), { key });
    view.rerender(shell({ onSecondaryClick }));
    fireEvent.pointerUp(shellButton('Cancel'), { clientX: 0, clientY: 0 });
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).not.toHaveBeenCalled();
  });

  test('an action accepted long after the last pointer press guards nothing', () => {
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    advanceTime(armTimeMs);
    pressAt(trayBody(), 0, 0);
    advanceTime(pressLinkMs + 1);
    fireEvent.click(trayButton('Cancel'));
    view.rerender(shell({ onSecondaryClick }));
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('an action accepted inside the link time guards the spot of that press', () => {
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    advanceTime(armTimeMs);
    pressAt(trayBody(), 0, 0);
    advanceTime(pressLinkMs);
    fireEvent.click(trayButton('Cancel'));
    advanceTime(pressLinkMs);
    view.rerender(shell({ onSecondaryClick }));
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).not.toHaveBeenCalled();
  });

  test.each(['Shift', 'a', 'Enter'])('the key %s does not switch the rule off', key => {
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    advanceTime(armTimeMs);
    const point = { clientX: 0, clientY: 0, button: 0, buttons: 1 };
    fireEvent.pointerDown(trayButton('Cancel'), point);
    fireEvent.keyDown(trayBody(), { key });
    fireEvent.pointerUp(trayButton('Cancel'), point);
    fireEvent.click(trayButton('Cancel'), point);
    view.rerender(shell({ onSecondaryClick }));
    const cancel = shellButton('Cancel');
    Object.assign(point, { detail: 1 });
    fireEvent.keyDown(cancel, { key });
    fireEvent.keyDown(cancel, { key, repeat: true });
    fireEvent.pointerDown(cancel, point);
    fireEvent.keyDown(cancel, { key });
    fireEvent.keyUp(cancel, { key });
    fireEvent.pointerUp(cancel, point);
    fireEvent.click(cancel, point);
    pressAt(cancel, 0, 0);
    expect(onSecondaryClick).not.toHaveBeenCalled();
  });

  test('pointerup and mouseup on the spot do not reach the shell either', () => {
    const onUp = vi.fn();
    const content = (
      <div data-spot="" onPointerUp={onUp} onMouseUp={onUp}>
        Spot
      </div>
    );
    const view = render(shell({ overlay: tray(), content }));
    advanceTime(armTimeMs);
    pressAt(trayButton('Cancel'), 0, 0);
    view.rerender(shell({ content }));
    const spot = screen.getByText('Spot');
    fireEvent.pointerDown(spot, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(spot, { clientX: 0, clientY: 0 });
    fireEvent.mouseUp(spot, { clientX: 0, clientY: 0 });
    expect(onUp).not.toHaveBeenCalled();
    fireEvent.click(spot);
    fireEvent.pointerDown(spot, { clientX: farAway, clientY: farAway });
    fireEvent.pointerUp(spot, { clientX: farAway, clientY: farAway });
    fireEvent.mouseUp(spot, { clientX: farAway, clientY: farAway });
    expect(onUp).toHaveBeenCalledTimes(2);
  });

  test.each([400, 700])(
    'a tray the host unmounts %i ms after the press is still guarded',
    delay => {
      const onSecondaryClick = vi.fn();
      const view = render(shell({ onSecondaryClick, overlay: tray() }));
      advanceTime(armTimeMs);
      pressAt(trayButton('Cancel'), 0, 0);
      advanceTime(delay);
      view.rerender(shell({ onSecondaryClick }));
      advanceTime(pressGuardMs - 1);
      pressAt(shellButton('Cancel'), 0, 0);
      expect(onSecondaryClick).not.toHaveBeenCalled();
      advanceTime(1);
      pressAt(shellButton('Cancel'), 0, 0);
      expect(onSecondaryClick).toHaveBeenCalledOnce();
    }
  );

  test('a press is used for one close only', () => {
    const onSecondaryClick = vi.fn();
    const view = closeByPress(onSecondaryClick);
    view.rerender(shell({ onSecondaryClick, overlay: tray() }));
    view.rerender(shell({ onSecondaryClick }));
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('with two trays the guard is taken when the last one leaves', () => {
    const onSecondaryClick = vi.fn();
    const second = tray({ title: 'Second' });
    const view = render(shell({ onSecondaryClick, overlay: tray(), content: second }));
    advanceTime(armTimeMs);
    const trayCancel = Array.from(document.querySelectorAll('[role=dialog] button')).find(
      button => button.textContent === 'Cancel'
    );
    pressAt(trayCancel ?? region(), 0, 0);
    view.rerender(shell({ onSecondaryClick, content: second }));
    view.rerender(shell({ onSecondaryClick }));
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).not.toHaveBeenCalled();
  });

  test('a cancelled pointer leaves nothing behind', () => {
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    fireEvent.pointerDown(trayBody(), { clientX: 0, clientY: 0, buttons: 1 });
    fireEvent.pointerCancel(trayBody());
    view.rerender(shell({ onSecondaryClick }));
    fireEvent.click(shellButton('Cancel'), { detail: 1 });
    advanceTime(reviewTimeMs);
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).toHaveBeenCalledTimes(2);
  });

  describe('a close with the pointer still down', () => {
    function closeWithPointerDown(options: ShellOptions) {
      cleanup();
      const view = render(shell({ ...options, overlay: tray() }));
      fireEvent.pointerDown(trayBody(), { clientX: 0, clientY: 0, buttons: 1 });
      view.rerender(shell(options));
      return view;
    }

    test('swallows a click with no pointer down only for the guard time', () => {
      const onSecondaryClick = vi.fn();
      closeWithPointerDown({ onSecondaryClick });
      advanceTime(pressGuardMs - 1);
      fireEvent.click(shellButton('Cancel'), { detail: 1 });
      expect(onSecondaryClick).not.toHaveBeenCalled();
      closeWithPointerDown({ onSecondaryClick });
      advanceTime(pressGuardMs);
      fireEvent.click(shellButton('Cancel'), { detail: 1 });
      expect(onSecondaryClick).toHaveBeenCalledOnce();
    });

    test('a pointer cancelled after the close ends the drop', () => {
      const onSecondaryClick = vi.fn();
      closeWithPointerDown({ onSecondaryClick });
      fireEvent.pointerCancel(region());
      fireEvent.click(shellButton('Cancel'), { detail: 1 });
      expect(onSecondaryClick).toHaveBeenCalledOnce();
    });

    test('drops nothing inside a tray that opens next', () => {
      const onDismiss = vi.fn();
      const view = closeWithPointerDown({});
      view.rerender(shell({ overlay: tray({ onDismiss }) }));
      expect(fireEvent.click(trayButton('Cancel'), { detail: 1 })).toBe(true);
      expect(onDismiss).toHaveBeenCalledOnce();
    });

    test('a press in a tray that opens next ends the drop', () => {
      const onSpotClick = vi.fn();
      const content = (
        <button type="button" onClick={onSpotClick}>
          Spot
        </button>
      );
      closeWithPointerDown({ content });
      fireEvent.click(shellButton('Spot'), { detail: 1 });
      expect(onSpotClick).not.toHaveBeenCalled();
      const view = closeWithPointerDown({ content });
      view.rerender(shell({ content, overlay: tray() }));
      fireEvent.pointerDown(trayBody(), { clientX: farAway, clientY: farAway, buttons: 1 });
      fireEvent.click(shellButton('Spot'), { detail: 1 });
      expect(onSpotClick).toHaveBeenCalledOnce();
    });
  });

  test('a press outside any control guards a box around its point', () => {
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    fireEvent.pointerDown(trayBody(), { clientX: 100, clientY: 100, buttons: 1 });
    view.rerender(shell({ onSecondaryClick }));
    const cancel = shellButton('Cancel');
    expect(fireEvent.mouseDown(cancel, { clientX: 100, clientY: 100 })).toBe(false);
    fireEvent.click(cancel, { clientX: 100, clientY: 100, detail: 1 });
    pressAt(cancel, 100 + pointMarginPx, 100 + pointMarginPx);
    expect(onSecondaryClick).not.toHaveBeenCalled();
    pressAt(cancel, 100 + pointMarginPx + 1, 100);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('a close long after the last press sets no pointer rule', () => {
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    pressAt(trayBody(), 0, 0);
    advanceTime(pressLinkMs + 1);
    view.rerender(shell({ onSecondaryClick }));
    pressAt(shellButton('Cancel'), 0, 0);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('a shell that never had a tray drops nothing', () => {
    const onSecondaryClick = vi.fn();
    render(shell({ onSecondaryClick }));
    const trigger = shellButton('Change fee');
    expect(fireEvent.keyDown(trigger, { key: 'Enter', repeat: true })).toBe(true);
    expect(fireEvent.keyDown(trigger, { key: 'Escape' })).toBe(true);
    expect(pressAt(shellButton('Cancel'), 0, 0)).toBe(true);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('a key held across the close is dropped until it is pressed afresh', () => {
    const view = render(shell({ overlay: tray() }));
    view.rerender(shell());
    const trigger = shellButton('Change fee');
    expect(fireEvent.keyDown(trigger, { key: 'Enter', repeat: true })).toBe(false);
    advanceTime(pressGuardMs * 2);
    expect(fireEvent.keyDown(trigger, { key: 'Enter', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(trigger, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(trigger, { key: 'Enter', repeat: true })).toBe(true);
  });

  test('an unrelated held key does not hold back any other key or press', () => {
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onSecondaryClick, overlay: tray() }));
    view.rerender(shell({ onSecondaryClick }));
    const cancel = shellButton('Cancel');
    [0, 200, 400, 600, 800].forEach(() => {
      advanceTime(200);
      fireEvent.keyDown(cancel, { key: 'Shift', repeat: true });
    });
    expect(fireEvent.keyDown(cancel, { key: 'Enter' })).toBe(true);
    expect(pressAt(cancel, 0, 0)).toBe(true);
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('a second Escape inside the settle time is consumed, later ones pass', () => {
    const view = render(shell({ overlay: tray() }));
    view.rerender(shell());
    const trigger = shellButton('Change fee');
    advanceTime(keySettleMs - 1);
    expect(fireEvent.keyDown(trigger, { key: 'Escape' })).toBe(false);
    expect(fireEvent.keyDown(trigger, { key: 'Escape', repeat: true })).toBe(false);
    advanceTime(1);
    expect(fireEvent.keyDown(trigger, { key: 'Escape' })).toBe(true);
  });

  test('Enter or Space on the trigger inside the settle time does not reopen the tray', () => {
    const triggerRef = createRef<HTMLElement>();
    const view = render(shell());
    const trigger = shellButton('Change fee');
    Object.assign(triggerRef, { current: trigger });
    view.rerender(shell({ overlay: tray({}, triggerRef) }));
    view.rerender(shell());
    advanceTime(keySettleMs - 1);
    expect(fireEvent.keyDown(trigger, { key: 'Enter' })).toBe(false);
    expect(fireEvent.keyDown(trigger, { key: ' ' })).toBe(false);
    expect(fireEvent.keyDown(shellButton('Cancel'), { key: 'Enter' })).toBe(true);
    advanceTime(1);
    expect(fireEvent.keyDown(trigger, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(trigger, { key: ' ' })).toBe(true);
  });

  test('none of the key rules apply while a tray is open', () => {
    const view = render(shell({ overlay: tray() }));
    view.rerender(shell());
    view.rerender(shell({ overlay: tray() }));
    advanceTime(armTimeMs);
    expect(fireEvent.keyDown(trayBody(), { key: 'ArrowDown', repeat: true })).toBe(true);
  });
});

describe(ApprovalPanel.name, () => {
  function scrollerOf(container: HTMLElement) {
    const scroller = container.querySelector<HTMLElement>('[class*="white-space_break-spaces"]');
    if (!scroller) throw new Error('The panel text is missing');
    return scroller;
  }

  test('plain: draws the text exactly, isolated, in its own colour, with no group and no label', () => {
    const text = 'Line one\n    indented  spaces\n\ttab ';
    const { container } = render(<ApprovalPanel>{text}</ApprovalPanel>);
    const scroller = scrollerOf(container);
    expect(scroller.textContent).toBe(text);
    expect(scroller.className).toContain('unicode-bidi_isolate');
    expect(scroller.className).toContain('ov-wrap_anywhere');
    expect(scroller.className).toContain('c_ink.text-primary');
    expect(screen.queryByRole('group')).toBeNull();
    expect(scroller.children).toHaveLength(0);
  });

  test('labelled: is a group named by the label', () => {
    render(<ApprovalPanel label="Message">Sign in</ApprovalPanel>);
    expect(screen.getByRole('group', { name: 'Message' }).textContent).toBe('MessageSign in');
  });

  test('markup in the text is drawn as text', () => {
    const { container } = render(<ApprovalPanel>{'<img src=x onerror=alert(1)>'}</ApprovalPanel>);
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toBe('<img src=x onerror=alert(1)>');
  });

  test.each(['', '   ', ' \u200B\u202E'])(
    'text with no visible character %j draws the fixed text, subdued',
    text => {
      const { container } = render(<ApprovalPanel>{text}</ApprovalPanel>);
      expect(container.textContent).toBe('No visible text');
      expect(scrollerOf(container).className).toContain('c_ink.text-subdued');
    }
  );

  test('outside any scroller: the code style only when mono, and the given height limit', () => {
    const view = render(<ApprovalPanel>abc</ApprovalPanel>);
    const scroller = scrollerOf(view.container);
    expect(scroller.className).toContain('textStyle_body.02');
    expect(scroller.className).toContain('ov-y_auto');
    expect(scroller.style.maxHeight).toBe('176px');
    view.rerender(
      <ApprovalPanel isMono maxHeight="68px">
        abc
      </ApprovalPanel>
    );
    expect(scroller.className).toContain('textStyle_code');
    expect(scroller.style.maxHeight).toBe('68px');
  });

  test.each([
    ['a shell body', (panel: TrayProps['children']) => shell({ content: panel })],
    ['a tray', (panel: TrayProps['children']) => tray({ children: panel })],
  ])('inside %s: no height limit, no scroller, no tab stop, no hint', (_, host) => {
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(longContent);
    const { baseElement } = render(
      host(
        <ApprovalPanel label="Message" maxHeight="68px">
          abc
        </ApprovalPanel>
      )
    );
    act(() => resizeCallbacks.forEach(callback => callback()));
    const scroller = scrollerOf(baseElement);
    expect(scroller.style.maxHeight).toBe('');
    expect(scroller.className).not.toContain('ov-y_auto');
    expect(scroller.hasAttribute('tabindex')).toBe(false);
    expect(scroller.hasAttribute('role')).toBe(false);
    expect(screen.queryByText('Scroll to read all')).toBeNull();
  });

  test.each([
    ['labelled', 'Message'],
    ['unlabelled', undefined],
  ])('%s: a named tab stop with a scrollbar and a hint only while it overflows', (_, label) => {
    const scrollHeight = vi.spyOn(Element.prototype, 'scrollHeight', 'get');
    scrollHeight.mockReturnValue(0);
    const { container } = render(<ApprovalPanel label={label}>abc</ApprovalPanel>);
    const scroller = scrollerOf(container);
    expect(scroller.className).toContain('::-webkit-scrollbar');
    expect(scroller.hasAttribute('tabindex')).toBe(false);
    expect(scroller.hasAttribute('role')).toBe(false);
    expect(screen.queryByText('Scroll to read all')).toBeNull();
    scrollHeight.mockReturnValue(longContent);
    act(() => resizeCallbacks.forEach(callback => callback()));
    expect(scroller.getAttribute('tabindex')).toBe('0');
    expect(screen.getByRole('group', { name: 'Scrollable text' })).toBe(scroller);
    expect(screen.getByText('Scroll to read all')).toBeTruthy();
  });

  test('measures on mount and again when the text changes', () => {
    const scrollHeight = vi.spyOn(Element.prototype, 'scrollHeight', 'get');
    scrollHeight.mockReturnValue(longContent);
    const view = render(<ApprovalPanel>abc</ApprovalPanel>);
    expect(scrollerOf(view.container).getAttribute('tabindex')).toBe('0');
    scrollHeight.mockReturnValue(0);
    view.rerender(<ApprovalPanel>abcd</ApprovalPanel>);
    expect(scrollerOf(view.container).hasAttribute('tabindex')).toBe(false);
  });

  test('cuts no text', () => {
    const { container } = render(
      <ApprovalPanel label={longUnbroken}>{longUnbroken}</ApprovalPanel>
    );
    ['nowrap', 'trunc_', 'lc_', 'tov_', 'ov_hidden', 'title=', '…'].forEach(style =>
      expect(container.innerHTML).not.toContain(style)
    );
    expect(scrollerOf(container).className).toContain('ov-wrap_anywhere');
  });
});
