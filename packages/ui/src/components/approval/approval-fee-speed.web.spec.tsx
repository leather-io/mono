import type { ComponentProps } from 'react';

import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { ApprovalFeeIcon } from './approval-fee-speed.web';

const speeds: [ComponentProps<typeof ApprovalFeeIcon>['speed'], string][] = [
  ['slow', 'animal-snail'],
  ['standard', 'animal-rabbit'],
  ['fast', 'animal-eagle'],
  ['custom', 'animal-chameleon'],
];

describe(ApprovalFeeIcon.name, () => {
  test.each(speeds)('draws the %s speed as %s', (speed, asset) => {
    const { container } = render(<ApprovalFeeIcon speed={speed} />);

    expect(container.innerHTML).toContain(asset);
    expect(container.innerHTML).toContain('aria-hidden');
  });

  test('draws the custom speed when none is given', () => {
    const { container } = render(<ApprovalFeeIcon />);

    expect(container.innerHTML).toContain('animal-chameleon');
  });

  test('draws a given icon in place of the speed', () => {
    const { container } = render(<ApprovalFeeIcon speed="fast" icon={<span>mark</span>} />);

    expect(screen.getByText('mark')).toBeTruthy();
    expect(container.innerHTML).not.toContain('animal-');
  });
});
