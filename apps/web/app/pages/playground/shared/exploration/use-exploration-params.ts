import { useSearchParams } from 'react-router';

import {
  type ModeParams,
  type VariantModes,
  readModeParams,
  writeModeParams,
} from './exploration-modes';
import { type FrameSizeId, type ThemeId, frameSizeIds, themeIds } from './frame';

const todayActualId = 'actual';

export interface ExplorationParams<V extends string, S extends string> extends ModeParams<S> {
  overview: boolean;
  variant: V;
  actual: boolean;
  step: string | null;
  theme: ThemeId;
  frame: FrameSizeId;
  compare: boolean;
}

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.find(item => item === value) ?? fallback;
}

interface UseExplorationParamsArgs<V extends string, S extends string> {
  variantIds: readonly V[];
  screenIds: readonly S[];
  defaultVariant: V;
  defaultScreen: S;
  variants?: Record<V, { defaultScreen?: S; modes?: VariantModes<S> }>;
  featuredVariant?: V;
}

export function useExplorationParams<V extends string, S extends string>({
  variantIds,
  screenIds,
  defaultVariant,
  defaultScreen,
  variants,
  featuredVariant,
}: UseExplorationParamsArgs<V, S>) {
  const [searchParams, setSearchParams] = useSearchParams();

  function read(query: URLSearchParams): ExplorationParams<V, S> {
    const v = query.get('v');
    const remembered = v === null || v === todayActualId;
    const opensFeatured = featuredVariant !== undefined && v === null && !query.has('from');
    const variant = pick(
      remembered ? query.get('from') : v,
      variantIds,
      opensFeatured ? featuredVariant : defaultVariant
    );
    const overview = v === null && !opensFeatured;
    const actual = v === todayActualId;
    return {
      overview,
      variant,
      ...readModeParams(query, overview || actual ? undefined : variants?.[variant].modes, {
        screen: pick(
          query.get('screen'),
          screenIds,
          variants?.[variant].defaultScreen ?? defaultScreen
        ),
        sheet: query.get('sheet') === '1',
      }),
      actual,
      step: query.get('step'),
      theme: pick(query.get('theme'), themeIds, 'light'),
      frame: pick(query.get('frame'), frameSizeIds, 'popup'),
      compare: query.get('compare') === '1',
    };
  }

  const params = read(searchParams);

  function update(next: Partial<ExplorationParams<V, S>>) {
    setSearchParams(
      previous => {
        const merged = { ...read(previous), ...next };
        const query = new URLSearchParams(previous);
        query.delete('notes');
        query.delete('step');
        if (merged.overview) {
          query.delete('v');
          query.set('from', merged.variant);
        } else if (merged.actual) {
          query.set('v', todayActualId);
          query.set('from', merged.variant);
          if (merged.step) query.set('step', merged.step);
        } else {
          query.set('v', merged.variant);
          query.delete('from');
        }
        query.set('screen', merged.screen);
        query.set('theme', merged.theme);
        query.set('frame', merged.frame);
        if (merged.sheet && !merged.overview) query.set('sheet', '1');
        else query.delete('sheet');
        if (merged.compare) query.set('compare', '1');
        else query.delete('compare');
        writeModeParams(
          query,
          merged.overview || merged.actual ? undefined : variants?.[merged.variant].modes,
          merged
        );
        return query;
      },
      { replace: true, preventScrollReset: true }
    );
  }

  return { params, update };
}
