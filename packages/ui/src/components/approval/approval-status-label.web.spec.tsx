import type { ComponentProps } from 'react';

import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { ApprovalStatusLabel } from './approval-status-label.web';

type StatusTone = NonNullable<ComponentProps<typeof ApprovalStatusLabel>['tone']>;

const toneColors: [StatusTone, string][] = [
  ['neutral', 'ink.text-subdued'],
  ['info', 'blue.text-primary'],
  ['success', 'green.text-primary'],
  ['warning', 'yellow.text-primary'],
  ['error', 'red.text-primary'],
];

describe('ApprovalStatusLabel', () => {
  test.each(toneColors)('shows its text in the %s tone', (tone, color) => {
    render(<ApprovalStatusLabel tone={tone}>Pending</ApprovalStatusLabel>);

    expect(screen.getByText('Pending').className).toContain(color);
  });

  test('is neutral by default', () => {
    render(<ApprovalStatusLabel>Pending</ApprovalStatusLabel>);

    expect(screen.getByText('Pending').className).toContain('ink.text-subdued');
  });
});
