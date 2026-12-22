import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { ApprovalDetailGroup, ApprovalDetailGroups } from './approval-detail-group.web';
import { expectNothingShortened, longUnbroken } from './approval.test-utils.web';

const wraps = 'ov-wrap_anywhere';
describe(ApprovalDetailGroups.name, () => {
  test('gives each group a level 3 heading and keeps groups and rows in order', () => {
    const { container } = render(
      <ApprovalDetailGroups>
        <ApprovalDetailGroup label="Call">
          <p>Contract</p>
          <p>Function</p>
        </ApprovalDetailGroup>
        <ApprovalDetailGroup label={longUnbroken}>
          <p>Nonce</p>
        </ApprovalDetailGroup>
      </ApprovalDetailGroups>
    );
    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings.map(heading => heading.textContent)).toEqual(['Call', longUnbroken]);
    expect(headings[1]?.className).toContain(wraps);
    const rows = Array.from(headings[0]?.nextElementSibling?.children ?? []);
    expect(rows.map(row => row.textContent)).toEqual(['Contract', 'Function']);
    expect(container.textContent).toBe(`CallContractFunction${longUnbroken}Nonce`);
    expectNothingShortened(container);
  });
});
