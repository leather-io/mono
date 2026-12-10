import { ClarityType, type ClarityValue } from '@stacks/transactions';
import { entries, values } from 'remeda';

import { assertUnreachable } from '@leather.io/utils';

import type { StacksApprovalClarityValue } from './stacks-transaction-approval.types';

const maxDepth = 32;
const firstPrintableCodePoint = 0x20;
const lastPrintableCodePoint = 0x7e;
const clarityContractName = /^[a-zA-Z][a-zA-Z0-9_-]*$/;
const clarityName = /^([a-zA-Z][a-zA-Z0-9_!?+<>=/*-]*|[-+=/*]|[<>]=?)$/;
const clarityAsciiString = /^[\t\n\f\r\x20-\x7e]*$/;
const maxContractNameLength = 40;
const maxNameLength = 128;
const contractNameSeparator = '.';

type ClarityValueProblem = 'invalid-name' | 'invalid-clarity-value';

export function isClarityContractName(name: string) {
  return name.length <= maxContractNameLength && clarityContractName.test(name);
}

export function isClarityName(name: string) {
  return name.length <= maxNameLength && clarityName.test(name);
}

function findFirstProblem(values: ClarityValue[], depth: number) {
  return values.reduce<ClarityValueProblem | null>(
    (problem, value) => problem ?? findClarityValueProblem(value, depth),
    null
  );
}

export function findClarityValueProblem(
  value: ClarityValue,
  depth = 0
): ClarityValueProblem | null {
  if (depth > maxDepth) return 'invalid-clarity-value';
  switch (value.type) {
    case ClarityType.PrincipalContract: {
      const contractName = value.value.slice(value.value.indexOf(contractNameSeparator) + 1);
      return isClarityContractName(contractName) ? null : 'invalid-name';
    }
    case ClarityType.StringASCII:
      return clarityAsciiString.test(value.value) ? null : 'invalid-clarity-value';
    case ClarityType.ResponseOk:
    case ClarityType.ResponseErr:
    case ClarityType.OptionalSome:
      return findClarityValueProblem(value.value, depth + 1);
    case ClarityType.List:
      return findFirstProblem(value.value, depth + 1);
    case ClarityType.Tuple: {
      const fields = entries(value.value);
      if (fields.some(([key]) => !isClarityName(key))) return 'invalid-name';
      return findFirstProblem(
        fields.map(([, fieldValue]) => fieldValue),
        depth + 1
      );
    }
    default:
      return null;
  }
}

export function getClarityPrincipals(value: ClarityValue): string[] {
  switch (value.type) {
    case ClarityType.PrincipalStandard:
    case ClarityType.PrincipalContract:
      return [value.value];
    case ClarityType.ResponseOk:
    case ClarityType.ResponseErr:
    case ClarityType.OptionalSome:
      return getClarityPrincipals(value.value);
    case ClarityType.List:
      return value.value.flatMap(getClarityPrincipals);
    case ClarityType.Tuple:
      return values(value.value).flatMap(getClarityPrincipals);
    default:
      return [];
  }
}

export function escapeToPrintableAscii(text: string) {
  return Array.from(text, character => {
    const codePoint = character.codePointAt(0) ?? 0;
    if (character === '"' || character === '\\') return `\\${character}`;
    if (codePoint >= firstPrintableCodePoint && codePoint <= lastPrintableCodePoint)
      return character;
    return `\\u{${codePoint.toString(16)}}`;
  }).join('');
}

function wrap(name: string, values: ClarityValue[]) {
  return `(${[name, ...values.map(formatValue)].join(' ')})`;
}

function formatTuple(value: Record<string, ClarityValue>) {
  const fields = entries(value).map(
    ([key, fieldValue]) => `(${escapeToPrintableAscii(key)} ${formatValue(fieldValue)})`
  );
  return `(${['tuple', ...fields].join(' ')})`;
}

function formatValue(value: ClarityValue): string {
  switch (value.type) {
    case ClarityType.Int:
      return String(value.value);
    case ClarityType.UInt:
      return `u${String(value.value)}`;
    case ClarityType.Buffer:
      return `0x${escapeToPrintableAscii(value.value)}`;
    case ClarityType.BoolTrue:
      return 'true';
    case ClarityType.BoolFalse:
      return 'false';
    case ClarityType.PrincipalStandard:
    case ClarityType.PrincipalContract:
      return `'${escapeToPrintableAscii(value.value)}`;
    case ClarityType.ResponseOk:
      return wrap('ok', [value.value]);
    case ClarityType.ResponseErr:
      return wrap('err', [value.value]);
    case ClarityType.OptionalNone:
      return 'none';
    case ClarityType.OptionalSome:
      return wrap('some', [value.value]);
    case ClarityType.List:
      return wrap('list', value.value);
    case ClarityType.Tuple:
      return formatTuple(value.value);
    case ClarityType.StringASCII:
      return `"${escapeToPrintableAscii(value.value)}"`;
    case ClarityType.StringUTF8:
      return `u"${escapeToPrintableAscii(value.value)}"`;
    default:
      return assertUnreachable(value);
  }
}

export function toStacksApprovalClarityValue(value: ClarityValue): StacksApprovalClarityValue {
  return { type: value.type, display: formatValue(value) };
}
