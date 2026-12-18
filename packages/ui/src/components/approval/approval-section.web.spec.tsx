import type { ComponentProps, ReactNode } from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import {
  ApprovalCaution,
  ApprovalGuarantee,
  ApprovalNote,
  ApprovalWeakGuarantee,
} from './approval-notices.web';
import { ApprovalOptionsProvider } from './approval-options.web';
import { ApprovalRow } from './approval-rows.web';
import {
  ApprovalCollapsibleSection,
  ApprovalFieldGroup,
  ApprovalGroup,
  ApprovalLimits,
  ApprovalMovements,
  ApprovalSection,
} from './approval-section.web';
import { longUnbroken } from './approval.test-utils.web';

type MovementsProps = ComponentProps<typeof ApprovalMovements>;
type AssetProps = NonNullable<MovementsProps['assets']>[number];
type CollapsibleProps = Omit<ComponentProps<typeof ApprovalCollapsibleSection>, 'children'>;
type PlainProps = Omit<ComponentProps<typeof ApprovalSection>, 'children'>;

const address = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';
const connectorIcon = 'arrow-down';
const recipientLabel = 'Goes to';
const reversedLabel = 'Details\u202E tnuoccA';

function asset(label: string, direction: AssetProps['direction']): AssetProps {
  return { icon: null, label, amount: `1 ${label}`, direction };
}

function movements(props: MovementsProps, children?: ReactNode) {
  return section(
    <>
      <ApprovalMovements {...props} />
      {children}
    </>
  );
}

function WrappedRow() {
  return <ApprovalRow label="Wrapped" value="inside" />;
}

function section(children: ReactNode, props: PlainProps = {}) {
  return (
    <ApprovalOptionsProvider isSolo={false}>
      <ApprovalSection label="What moves" {...props}>
        {children}
      </ApprovalSection>
    </ApprovalOptionsProvider>
  );
}

function disclosure(children: ReactNode, props: CollapsibleProps) {
  return (
    <ApprovalOptionsProvider isSolo={false}>
      <ApprovalCollapsibleSection {...props}>{children}</ApprovalCollapsibleSection>
    </ApprovalOptionsProvider>
  );
}

afterEach(() => {
  cleanup();
});

describe(ApprovalSection.name, () => {
  test('is a region named by its heading, at level 2 unless told otherwise', () => {
    const view = render(section(<ApprovalRow label="Nonce" value="12" />, { label: 'Network' }));
    expect(screen.getByRole('region', { name: 'Network' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Network' })).toBeTruthy();
    view.rerender(
      section(<ApprovalRow label="Nonce" value="12" />, { label: 'Network', headingLevel: 3 })
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Network' })).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  test('a hidden heading still names the region, whatever the title says', () => {
    render(
      section(<ApprovalRow label="Nonce" value="12" />, {
        label: 'Network',
        isHeadingHidden: true,
      })
    );
    expect(screen.getByRole('region', { name: 'Network' })).toBeTruthy();
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.queryByText('Network')).toBeNull();
  });

  test('the title What moves is drawn like any other title', () => {
    render(movements({ assets: [asset('STX', 'out')] }));
    expect(screen.getByRole('heading', { level: 2, name: 'What moves' })).toBeTruthy();
  });

  test.each([undefined, '', ' \u200B'])('a section with the label %j has no heading', label => {
    const { container } = render(section(<ApprovalRow label="Nonce" value="12" />, { label }));
    expect(screen.queryByRole('heading')).toBeNull();
    expect(container.querySelector('section')?.hasAttribute('aria-labelledby')).toBe(false);
    expect(screen.getByText('12')).toBeTruthy();
  });

  test.each([
    ['nothing', null],
    ['false and null', [false, null]],
    ['an empty fragment', <></>],
  ])('a section holding %s draws nothing, not even its heading', (_, children) => {
    const { container } = render(section(children, { trailing: <span>2 of 3</span> }));
    expect(container.innerHTML).toBe('');
  });

  test('a hostile title is drawn whole, as text, isolated', () => {
    const { container } = render(
      section(<ApprovalRow label="Nonce" value="12" />, {
        label: `<img src=x>${reversedLabel}${longUnbroken}`,
      })
    );
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading.textContent).toBe(`<img src=x>${reversedLabel}${longUnbroken}`);
    expect(heading.className).toContain('unicode-bidi_isolate');
    expect(heading.className).toContain('ov-wrap_anywhere');
    expect(container.querySelector('img')).toBeNull();
  });

  test('draws the trailing node beside the heading', () => {
    render(section(<ApprovalRow label="Nonce" value="12" />, { trailing: <span>2 of 3</span> }));
    expect(screen.getByText('2 of 3')).toBeTruthy();
  });
});

describe(ApprovalMovements.name, () => {
  test('outgoing rows come first by direction, never by what the label says', () => {
    const { container } = render(
      movements({
        assets: [asset('You send', 'in'), asset('Neutral', 'neutral'), asset('You receive', 'out')],
      })
    );
    const html = container.innerHTML;
    expect(html.indexOf('1 You receive')).toBeGreaterThan(-1);
    expect(html.indexOf('1 You receive')).toBeLessThan(html.indexOf('1 You send'));
    expect(html.indexOf('1 You send')).toBeLessThan(html.indexOf('1 Neutral'));
  });

  test('an outgoing row is joined to the recipient, which comes before incoming rows', () => {
    const { container } = render(
      movements({
        assets: [asset('In', 'in'), asset('Out', 'out')],
        recipients: [{ address, label: recipientLabel }],
      })
    );
    const html = container.innerHTML;
    expect(html).toContain(connectorIcon);
    expect(html.indexOf('1 Out')).toBeGreaterThan(-1);
    expect(html.indexOf('1 Out')).toBeLessThan(html.indexOf(connectorIcon));
    expect(html.indexOf(connectorIcon)).toBeLessThan(html.indexOf(recipientLabel));
    expect(html.indexOf(recipientLabel)).toBeLessThan(html.indexOf('1 In'));
  });

  test.each<[string, MovementsProps]>([
    ['no outgoing row', { assets: [asset('In', 'in')], recipients: [{ address }] }],
    ['no recipient', { assets: [asset('Out', 'out'), asset('In', 'in')] }],
    ['only a neutral row', { assets: [asset('Stake', 'neutral')] }],
  ])('with %s there is no connector', (_, props) => {
    const { container } = render(movements(props));
    expect(container.innerHTML).not.toContain(connectorIcon);
  });

  test('a swap draws no connector, also with a recipient', () => {
    const { container } = render(
      movements({ isSwap: true, assets: [asset('Out', 'out')], recipients: [{ address }] })
    );
    expect(container.innerHTML).not.toContain(connectorIcon);
  });

  test('a strict limit is attached to the outgoing row; a standalone one gets the Limits card', () => {
    const view = render(
      movements({
        assets: [asset('Out', 'out')],
        limits: [{ kind: 'strict', text: 'Nothing else can move.' }],
      })
    );
    expect(screen.getByText('Nothing else can move.')).toBeTruthy();
    expect(screen.queryByText('Limits')).toBeNull();
    view.rerender(
      movements({
        assets: [asset('Out', 'out')],
        limits: [{ kind: 'strict', text: 'Nothing else can move.', isStandalone: true }],
      })
    );
    expect(screen.getByText('Limits')).toBeTruthy();
  });

  test('with two outgoing rows a strict limit goes to the Limits card, not into the last one', () => {
    const { container } = render(
      movements({
        assets: [asset('First', 'out'), asset('Second', 'out')],
        limits: [{ kind: 'strict', text: 'Nothing else can move.' }],
      })
    );
    const limits = screen.getByText('Limits');
    const text = screen.getByText('Nothing else can move.');
    const html = container.innerHTML;
    expect(html.indexOf('1 Second')).toBeLessThan(html.indexOf('Limits'));
    expect(limits.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText('1 Second').closest('[class*="bd-w_1"]')?.contains(text)).toBe(false);
  });

  test('a weak limit is drawn before the rows, as a caution', () => {
    const { container } = render(
      movements({
        assets: [asset('Out', 'out')],
        limits: [{ kind: 'unrestricted', text: 'Anything can move.' }],
      })
    );
    const html = container.innerHTML;
    expect(html.indexOf('Anything can move.')).toBeLessThan(html.indexOf('1 Out'));
    expect(screen.queryByText('Limits')).toBeNull();
  });

  test('what follows the movements is drawn after them, in the order given', () => {
    const { container } = render(
      movements(
        { assets: [asset('Out', 'out')] },
        <>
          <ApprovalFieldGroup>
            <ApprovalRow label="Memo" value="first" />
          </ApprovalFieldGroup>
          <ApprovalNote>second</ApprovalNote>
        </>
      )
    );
    const html = container.innerHTML;
    expect(html.indexOf('1 Out')).toBeLessThan(html.indexOf('first'));
    expect(html.indexOf('first')).toBeLessThan(html.indexOf('second'));
  });

  test('with nothing to show it draws nothing', () => {
    const { container } = render(<ApprovalMovements />);
    expect(container.innerHTML).toBe('');
  });
});

describe('Approval groups', () => {
  function cardOf(text: string) {
    return screen.getByText(text).closest('[class*="bd-w_1"]');
  }

  test.each([
    ['a field group', ApprovalFieldGroup],
    ['a plain group', ApprovalGroup],
  ])('%s puts its rows in one card, also a row inside another component', (_, Group) => {
    render(
      section(
        <Group>
          <ApprovalRow label="Nonce" value="12" />
          <WrappedRow />
          <>
            <ApprovalRow label="Memo" value="third" />
          </>
        </Group>
      )
    );
    expect(cardOf('12')).not.toBeNull();
    expect(cardOf('inside')).toBe(cardOf('12'));
    expect(cardOf('third')).toBe(cardOf('12'));
  });

  test('two groups are two cards', () => {
    render(
      section(
        <>
          <ApprovalFieldGroup>
            <ApprovalRow label="Nonce" value="12" />
          </ApprovalFieldGroup>
          <ApprovalFieldGroup>
            <ApprovalRow label="Memo" value="second" />
          </ApprovalFieldGroup>
        </>
      )
    );
    expect(cardOf('12')).not.toBe(cardOf('second'));
  });

  test.each([
    ['a field group', <ApprovalFieldGroup key="group">{null}</ApprovalFieldGroup>],
    ['a plain group', <ApprovalGroup key="group">{[false, null]}</ApprovalGroup>],
    ['a limits card', <ApprovalLimits key="group">{null}</ApprovalLimits>],
  ])('%s holding nothing draws nothing', (_, group) => {
    const { container } = render(group);
    expect(container.innerHTML).toBe('');
  });

  test('a limits card names its limits', () => {
    render(
      <ApprovalLimits>
        <ApprovalGuarantee kind="strict">Nothing else can move.</ApprovalGuarantee>
      </ApprovalLimits>
    );
    expect(cardOf('Limits')).toBe(cardOf('Nothing else can move.'));
  });
});

describe(ApprovalCollapsibleSection.name, () => {
  function collapsible(isOpen: boolean, onToggle = vi.fn(), label = 'Details') {
    return disclosure(<ApprovalRow label="Nonce" value="12" />, {
      label,
      summary: 'Nonce 12',
      isOpen,
      onToggle,
    });
  }

  test('closed: a button in a heading, the summary, and the rows not in the page', () => {
    render(collapsible(false));
    const button = screen.getByRole('button', { name: 'Details Nonce 12' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.parentElement?.tagName).toBe('H2');
    expect(screen.getByRole('region', { name: 'Details' })).toBeTruthy();
    expect(screen.queryByText('12')).toBeNull();
  });

  test('closed: warnings stay in the page, only the rest is hidden', () => {
    const children = (
      <>
        <ApprovalRow label="Nonce" value="12" />
        <ApprovalGuarantee kind="strict">Nothing else can move.</ApprovalGuarantee>
      </>
    );
    const props = {
      label: 'Details',
      warnings: (
        <>
          <ApprovalWeakGuarantee kind="unrestricted">Anything can move.</ApprovalWeakGuarantee>
          <ApprovalCaution title="Unknown contract">Check it first.</ApprovalCaution>
        </>
      ),
      onToggle: vi.fn(),
    };
    const view = render(disclosure(children, { ...props, isOpen: false }));
    expect(screen.getByText('Anything can move.')).toBeTruthy();
    expect(screen.getByText('Unknown contract')).toBeTruthy();
    expect(screen.queryByText('12')).toBeNull();
    expect(screen.queryByText('Nothing else can move.')).toBeNull();
    view.rerender(disclosure(children, { ...props, isOpen: true }));
    expect(screen.getAllByText('Anything can move.')).toHaveLength(1);
    expect(screen.getAllByText('Unknown contract')).toHaveLength(1);
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('Nothing else can move.')).toBeTruthy();
  });

  test('closed with only warnings: the warnings are still drawn', () => {
    render(
      disclosure(null, {
        label: 'Details',
        warnings: <ApprovalCaution title="Unknown contract">Check it first.</ApprovalCaution>,
        isOpen: false,
        onToggle: vi.fn(),
      })
    );
    expect(screen.getByText('Unknown contract')).toBeTruthy();
  });

  test('open: the rows are drawn, the summary is not, and the button points at them', () => {
    render(collapsible(true));
    const button = screen.getByRole('button', { name: 'Details' });
    expect(button.getAttribute('aria-expanded')).toBe('true');
    const content = document.getElementById(String(button.getAttribute('aria-controls')));
    expect(content?.textContent).toContain('12');
    expect(screen.queryByText('Nonce 12')).toBeNull();
  });

  test('is controlled: a press asks to toggle and changes nothing by itself', () => {
    const onToggle = vi.fn();
    const view = render(collapsible(false, onToggle));
    fireEvent.click(screen.getByRole('button'));
    expect(onToggle).toHaveBeenCalledOnce();
    expect(screen.queryByText('12')).toBeNull();
    view.rerender(collapsible(true, onToggle));
    expect(screen.getByText('12')).toBeTruthy();
  });

  test('takes the heading level and a blank label draws the fixed text', () => {
    render(
      disclosure(<ApprovalRow label="Nonce" value="12" />, {
        label: ' ',
        headingLevel: 3,
        isOpen: false,
        onToggle: vi.fn(),
      })
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Details' })).toBeTruthy();
  });

  test('a long summary is drawn whole', () => {
    render(
      disclosure(<ApprovalRow label="Nonce" value="12" />, {
        label: 'Details',
        summary: longUnbroken,
        isOpen: false,
        onToggle: vi.fn(),
      })
    );
    const summary = screen.getByText(longUnbroken);
    expect(summary.className).toContain('ov-wrap_anywhere');
    expect(summary.className).not.toContain('trunc_');
  });

  test('with nothing inside it draws nothing', () => {
    const { container } = render(disclosure(null, { isOpen: true, onToggle: vi.fn() }));
    expect(container.innerHTML).toBe('');
  });
});
