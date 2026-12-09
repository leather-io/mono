import type { CSSProperties } from 'react';

import { token } from 'leather-styles/tokens';

type ApprovalSpacingToken =
  | 'space.01'
  | 'space.02'
  | 'space.03'
  | 'space.04'
  | 'space.05'
  | 'space.06';

export const approvalSpacingRoles = ['compact', 'standalone', 'section', 'inset'] as const;
type ApprovalSpacingRole = (typeof approvalSpacingRoles)[number];
export type ApprovalSpacing = Record<ApprovalSpacingRole, ApprovalSpacingToken>;

interface ApprovalSpacingField {
  label: string;
  parameter: string;
  variable: `--approval-${string}`;
  defaultToken: ApprovalSpacingToken;
  options: ApprovalSpacingToken[];
}

export const approvalSpacingFields: Record<ApprovalSpacingRole, ApprovalSpacingField> = {
  compact: {
    label: 'Grouped label gap',
    parameter: 'compact-gap',
    variable: '--approval-compact-gap',
    defaultToken: 'space.02',
    options: ['space.01', 'space.02', 'space.03'],
  },
  standalone: {
    label: 'Standalone label gap',
    parameter: 'standalone-gap',
    variable: '--approval-standalone-gap',
    defaultToken: 'space.03',
    options: ['space.02', 'space.03', 'space.04'],
  },
  section: {
    label: 'Gap between cards',
    parameter: 'section-gap',
    variable: '--approval-section-gap',
    defaultToken: 'space.03',
    options: ['space.02', 'space.03', 'space.04', 'space.05'],
  },
  inset: {
    label: 'Screen gutter',
    parameter: 'screen-inset',
    variable: '--approval-screen-inset',
    defaultToken: 'space.05',
    options: ['space.04', 'space.05', 'space.06'],
  },
};

export function readApprovalSpacingToken(role: ApprovalSpacingRole, value: string | null) {
  const { options, defaultToken } = approvalSpacingFields[role];
  return options.find(option => option === value) ?? defaultToken;
}

export function readApprovalSpacing(params: URLSearchParams): ApprovalSpacing {
  return {
    compact: readApprovalSpacingToken(
      'compact',
      params.get(approvalSpacingFields.compact.parameter)
    ),
    standalone: readApprovalSpacingToken(
      'standalone',
      params.get(approvalSpacingFields.standalone.parameter)
    ),
    section: readApprovalSpacingToken(
      'section',
      params.get(approvalSpacingFields.section.parameter)
    ),
    inset: readApprovalSpacingToken('inset', params.get(approvalSpacingFields.inset.parameter)),
  };
}

export const defaultApprovalSpacing = readApprovalSpacing(new URLSearchParams());

export function writeApprovalSpacingParams(params: URLSearchParams, spacing: ApprovalSpacing) {
  for (const role of approvalSpacingRoles) {
    const { parameter, defaultToken } = approvalSpacingFields[role];
    const value = spacing[role];
    if (value === defaultToken) params.delete(parameter);
    else params.set(parameter, value);
  }
}

export function approvalSpacingLabel(value: ApprovalSpacingToken) {
  return `${token(`spacing.${value}`).replace(/px$/, ' px')} · ${value}`;
}

export function approvalSpacingValue(role: ApprovalSpacingRole) {
  const { variable, defaultToken } = approvalSpacingFields[role];
  return `var(${variable}, ${token.var(`spacing.${defaultToken}`)})`;
}

interface ApprovalSpacingStyle extends CSSProperties {
  [variable: `--approval-${string}`]: string;
}

export function approvalSpacingStyle(spacing: ApprovalSpacing): ApprovalSpacingStyle {
  const style: ApprovalSpacingStyle = {};
  for (const role of approvalSpacingRoles) {
    style[approvalSpacingFields[role].variable] = token.var(`spacing.${spacing[role]}`);
  }
  return style;
}

export const approvalContentInsetStyle = { paddingInline: approvalSpacingValue('inset') };
export const approvalSectionGapStyle = { rowGap: approvalSpacingValue('section') };
export const approvalCompactRowsStyle: ApprovalSpacingStyle = {
  '--approval-label-value-gap': approvalSpacingValue('compact'),
};

export const approvalFieldPaddingStyle = {
  paddingBlockStart: `var(--approval-field-padding-start, ${token.var('spacing.space.02')})`,
  paddingBlockEnd: `var(--approval-field-padding-end, ${token.var('spacing.space.02')})`,
};
