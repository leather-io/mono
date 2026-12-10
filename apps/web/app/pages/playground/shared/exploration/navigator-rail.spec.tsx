// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import {
  type ExplorationConfig,
  variantDefaultScreen,
  variantFlow,
  variantNavigation,
} from './exploration-config';
import { NavigatorRail } from './navigator-rail';
import type { ExplorationParams } from './use-exploration-params';

type Variant = 'today' | 'a' | 'b';
type Screen = 'one' | 'two' | 'three';

function Blank() {
  return null;
}

function variant(label: string) {
  return {
    label,
    module: {
      meta: { title: `Variant ${label}`, summary: `Summary ${label}` },
      screens: { one: Blank, two: Blank, three: Blank },
    },
  };
}

const concept = {
  title: 'Concept',
  builtFrom: [],
  bet: { text: 'Bet', source: 'notes' },
  why: [],
  tradeOff: { text: 'Trade-off', source: 'notes' },
  openQuestions: [],
} as const;

const base: ExplorationConfig<Variant, Screen> = {
  title: 'Area',
  variantIds: ['today', 'a', 'b'],
  screenIds: ['one', 'two', 'three'],
  defaultVariant: 'a',
  defaultScreen: 'one',
  baselineVariant: 'today',
  todayEntry: 'recreated',
  variants: { today: variant('Today'), a: variant('A'), b: variant('B') },
  screens: {
    one: { label: 'Screen one', job: 'one' },
    two: { label: 'Screen two', job: 'two' },
    three: { label: 'Screen three', job: 'three' },
  },
  today: { flows: [], image: name => name },
  concepts: {
    today: { ...concept, why: [], openQuestions: [], builtFrom: [] },
    a: { ...concept, why: [], openQuestions: [], builtFrom: [] },
    b: { ...concept, why: [], openQuestions: [], builtFrom: [] },
  },
  journey: [],
  references: { byVariant: { today: [], a: [], b: [] } },
};

const featured: ExplorationConfig<Variant, Screen> = {
  ...base,
  featuredVariant: 'b',
  variants: {
    ...base.variants,
    b: {
      ...variant('B'),
      defaultScreen: 'three',
      flow: {
        order: ['three', 'one', 'two'],
        sections: [
          { before: 'three', label: 'Main flow' },
          { before: 'two', label: 'Other states' },
        ],
      },
    },
  },
};

function paramsFor(variant: Variant, overrides: Partial<ExplorationParams<Variant, Screen>> = {}) {
  const params: ExplorationParams<Variant, Screen> = {
    overview: false,
    variant,
    screen: 'one',
    actual: false,
    step: null,
    theme: 'light',
    frame: 'popup',
    sheet: false,
    compare: false,
    ...overrides,
  };
  return params;
}

function renderRail(
  config: ExplorationConfig<Variant, Screen>,
  params: ExplorationParams<Variant, Screen>
) {
  const onSelectVariant = vi.fn();
  render(
    <NavigatorRail
      config={config}
      params={params}
      open
      showHotspots={false}
      onToggleOpen={vi.fn()}
      onShowHotspots={vi.fn()}
      onSelectToday={vi.fn()}
      onSelectVariant={onSelectVariant}
      onSelectScreen={vi.fn()}
      onSelectStep={vi.fn()}
      onSelectView={vi.fn()}
      onChange={vi.fn()}
    />
  );
  return { onSelectVariant };
}

afterEach(cleanup);

describe('exploration config helpers', () => {
  test('without a featured variant every concept is listed and nothing is grouped', () => {
    expect(variantNavigation(base)).toEqual({ featured: undefined, others: ['a', 'b'] });
    expect(variantDefaultScreen(base, 'b')).toBe('one');
    expect(variantFlow(base, 'a').sections).toEqual([]);
  });

  test('a featured variant is split from the others and keeps its own default screen', () => {
    expect(variantNavigation(featured)).toEqual({ featured: 'b', others: ['a'] });
    expect(variantDefaultScreen(featured, 'b')).toBe('three');
    expect(variantDefaultScreen(featured, 'a')).toBe('one');
    expect(variantFlow(featured, 'b').sections.map(section => section.before)).toEqual([
      'three',
      'two',
    ]);
  });
});

describe('navigator rail', () => {
  test('renders Today and Variants as before when no variant is featured', () => {
    renderRail(base, paramsFor('a'));
    expect(screen.getByRole('heading', { name: 'Today' })).toBeDefined();
    expect(screen.getByRole('heading', { name: 'Variants' })).toBeDefined();
    expect(screen.getByText('Variant A')).toBeDefined();
    expect(screen.getByText('Variant B')).toBeDefined();
    expect(screen.queryByText('Chosen direction')).toBeNull();
    expect(screen.queryByRole('button', { name: /Other explorations/ })).toBeNull();
  });

  test('puts the featured variant on top and folds the rest away', () => {
    const { onSelectVariant } = renderRail(featured, paramsFor('b', { screen: 'three' }));
    expect(screen.getByRole('heading', { name: 'Chosen direction' })).toBeDefined();
    expect(screen.getByText('Variant B')).toBeDefined();
    expect(screen.queryByText('Variant A')).toBeNull();
    expect(screen.queryByText('Recreated flow')).toBeNull();

    const group = screen.getByRole('button', { name: /Other explorations/ });
    expect(group.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(group);
    expect(group.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Recreated flow')).toBeDefined();
    fireEvent.click(screen.getByText('Variant A'));
    expect(onSelectVariant).toHaveBeenCalledWith('a');
  });

  test('opens the group when a deep link selects one of the other variants', () => {
    renderRail(featured, paramsFor('a'));
    const group = screen.getByRole('button', { name: /Other explorations/ });
    expect(group.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Variant A')).toBeDefined();
  });

  test('lists the featured variant’s screens in its order, under its section labels', () => {
    renderRail(featured, paramsFor('b', { screen: 'three' }));
    const items = screen.getAllByRole('listitem').map(item => item.textContent);
    expect(items).toEqual([
      'Main flow',
      '1Screen three',
      '2Screen one',
      'Other states',
      '3Screen two',
    ]);
  });
});
