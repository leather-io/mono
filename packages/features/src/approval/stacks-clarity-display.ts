import { ClarityType, type ClarityValue } from '@stacks/transactions';
import { entries } from 'remeda';

import { assertUnreachable } from '@leather.io/utils';

import type { StacksApprovalClarityValue } from './stacks-transaction-approval.types';

const maxDepth = 8;
const maxDisplayLength = 512;
const truncationMarker = '...';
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

function findFirstProblem(values: ClarityValue[]) {
  return values.reduce<ClarityValueProblem | null>(
    (problem, value) => problem ?? findClarityValueProblem(value),
    null
  );
}

export function findClarityValueProblem(value: ClarityValue): ClarityValueProblem | null {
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
      return findClarityValueProblem(value.value);
    case ClarityType.List:
      return findFirstProblem(value.value);
    case ClarityType.Tuple: {
      const fields = entries(value.value);
      if (fields.some(([key]) => !isClarityName(key))) return 'invalid-name';
      return findFirstProblem(fields.map(([, fieldValue]) => fieldValue));
    }
    default:
      return null;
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

interface FormattedValue {
  text: string;
  truncated: boolean;
}

function plain(text: string): FormattedValue {
  return { text, truncated: false };
}

function wrap(name: string, values: ClarityValue[], depth: number): FormattedValue {
  const children = values.map(value => formatValue(value, depth + 1));
  const inner = children.map(child => child.text);
  return {
    text: `(${[name, ...inner].join(' ')})`,
    truncated: children.some(child => child.truncated),
  };
}

function formatTuple(value: Record<string, ClarityValue>, depth: number): FormattedValue {
  const fields = entries(value).map(([key, fieldValue]) => {
    const formatted = formatValue(fieldValue, depth + 1);
    return {
      text: `(${escapeToPrintableAscii(key)} ${formatted.text})`,
      truncated: formatted.truncated,
    };
  });
  return {
    text: `(${['tuple', ...fields.map(field => field.text)].join(' ')})`,
    truncated: fields.some(field => field.truncated),
  };
}

function formatValue(value: ClarityValue, depth: number): FormattedValue {
  if (depth > maxDepth) return { text: truncationMarker, truncated: true };
  switch (value.type) {
    case ClarityType.Int:
      return plain(String(value.value));
    case ClarityType.UInt:
      return plain(`u${String(value.value)}`);
    case ClarityType.Buffer:
      return plain(`0x${escapeToPrintableAscii(value.value)}`);
    case ClarityType.BoolTrue:
      return plain('true');
    case ClarityType.BoolFalse:
      return plain('false');
    case ClarityType.PrincipalStandard:
    case ClarityType.PrincipalContract:
      return plain(`'${escapeToPrintableAscii(value.value)}`);
    case ClarityType.ResponseOk:
      return wrap('ok', [value.value], depth);
    case ClarityType.ResponseErr:
      return wrap('err', [value.value], depth);
    case ClarityType.OptionalNone:
      return plain('none');
    case ClarityType.OptionalSome:
      return wrap('some', [value.value], depth);
    case ClarityType.List:
      return wrap('list', value.value, depth);
    case ClarityType.Tuple:
      return formatTuple(value.value, depth);
    case ClarityType.StringASCII:
      return plain(`"${escapeToPrintableAscii(value.value)}"`);
    case ClarityType.StringUTF8:
      return plain(`u"${escapeToPrintableAscii(value.value)}"`);
    default:
      return assertUnreachable(value);
  }
}

export function toStacksApprovalClarityValue(value: ClarityValue): StacksApprovalClarityValue {
  const formatted = formatValue(value, 0);
  if (formatted.text.length <= maxDisplayLength)
    return { type: value.type, display: formatted.text, truncated: formatted.truncated };
  return {
    type: value.type,
    display: `${formatted.text.slice(0, maxDisplayLength)}${truncationMarker}`,
    truncated: true,
  };
}
