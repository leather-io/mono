import { describe, expect, test } from 'vitest';

import {
  type VariantModes,
  focusedScreen,
  modeHref,
  readModeParams,
  screenCounts,
  showLabels,
  shownGroups,
  writeModeParams,
} from './exploration-modes';

type Screen = 'proto' | 'home' | 'review' | 'sent' | 'error' | 'compare';

const modes: VariantModes<Screen> = {
  groups: [
    {
      id: 'send',
      label: 'Send',
      description: 'Review and its states',
      screens: [
        { screen: 'home', role: 'context' },
        { screen: 'review', label: 'Review' },
        { screen: 'sent', label: 'Sent' },
      ],
    },
    { id: 'errors', label: 'Errors', description: 'Failures', screens: [{ screen: 'error' }] },
  ],
  prototype: {
    screen: 'proto',
    flows: [
      {
        id: 'send',
        label: 'Send',
        description: 'Home to sent',
        steps: [
          { label: 'Home' },
          { label: 'Review', action: 'continue' },
          { label: 'Sent', action: 'confirm' },
        ],
      },
      { id: 'free', label: 'Explore freely', description: 'No script', steps: [] },
    ],
  },
};

function read(search: string, screen: Screen = 'proto') {
  const query = new URLSearchParams(search);
  const asked = query.get('screen');
  const known: Screen[] = ['proto', 'home', 'review', 'sent', 'error', 'compare'];
  return readModeParams(query, modes, {
    screen: known.find(id => id === asked) ?? screen,
    sheet: query.get('sheet') === '1',
  });
}

function write(search: string, merged: Parameters<typeof writeModeParams>[2]) {
  const query = new URLSearchParams(search);
  writeModeParams(query, modes, merged);
  return query.toString();
}

describe('screen groups', () => {
  test('Key screens leaves context screens out; Full flow keeps them in flow order', () => {
    expect(
      shownGroups(modes, 'key').map(group => group.entries.map(entry => entry.screen))
    ).toEqual([['review', 'sent'], ['error']]);
    expect(shownGroups(modes, 'full')[0]?.entries.map(entry => entry.role)).toEqual([
      'context',
      'changed',
      'changed',
    ]);
    expect(screenCounts(modes)).toEqual({ key: 3, full: 4 });
    expect(showLabels(modes)).toEqual({ key: 'Key screens (3)', full: 'Full flow (4)' });
  });

  test('a focused screen knows its group and its neighbours in the grid order', () => {
    expect(focusedScreen(modes, 'key', 'sent')).toMatchObject({
      entry: { groupLabel: 'Send', label: 'Sent' },
      previous: 'review',
      next: 'error',
    });
    expect(focusedScreen(modes, 'key', 'home')).toMatchObject({
      entry: { role: 'context' },
      previous: undefined,
      next: 'review',
    });
    expect(focusedScreen(modes, 'key', 'compare').entry).toBeUndefined();
  });
});

describe('mode params', () => {
  test('a variant without modes reads as before', () => {
    expect(
      readModeParams(new URLSearchParams('sheet=1'), undefined, { screen: 'review', sheet: true })
    ).toEqual({
      screen: 'review',
      sheet: true,
      mode: null,
      show: 'key',
      grid: false,
      flow: null,
      flowStep: 0,
    });
  });

  test('the bare URL opens the Screens grid with the key screens', () => {
    expect(read('')).toMatchObject({ mode: 'screens', grid: true, show: 'key', sheet: false });
  });

  test('legacy links map onto the two modes', () => {
    expect(read('v=f&screen=review')).toMatchObject({
      mode: 'screens',
      grid: false,
      screen: 'review',
    });
    expect(read('v=f&sheet=1')).toMatchObject({ mode: 'screens', grid: true, sheet: false });
    expect(read('v=f&screen=review&sheet=1')).toMatchObject({ mode: 'screens', grid: true });
    expect(read('v=f&screen=proto')).toMatchObject({
      mode: 'prototype',
      flow: 'send',
      flowStep: 0,
    });
    expect(read('v=f&screen=compare')).toMatchObject({
      mode: 'screens',
      grid: false,
      screen: 'compare',
    });
    expect(read('v=f&screen=nonsense')).toMatchObject({ mode: 'screens', grid: true });
  });

  test('mode, show, flow and step are read and clamped', () => {
    expect(read('mode=screens&show=full')).toMatchObject({
      mode: 'screens',
      show: 'full',
      grid: true,
    });
    expect(read('mode=screens&screen=proto')).toMatchObject({ mode: 'screens', grid: true });
    expect(read('mode=prototype')).toMatchObject({
      mode: 'prototype',
      flow: 'send',
      screen: 'proto',
    });
    expect(read('mode=prototype&flow=free&step=4')).toMatchObject({ flow: 'free', flowStep: 0 });
    expect(read('mode=prototype&flow=send&step=9')).toMatchObject({ flow: 'send', flowStep: 2 });
    expect(read('mode=prototype&flow=nope&step=x')).toMatchObject({ flow: 'send', flowStep: 0 });
  });

  test('writing keeps the URL to what the mode needs', () => {
    const grid = { mode: 'screens', show: 'key', grid: true, flow: null, flowStep: 0 } as const;
    expect(write('v=f&screen=review&sheet=1&flow=send', grid)).toBe('v=f&mode=screens');
    expect(write('v=f&screen=review', { ...grid, grid: false, show: 'full' })).toBe(
      'v=f&screen=review&mode=screens&show=full'
    );
    expect(
      write('v=f&screen=review&show=full', {
        ...grid,
        mode: 'prototype',
        flow: 'send',
        flowStep: 2,
      })
    ).toBe('v=f&mode=prototype&flow=send&step=2');
    expect(write('v=f', { ...grid, mode: 'prototype', flow: null })).toBe(
      'v=f&mode=prototype&flow=send'
    );
  });

  test('a variant without modes drops the mode params on write', () => {
    const query = new URLSearchParams('v=a&mode=screens&show=full&flow=send&screen=review');
    writeModeParams(query, undefined, {
      mode: null,
      show: 'key',
      grid: false,
      flow: null,
      flowStep: 0,
    });
    expect(query.toString()).toBe('v=a&screen=review');
  });

  test('links to a screen keep the other params', () => {
    expect(
      modeHref('?v=f&theme=dark&sheet=1', { screen: 'sent', mode: 'screens', sheet: null })
    ).toBe('?v=f&theme=dark&screen=sent&mode=screens');
  });
});
