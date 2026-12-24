import { describe, expect, test } from 'vitest';

import { type ScreenPin, encodePin, readPins } from './screen-pins';

const config = {
  variantIds: ['proposal'],
  screenIds: ['home'],
  variants: { proposal: { options: { home: { address: ['Chips', 'Name & icon'] } } } },
};

const pin: ScreenPin<string, string> = {
  variant: 'proposal',
  screen: 'home',
  theme: 'dark',
  today: false,
  options: { address: 'Name & icon' },
};

describe('screen comparison links', () => {
  test('retains the selected option and theme independently from Today', () => {
    const today: ScreenPin<string, string> = { ...pin, theme: 'light', today: true, options: {} };
    const query = new URLSearchParams();
    for (const entry of [pin, today, pin]) query.append('pin', encodePin(entry));
    expect([...readPins(config, new URLSearchParams(query.toString())).values()]).toEqual([
      pin,
      today,
    ]);
  });
  test('discards stale screens and falls back to the configured default for stale choices', () => {
    const query = new URLSearchParams();
    query.append('pin', encodePin({ ...pin, screen: 'removed' }));
    query.append('pin', encodePin({ ...pin, options: { address: 'removed', extra: 'bad' } }));
    expect([...readPins(config, query).values()]).toEqual([
      { ...pin, options: { address: 'Chips' } },
    ]);
  });
});
