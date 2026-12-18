import { describe, expect, test } from 'vitest';

import { getLeatherMultisigUrl } from './leather-multisig-url';

describe(getLeatherMultisigUrl.name, () => {
  test('points at Leather Multisig in the web app', () => {
    expect(getLeatherMultisigUrl()).toEqual('https://leather.io/multisig');
  });
});
