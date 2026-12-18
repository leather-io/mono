import { describe, expect, test } from 'vitest';

import { splitProposalId } from './split-proposal-id';

describe(splitProposalId.name, () => {
  test('splits an ID without separators evenly', () => {
    expect(splitProposalId('abcdefghij')).toEqual(['abcde', 'fghij']);
  });

  test('gives the first line the extra character of an odd-length ID', () => {
    expect(splitProposalId('abcdefghi')).toEqual(['abcde', 'fghi']);
  });

  test('breaks after a separator at the split point', () => {
    expect(splitProposalId('3f2b8c1e-9a47-4d2e-b6f0-1c5e7a9d4b23')).toEqual([
      '3f2b8c1e-9a47-4d2e-',
      'b6f0-1c5e7a9d4b23',
    ]);
  });

  test('keeps the even split when the separator falls elsewhere', () => {
    expect(splitProposalId('multisig-tx-e2e-123')).toEqual(['multisig-t', 'x-e2e-123']);
  });
});
