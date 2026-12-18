import { describe, expect, test } from 'vitest';

import { deriveApprovalGate } from './approval-confirm.shared';
import { gateCases, requestKey } from './approval-confirm.test-utils.shared';

describe(deriveApprovalGate.name, () => {
  test.each(gateCases)('%s', (_, input, expected) => {
    expect(deriveApprovalGate({ requestKey, ...input })).toMatchObject(expected);
  });
});
