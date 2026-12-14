import { type ReactNode, act, createRef } from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ApprovalFooter } from './approval-footer.web';
import { ApprovalHeader } from './approval-header.web';
import { ApprovalPanel } from './approval-panel.web';
import { ApprovalShell } from './approval-shell.web';
import { ApprovalTray } from './approval-tray.web';
import {
  ResizeObserverStub,
  expectNothingShortened,
  longUnbroken,
  renderInTrayHost,
  resizeCallbacks,
  stubAnimationFrame,
  stubReducedMotion,
} from './approval.test-utils.web';

const frameMs = 10;
const longContent = 2000;

function shell(content: ReactNode) {
  return (
    <ApprovalShell
      title="Sign a message"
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
          onPrimaryClick={vi.fn()}
          onSecondaryClick={vi.fn()}
        />
      }
    >
      {content}
    </ApprovalShell>
  );
}

function tray(content: ReactNode) {
  return (
    <ApprovalTray
      title="Message"
      action={{ label: 'Done', onClick: vi.fn() }}
      returnFocusRef={createRef<HTMLElement>()}
      onDismiss={vi.fn()}
    >
      {content}
    </ApprovalTray>
  );
}

beforeEach(() => {
  resizeCallbacks.length = 0;
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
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
    ['a shell body', (panel: ReactNode) => shell(panel)],
    ['a tray', (panel: ReactNode) => tray(panel)],
  ])('inside %s: no height limit, no scroller, no tab stop, no hint', (_, host) => {
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(longContent);
    const { baseElement } = renderInTrayHost(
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
    expectNothingShortened(container);
    expect(scrollerOf(container).className).toContain('ov-wrap_anywhere');
  });
});
