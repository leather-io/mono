import type { ExplorationConfig } from './exploration-config';
import { type ThemeId, themeIds } from './frame';

export const pinLimit = 6;

export interface ScreenPin<V extends string, S extends string> {
  variant: V;
  screen: S;
  theme: ThemeId;
  today: boolean;
  options: Record<string, string>;
}

export function screenOptions(
  definitions: Record<string, readonly string[]> = {},
  query: URLSearchParams
) {
  const values: Record<string, string> = {};
  for (const [name, choices] of Object.entries(definitions)) {
    const value = choices.find(choice => choice === query.get(name)) ?? choices[0];
    if (value !== undefined) values[name] = value;
  }
  return values;
}

export function encodePin<V extends string, S extends string>({
  variant,
  screen,
  theme,
  today,
  options,
}: ScreenPin<V, S>) {
  return new URLSearchParams({
    variant,
    screen,
    theme,
    design: today ? 'today' : 'proposal',
    options: new URLSearchParams(options).toString(),
  }).toString();
}

interface PinConfig<V extends string, S extends string> {
  variantIds: readonly V[];
  screenIds: readonly S[];
  variants: Record<V, Pick<ExplorationConfig<V, S>['variants'][V], 'options'>>;
}

export function readPins<V extends string, S extends string>(
  config: PinConfig<V, S>,
  query: URLSearchParams
) {
  const pins = new Map<string, ScreenPin<V, S>>();
  for (const raw of query.getAll('pin')) {
    const data = new URLSearchParams(raw);
    const variant = config.variantIds.find(id => id === data.get('variant'));
    const screen = config.screenIds.find(id => id === data.get('screen'));
    const theme = themeIds.find(id => id === data.get('theme'));
    if (!variant || !screen || !theme) continue;
    const today = data.get('design') === 'today';
    const options = today
      ? {}
      : screenOptions(
          config.variants[variant].options?.[screen],
          new URLSearchParams(data.get('options') ?? undefined)
        );
    const pin = { variant, screen, theme, today, options };
    pins.set(encodePin(pin), pin);
    if (pins.size === pinLimit) break;
  }
  return pins;
}
