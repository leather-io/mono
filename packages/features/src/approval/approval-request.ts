export function toRequestObject(input: unknown): object | null {
  return typeof input === 'object' && input !== null && !Array.isArray(input) ? input : null;
}

export function readRequestField(input: object, key: string): unknown {
  return Object.hasOwn(input, key) ? Reflect.get(input, key) : undefined;
}

export function readOptionalString(value: unknown): string | null | undefined {
  if (value === undefined) return null;
  return typeof value === 'string' ? value : undefined;
}

export function readOptionalIndex(value: unknown): number | null | undefined {
  if (value === undefined) return null;
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}
