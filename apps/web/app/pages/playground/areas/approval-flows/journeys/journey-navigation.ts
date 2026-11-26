import { readApprovalSpacing, writeApprovalSpacingParams } from '../pattern/approval-spacing';

const catalogViews = ['screens', 'viewer', 'frames', 'about', 'primitives'];

export function catalogReturnUrl(search: string) {
  const params = new URLSearchParams(search);
  const saved = params.get('catalog');
  if (saved?.startsWith('?')) {
    const [query, fragment] = saved.split('#', 2);
    const target = new URLSearchParams(query);
    const view = target.get('view') ?? 'screens';
    if (!catalogViews.includes(view) || target.get('screen')?.startsWith('activity-row-'))
      return '?view=screens';
    if (target.has('activity')) {
      target.delete('activity');
      return `?${target.toString()}${fragment ? `#${fragment}` : ''}`;
    }
    return saved;
  }
  return '?view=screens';
}

export function prototypeUrl(search: string, journeyId?: string, runId?: string, catalogHash = '') {
  const current = new URLSearchParams(search);
  const params = new URLSearchParams({ view: 'journeys' });
  const view = current.get('view') ?? 'screens';
  params.set(
    'catalog',
    catalogViews.includes(view)
      ? `${search || '?view=screens'}${catalogHash}`
      : catalogReturnUrl(search)
  );
  for (const key of ['wallet', 'mode', 'controls', 'platform']) {
    const value = current.get(key);
    if (value) params.set(key, value);
  }
  writeApprovalSpacingParams(params, readApprovalSpacing(current));
  if (journeyId) params.set('journey', journeyId);
  if (runId) params.set('run', runId);
  return `?${params.toString()}`;
}

export function testerUrl(search: string, journeyId: string) {
  const params = new URLSearchParams(prototypeUrl(search, journeyId));
  params.set('mode', 'participant');
  params.delete('controls');
  return `?${params.toString()}`;
}
