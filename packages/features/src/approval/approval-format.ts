import { parseWebOrigin } from '@leather.io/utils';

export type ApprovalOriginDisplay =
  | { ok: true; origin: string }
  | { ok: false; reason: 'unparseable-origin' | 'unsupported-scheme' | 'not-an-origin' };

export function displayOrigin(origin: string): ApprovalOriginDisplay {
  const parsed = parseWebOrigin(origin);
  if (!parsed.ok) return parsed;
  const { url, isSecure } = parsed;
  return { ok: true, origin: isSecure ? url.host : `${url.protocol}//${url.host}` };
}
