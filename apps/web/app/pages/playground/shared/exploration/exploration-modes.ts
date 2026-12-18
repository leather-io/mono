export const modeIds = ['screens', 'prototype'] as const;
export type ModeId = (typeof modeIds)[number];
export const modeLabels: Record<ModeId, string> = { screens: 'Screens', prototype: 'Prototype' };

export type ShowId = 'key' | 'full';

type ScreenRole = 'changed' | 'context';

interface ScreenEntry<S extends string> {
  screen: S;
  label?: string;
  role?: ScreenRole;
}

interface ScreenGroup<S extends string> {
  id: string;
  label: string;
  description: string;
  screens: ScreenEntry<S>[];
}

export interface PrototypeFlowStep {
  label: string;
  action?: string;
  target?: string;
  waitMs?: number;
  auto?: boolean;
}

export interface PrototypeFlow {
  id: string;
  label: string;
  description: string;
  start?: string;
  steps: PrototypeFlowStep[];
}

export interface VariantModes<S extends string> {
  summary?: string;
  groups: ScreenGroup<S>[];
  prototype?: { screen: S; flows: PrototypeFlow[] };
}

export interface PrototypeHandle {
  perform(action: string, options?: { instant?: boolean }): void;
}

export type PrototypeActionSource = 'user' | 'auto';

export interface PrototypeLink {
  initialActions: readonly string[];
  connect(handle: PrototypeHandle): () => void;
  onAction(action: string, source: PrototypeActionSource): void;
}

interface ShownEntry<S extends string> {
  screen: S;
  label: string | undefined;
  role: ScreenRole;
  groupId: string;
  groupLabel: string;
}

interface ShownGroup<S extends string> {
  id: string;
  label: string;
  description: string;
  entries: ShownEntry<S>[];
}

export function shownGroups<S extends string>(
  modes: VariantModes<S>,
  show: ShowId
): ShownGroup<S>[] {
  return modes.groups
    .map(group => ({
      id: group.id,
      label: group.label,
      description: group.description,
      entries: group.screens
        .map(entry => ({
          screen: entry.screen,
          label: entry.label,
          role: entry.role ?? 'changed',
          groupId: group.id,
          groupLabel: group.label,
        }))
        .filter(entry => show === 'full' || entry.role === 'changed'),
    }))
    .filter(group => group.entries.length > 0);
}

function shownScreens<S extends string>(modes: VariantModes<S>, show: ShowId) {
  return shownGroups(modes, show).flatMap(group => group.entries);
}

export function screenCounts<S extends string>(modes: VariantModes<S>): Record<ShowId, number> {
  return { key: shownScreens(modes, 'key').length, full: shownScreens(modes, 'full').length };
}

export function showLabels<S extends string>(modes: VariantModes<S>): Record<ShowId, string> {
  const counts = screenCounts(modes);
  return { key: `Key screens (${counts.key})`, full: `Full flow (${counts.full})` };
}

interface FocusedScreen<S extends string> {
  entry: ShownEntry<S> | undefined;
  previous: S | undefined;
  next: S | undefined;
}

export function focusedScreen<S extends string>(
  modes: VariantModes<S>,
  show: ShowId,
  screen: S
): FocusedScreen<S> {
  const shown = shownScreens(modes, show);
  const list = shown.some(entry => entry.screen === screen) ? shown : shownScreens(modes, 'full');
  const index = list.findIndex(entry => entry.screen === screen);
  if (index < 0) return { entry: undefined, previous: undefined, next: undefined };
  return {
    entry: list[index],
    previous: list[index - 1]?.screen,
    next: list[index + 1]?.screen,
  };
}

export function findFlow<S extends string>(modes: VariantModes<S>, id: string | null) {
  const flows = modes.prototype?.flows ?? [];
  return flows.find(flow => flow.id === id) ?? flows[0];
}

export interface ModeParams<S extends string> {
  mode: ModeId | null;
  show: ShowId;
  grid: boolean;
  flow: string | null;
  flowStep: number;
  screen: S;
  sheet: boolean;
}

export function readModeParams<S extends string>(
  query: URLSearchParams,
  modes: VariantModes<S> | undefined,
  base: { screen: S; sheet: boolean }
): ModeParams<S> {
  if (!modes) return { ...base, mode: null, show: 'key', grid: false, flow: null, flowStep: 0 };
  const prototype = modes.prototype;
  const asked = query.get('mode');
  const wantsSheet = query.get('sheet') === '1';
  const onPrototypeScreen = prototype !== undefined && base.screen === prototype.screen;
  const opensPrototype =
    prototype !== undefined &&
    (asked === 'prototype' || (asked === null && query.get('screen') === prototype.screen));
  const show: ShowId = query.get('show') === 'full' ? 'full' : 'key';
  if (opensPrototype && !wantsSheet) {
    const flow = findFlow(modes, query.get('flow'));
    const last = Math.max(0, (flow?.steps.length ?? 1) - 1);
    const rawStep = query.get('step');
    const step = rawStep === null ? Number.NaN : Number.parseInt(rawStep, 10);
    return {
      mode: 'prototype',
      show,
      grid: false,
      flow: flow?.id ?? null,
      flowStep: Number.isFinite(step) ? Math.min(Math.max(step, 0), last) : 0,
      screen: prototype.screen,
      sheet: false,
    };
  }
  return {
    mode: 'screens',
    show,
    grid: wantsSheet || !query.has('screen') || onPrototypeScreen,
    flow: null,
    flowStep: 0,
    screen: base.screen,
    sheet: false,
  };
}

export function writeModeParams<S extends string>(
  query: URLSearchParams,
  modes: VariantModes<S> | undefined,
  merged: Pick<ModeParams<S>, 'mode' | 'show' | 'grid' | 'flow' | 'flowStep'>
) {
  for (const name of ['mode', 'show', 'flow']) query.delete(name);
  if (!modes) return;
  const mode: ModeId = merged.mode === 'prototype' && modes.prototype ? 'prototype' : 'screens';
  query.set('mode', mode);
  query.delete('sheet');
  if (mode === 'prototype') {
    query.delete('screen');
    query.delete('step');
    const flow = findFlow(modes, merged.flow);
    if (flow) query.set('flow', flow.id);
    if (merged.flowStep > 0) query.set('step', String(merged.flowStep));
    return;
  }
  if (merged.show === 'full') query.set('show', 'full');
  if (merged.grid) query.delete('screen');
}

export function modeHref(search: string, changes: Record<string, string | null>) {
  const query = new URLSearchParams(search);
  for (const [name, value] of Object.entries(changes)) {
    if (value === null) query.delete(name);
    else query.set(name, value);
  }
  return `?${query.toString()}`;
}
