import { type ComponentProps, act } from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ApprovalFooter } from './approval-footer.web';
import { ApprovalHeader } from './approval-header.web';
import { ApprovalOptionsProvider } from './approval-options.web';
import { ApprovalShell, pickShellMode } from './approval-shell.web';
import {
  ResizeObserverStub,
  advanceTime,
  longUnbroken,
  resizeCallbacks,
  stubAnimationFrame,
  stubReducedMotion,
  textShorteningStyles,
} from './approval.test-utils.web';

type FooterProps = ComponentProps<typeof ApprovalFooter>;
type Confirmation = NonNullable<FooterProps['confirmation']>;

const reviewTimeMs = 600;
const holdDurationMs = 1200;
const frameMs = 10;
const blockedReason = 'Leather won’t sign requests from a reported site.';
const hold: Confirmation = { mode: 'hold', holdLabel: 'Hold to approve' };
const statement = 'I understand this cannot be undone';
const retypeAddress = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';
const bodyFloor = 160;
const partHeight = 100;
const thresholdHeight = partHeight + bodyFloor + partHeight;
const roomyHeight = 600;
const layout = { frame: roomyHeight, header: partHeight, footer: partHeight, headerInPage: 0 };
function resize(patch: Partial<typeof layout>) {
  Object.assign(layout, patch);
  act(() => resizeCallbacks.forEach(callback => callback()));
}

function body() {
  return screen.getByRole('group', { name: 'Request details' });
}

function readMode() {
  const isScroller = body().className.includes('ov-y_auto');
  const isTabStop = body().getAttribute('tabindex') === '0';
  if (isScroller && isTabStop) return 'pinned';
  if (!isScroller && !isTabStop && body().className.includes('ov-y_visible')) return 'page';
  return 'mixed';
}

interface ShellOptions {
  footer?: Partial<FooterProps>;
  isLaunching?: boolean;
  isSolo?: boolean;
  title?: string;
  onPrimaryClick?(): void;
  onSecondaryClick?(): void;
}

function shell({
  footer,
  isLaunching,
  isSolo,
  title = 'Send BTC',
  onPrimaryClick = vi.fn(),
  onSecondaryClick = vi.fn(),
}: ShellOptions = {}) {
  return (
    <ApprovalOptionsProvider isSolo={isSolo}>
      <ApprovalShell
        title={title}
        isLaunching={isLaunching}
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
        <p>Body row</p>
      </ApprovalShell>
    </ApprovalOptionsProvider>
  );
}

function twoShells(hasSecond: boolean) {
  return (
    <>
      {shell()}
      {hasSecond && shell({ title: 'Sign a message', footer: { blockedReason } })}
    </>
  );
}

function outsideControl(hasShell: boolean) {
  return (
    <>
      <button type="button">Outside</button>
      {hasShell && shell()}
    </>
  );
}

function primary() {
  return screen.getByRole('button', { name: 'Approve' });
}

function cancel() {
  return screen.getByRole('button', { name: 'Cancel' });
}

function holdButton() {
  return screen.getByRole('button', { name: 'Hold to approve' });
}

function heading() {
  return screen.getByRole('heading', { level: 1 });
}

beforeEach(() => {
  Object.assign(layout, {
    frame: roomyHeight,
    header: partHeight,
    footer: partHeight,
    headerInPage: 0,
  });
  resizeCallbacks.length = 0;
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (
    this: HTMLElement
  ) {
    return this.hasAttribute('data-approval-shell') ? layout.frame : 0;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
    this: HTMLElement
  ) {
    if (this.hasAttribute('data-approval-shell')) return layout.frame;
    const parent = this.parentElement;
    if (!parent?.hasAttribute('data-approval-shell')) return 0;
    const isPage = parent.style.gridTemplateRows.includes('max-content');
    if (parent.firstElementChild === this) {
      return layout.header + (isPage ? layout.headerInPage : 0);
    }
    return parent.lastElementChild === this ? layout.footer : 0;
  });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  stubReducedMotion();
  stubAnimationFrame(frameMs);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('ApprovalShell landmarks', () => {
  test('is one region named by the title, with header, body and footer in that order', () => {
    render(shell());
    const region = screen.getByRole('region', { name: 'Send BTC' });
    const body = screen.getByRole('group', { name: 'Request details' });
    const parts = Array.from(region.children);
    expect(parts).toHaveLength(3);
    expect(parts[0]?.querySelector('header')).not.toBeNull();
    expect(parts[1]).toBe(body);
    expect(parts[2]?.querySelector('footer')).not.toBeNull();
    expect(body.contains(heading())).toBe(true);
    expect(body.textContent).toContain('Body row');
    expect(document.querySelectorAll('h1')).toHaveLength(1);
  });

  test('lets the keyboard reach the scrolling body when the parts fit', () => {
    render(shell());
    const region = screen.getByRole('region', { name: 'Send BTC' });
    expect(readMode()).toBe('pinned');
    expect(region.style.gridTemplateRows).toBe('auto minmax(160px, 1fr) auto');
    expect(body().style.minHeight).toBe('0');
    expect(region.className).not.toContain('stable');
  });

  test('the body is no scroller and no tab stop when the parts do not fit', () => {
    layout.frame = thresholdHeight - 1;
    render(shell());
    const region = screen.getByRole('region', { name: 'Send BTC' });
    expect(readMode()).toBe('page');
    expect(region.style.gridTemplateRows).toBe('auto max-content auto');
    expect(body().style.minHeight).toBe('160px');
    expect(region.className).toContain('ov-y_auto');
  });

  test('flips once and holds when the two modes disagree at one frame size', () => {
    layout.headerInPage = -10;
    render(shell());
    resize({ frame: thresholdHeight - 5 });
    const modes = [readMode()];
    resize({});
    modes.push(readMode());
    resize({});
    modes.push(readMode());
    expect(modes).toEqual(['page', 'page', 'page']);
    resize({ frame: thresholdHeight + 1 });
    expect(readMode()).toBe('pinned');
  });

  test('carries the scroll position from the body to the shell and back, in the same body', () => {
    render(shell());
    const region = screen.getByRole('region', { name: 'Send BTC' });
    const pinnedBody = body();
    body().scrollTop = 420;
    resize({ frame: thresholdHeight - 1 });
    expect(body()).toBe(pinnedBody);
    expect(region.scrollTop).toBe(420);
    region.scrollTop = 310;
    resize({ frame: thresholdHeight });
    expect(body().scrollTop).toBe(310);
  });

  test('moves focus from the body to the title when the body stops being a tab stop', () => {
    render(shell({ isSolo: false }));
    body().focus();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    resize({ frame: thresholdHeight - 1 });
    expect(document.activeElement).toBe(heading());
    expect(focus).toHaveBeenCalledOnce();
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  test.each([
    ['to page', thresholdHeight - 1, roomyHeight],
    ['to pinned', roomyHeight, thresholdHeight - 1],
  ])('brings a focused control into view after a flip %s', (_, frame, startFrame) => {
    layout.frame = startFrame;
    render(shell({ isSolo: false }));
    cancel().focus();
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    resize({ frame });
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(scrollIntoView.mock.contexts[0]).toBe(cancel());
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
    expect(document.activeElement).toBe(cancel());
  });

  test('a flip scrolls nothing into view for focus outside the shell', () => {
    render(outsideControl(true));
    screen.getByRole('button', { name: 'Outside' }).focus();
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    resize({ frame: thresholdHeight - 1 });
    expect(readMode()).toBe('page');
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Outside' }));
  });
});

describe(pickShellMode.name, () => {
  const otherSize = 'another size';

  function boxes() {
    const shell = document.createElement('section');
    const headerBox = document.createElement('div');
    const body = document.createElement('div');
    const footerBox = document.createElement('div');
    shell.setAttribute('data-approval-shell', '');
    body.tabIndex = 0;
    shell.append(headerBox, body, footerBox);
    document.body.append(shell);
    return { shell, body, headerBox, footerBox };
  }

  function sizeAt(frame: number) {
    return `0x${frame}`;
  }

  function heldSize(isHeldHere: boolean | undefined, size: string) {
    if (isHeldHere === undefined) return undefined;
    return isHeldHere ? size : otherSize;
  }

  afterEach(() => {
    document.body.replaceChildren();
  });

  test.each([
    ['pinned with room to spare', false, undefined, thresholdHeight + 1, {}, false],
    ['pinned and the parts just fit', false, undefined, thresholdHeight, {}, false],
    ['pinned and one pixel short', false, undefined, thresholdHeight - 1, {}, true],
    [
      'pinned and the header grew',
      false,
      undefined,
      thresholdHeight,
      { header: partHeight + 1 },
      true,
    ],
    [
      'pinned and the footer grew',
      false,
      undefined,
      thresholdHeight,
      { footer: partHeight + 1 },
      true,
    ],
    ['page and still short', true, undefined, thresholdHeight - 1, {}, true],
    ['page and the parts fit again', true, undefined, thresholdHeight, {}, false],
    ['page, held at this frame size, though the parts fit', true, true, thresholdHeight, {}, true],
    ['pinned, held at this frame size, though short', false, true, thresholdHeight - 1, {}, false],
    [
      'page, held at another frame size, and the parts fit',
      true,
      false,
      thresholdHeight,
      {},
      false,
    ],
  ])('%s', (_, isPage, held, frame, patch, expected) => {
    Object.assign(layout, { frame }, patch);
    const mode = { isPage, heldAtSize: heldSize(held, sizeAt(frame)) };
    const picked = pickShellMode(mode, boxes());
    expect(picked.isPage).toBe(expected);
    expect(picked.flip !== undefined).toBe(expected !== isPage);
    if (expected !== isPage) expect(picked.heldAtSize).toBe(sizeAt(frame));
  });

  test('a flip records the scroll position of the scroller it leaves and whether the body had focus', () => {
    const parts = boxes();
    parts.body.scrollTop = 420;
    parts.shell.scrollTop = 310;
    layout.frame = thresholdHeight - 1;
    expect(pickShellMode({ isPage: false }, parts).flip).toEqual({
      scrollTop: 420,
      hadBodyFocus: false,
    });
    parts.body.focus();
    expect(pickShellMode({ isPage: false }, parts).flip?.hadBodyFocus).toBe(true);
    layout.frame = thresholdHeight;
    expect(pickShellMode({ isPage: true }, parts).flip?.scrollTop).toBe(310);
  });

  test('a measure that changes nothing records nothing to restore', () => {
    const parts = boxes();
    parts.body.scrollTop = 420;
    expect(pickShellMode({ isPage: false }, parts)).toEqual({ isPage: false, flip: undefined });
  });
});

describe('ApprovalShell title', () => {
  test('is the level one heading and shows the title as given', () => {
    const title = 'Send  2,400\u00A0STX to   alice.btc';
    render(shell({ title }));
    expect(heading().textContent).toBe(title);
    expect(heading().children).toHaveLength(0);
    expect(heading().getAttribute('tabindex')).toBe('-1');
  });

  test.each([
    ['blank', ''],
    ['white space', ' \n'],
    ['invisible', '\u200B'],
  ])('a %s title shows the fixed text and names the region', (_, title) => {
    render(shell({ title }));
    expect(heading().textContent).toBe('Review this request');
    expect(screen.getByRole('region', { name: 'Review this request' })).not.toBeNull();
  });

  test('a long title is shown whole and can wrap', () => {
    const title = `Send ${longUnbroken} to ${longUnbroken}`;
    const view = render(shell({ title }));
    expect(heading().textContent).toBe(title);
    expect(heading().className).toContain('anywhere');
    textShorteningStyles.forEach(style => expect(view.container.innerHTML).not.toContain(style));
  });
});

describe('ApprovalShell focus', () => {
  test('starts on the title, not on an action, without scrolling', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    render(shell());
    expect(document.activeElement).toBe(heading());
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  test('the title takes focus without drawing a focus ring', () => {
    render(shell());
    expect(document.activeElement).toBe(heading());
    expect(heading().className).not.toContain('focus');
  });

  test('starts on the blocked reason when the request is blocked from the first render', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    render(shell({ footer: { blockedReason } }));
    const alert = screen.getByRole('alert');
    expect(document.activeElement).toBe(alert);
    expect(alert.textContent).toBe(blockedReason);
    expect(alert.getAttribute('tabindex')).toBe('-1');
    expect(focus).toHaveBeenCalledOnce();
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  test('does not move focus when a reason appears later', () => {
    const view = render(shell());
    view.rerender(shell({ footer: { blockedReason } }));
    expect(document.activeElement).toBe(heading());
  });

  test('moves no focus when it is one of many on a page', () => {
    render(shell({ isSolo: false, footer: { blockedReason } }));
    expect(document.activeElement).toBe(document.body);
  });

  test('is solo without an options provider', () => {
    render(
      <ApprovalShell title="Send BTC" header={null} footer={null}>
        <p>Body row</p>
      </ApprovalShell>
    );
    expect(document.activeElement).toBe(heading());
  });

  test('takes no focus when it becomes solo after it mounted', () => {
    const view = render(shell({ isSolo: false }));
    expect(document.activeElement).toBe(document.body);
    view.rerender(shell({ isSolo: true }));
    view.rerender(shell({ isSolo: true, footer: { hint: 'Fee updated' } }));
    expect(document.activeElement).toBe(document.body);
  });

  test('a second shell does not take focus from a control in the first', () => {
    const view = render(twoShells(false));
    cancel().focus();
    view.rerender(twoShells(true));
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(2);
    expect(document.activeElement).toBe(screen.getAllByRole('button', { name: 'Cancel' })[0]);
  });

  test('takes focus from a control outside any shell', () => {
    const view = render(outsideControl(false));
    screen.getByRole('button', { name: 'Outside' }).focus();
    view.rerender(outsideControl(true));
    expect(document.activeElement).toBe(heading());
  });

  test('a later render leaves focus on a control outside the shell', () => {
    const view = render(outsideControl(true));
    const outside = screen.getByRole('button', { name: 'Outside' });
    outside.focus();
    view.rerender(outsideControl(true));
    expect(document.activeElement).toBe(outside);
  });
});

describe('ApprovalShell footer', () => {
  test('keeps the same footer element when the step changes', () => {
    const view = render(shell());
    const footer = document.querySelector('footer');
    view.rerender(
      shell({ title: 'Sign a message', footer: { requestKey: 'request-2', hint: 'New step' } })
    );
    expect(document.querySelector('footer')).toBe(footer);
    expect(footer?.textContent).toContain('New step');
  });

  test.each([
    ['the primary', primary],
    ['Cancel', cancel],
  ])('a new request moves focus from %s to the footer, where keys do nothing', (_, action) => {
    const onPrimaryClick = vi.fn();
    const onSecondaryClick = vi.fn();
    const view = render(shell({ onPrimaryClick, onSecondaryClick }));
    advanceTime(reviewTimeMs);
    action().focus();
    view.rerender(
      shell({
        title: 'Sign a message',
        footer: { requestKey: 'request-2' },
        onPrimaryClick,
        onSecondaryClick,
      })
    );
    const footer = document.querySelector('footer');
    expect(document.activeElement).toBe(footer);
    advanceTime(reviewTimeMs);
    if (footer) fireEvent.keyDown(footer, { key: ' ' });
    if (footer) fireEvent.keyUp(footer, { key: ' ' });
    expect(onPrimaryClick).not.toHaveBeenCalled();
    expect(onSecondaryClick).not.toHaveBeenCalled();
  });

  test('a change inside the same request leaves focus on the action', () => {
    const view = render(shell());
    cancel().focus();
    view.rerender(shell({ footer: { hint: 'Fee updated' } }));
    expect(document.activeElement).toBe(cancel());
  });

  test('a new request moves focus from the acknowledge switch to the footer', () => {
    const onAcknowledgedChange = vi.fn();
    const confirmation: Confirmation = { mode: 'acknowledge', statement, onAcknowledgedChange };
    const view = render(shell({ footer: { confirmation } }));
    screen.getByRole('switch').focus();
    view.rerender(shell({ footer: { confirmation, requestKey: 'request-2' } }));
    const footer = document.querySelector('footer');
    expect(document.activeElement).toBe(footer);
    if (footer) fireEvent.keyDown(footer, { key: ' ' });
    if (footer) fireEvent.keyUp(footer, { key: ' ' });
    expect(onAcknowledgedChange).not.toHaveBeenCalled();
  });

  test('a new request moves focus from the retype field to the footer', () => {
    const confirmation: Confirmation = {
      mode: 'retype',
      prompt: 'Type the highlighted characters',
      value: retypeAddress,
      start: 16,
      length: 4,
      onEntryChange: vi.fn(),
    };
    const view = render(shell({ footer: { confirmation } }));
    screen.getByRole('textbox').focus();
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
    view.rerender(shell({ footer: { confirmation, requestKey: 'request-2' } }));
    expect(document.activeElement).toBe(document.querySelector('footer'));
  });

  test('a change inside the same request leaves focus on the switch', () => {
    const confirmation: Confirmation = {
      mode: 'acknowledge',
      statement,
      onAcknowledgedChange: vi.fn(),
    };
    const view = render(shell({ footer: { confirmation } }));
    screen.getByRole('switch').focus();
    view.rerender(shell({ footer: { confirmation, hint: 'Fee updated' } }));
    expect(document.activeElement).toBe(screen.getByRole('switch'));
  });

  test('Escape neither confirms nor cancels', () => {
    const onPrimaryClick = vi.fn();
    const onSecondaryClick = vi.fn();
    render(shell({ onPrimaryClick, onSecondaryClick }));
    advanceTime(reviewTimeMs);
    const targets = [screen.getByRole('region', { name: 'Send BTC' }), heading(), primary()];
    targets.forEach(target => {
      fireEvent.keyDown(target, { key: 'Escape' });
      fireEvent.keyUp(target, { key: 'Escape' });
    });
    expect(onPrimaryClick).not.toHaveBeenCalled();
    expect(onSecondaryClick).not.toHaveBeenCalled();
  });
});

describe('ApprovalShell launch state', () => {
  test('the primary confirms when the shell is not launching', () => {
    const onPrimaryClick = vi.fn();
    render(shell({ onPrimaryClick }));
    advanceTime(reviewTimeMs);
    expect(primary()).toHaveProperty('disabled', false);
    fireEvent.click(primary());
    expect(onPrimaryClick).toHaveBeenCalledOnce();
  });

  test('the primary is drawn disabled and does not confirm while the shell is launching', () => {
    const onPrimaryClick = vi.fn();
    render(shell({ isLaunching: true, onPrimaryClick }));
    advanceTime(reviewTimeMs * 2);
    expect(primary()).toHaveProperty('disabled', true);
    fireEvent.click(primary());
    expect(onPrimaryClick).not.toHaveBeenCalled();
  });

  test('Cancel works while the shell is launching', () => {
    const onSecondaryClick = vi.fn();
    render(shell({ isLaunching: true, onSecondaryClick }));
    fireEvent.click(cancel());
    expect(onSecondaryClick).toHaveBeenCalledOnce();
  });

  test('the footer and its buttons are the same elements when launching changes', () => {
    const view = render(shell());
    const footer = document.querySelector('footer');
    const buttons = [primary(), cancel()];
    view.rerender(shell({ isLaunching: true }));
    expect(document.querySelector('footer')).toBe(footer);
    expect([primary(), cancel()]).toEqual(buttons);
    view.rerender(shell());
    expect(document.querySelector('footer')).toBe(footer);
    expect([primary(), cancel()]).toEqual(buttons);
  });

  test('the primary is not ready the instant launching ends', () => {
    const onPrimaryClick = vi.fn();
    const view = render(shell({ isLaunching: true, onPrimaryClick }));
    advanceTime(reviewTimeMs * 2);
    view.rerender(shell({ onPrimaryClick }));
    expect(primary()).toHaveProperty('disabled', false);
    fireEvent.click(primary());
    advanceTime(reviewTimeMs - 1);
    fireEvent.click(primary());
    expect(onPrimaryClick).not.toHaveBeenCalled();
    advanceTime(1);
    fireEvent.click(primary());
    expect(onPrimaryClick).toHaveBeenCalledOnce();
  });

  test('a hold in flight is cancelled when launching starts', () => {
    const onPrimaryClick = vi.fn();
    const view = render(shell({ footer: { confirmation: hold }, onPrimaryClick }));
    advanceTime(reviewTimeMs);
    const button = holdButton();
    fireEvent.pointerDown(button, { button: 0 });
    advanceTime(holdDurationMs - frameMs);
    expect(button.getAttribute('data-hold-state')).toBe('holding');
    view.rerender(shell({ footer: { confirmation: hold }, isLaunching: true, onPrimaryClick }));
    expect(holdButton()).toBe(button);
    expect(button.getAttribute('data-hold-state')).toBe('idle');
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).not.toHaveBeenCalled();
    expect(button.getAttribute('data-hold-state')).toBe('idle');
  });

  test('a hold that ends in the commit where launching starts never shows as done', () => {
    const onPrimaryClick = vi.fn();
    const view = render(shell({ footer: { confirmation: hold }, onPrimaryClick }));
    advanceTime(reviewTimeMs);
    fireEvent.pointerDown(holdButton(), { button: 0 });
    advanceTime(holdDurationMs - frameMs);
    act(() => {
      view.rerender(shell({ footer: { confirmation: hold }, isLaunching: true, onPrimaryClick }));
      vi.advanceTimersByTime(frameMs);
    });
    expect(onPrimaryClick).not.toHaveBeenCalled();
    expect(holdButton().getAttribute('data-hold-state')).toBe('idle');
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).not.toHaveBeenCalled();
    expect(holdButton().getAttribute('data-hold-state')).toBe('idle');
  });

  test('a finished hold shows as done once the action has been called', () => {
    const onPrimaryClick = vi.fn();
    render(shell({ footer: { confirmation: hold }, onPrimaryClick }));
    advanceTime(reviewTimeMs);
    fireEvent.pointerDown(holdButton(), { button: 0 });
    advanceTime(holdDurationMs);
    expect(onPrimaryClick).toHaveBeenCalledOnce();
    expect(primary().getAttribute('data-hold-state')).toBe('done');
  });
});
