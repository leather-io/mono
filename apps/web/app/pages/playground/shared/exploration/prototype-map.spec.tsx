import { cleanup, render, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';

import { PrototypeMap } from './prototype-map';

afterEach(cleanup);

test('links scripted steps to the player and retains the current view preferences', () => {
  const flow = {
    id: 'send',
    label: 'Send',
    description: 'Direct',
    steps: [{ label: 'Home' }, { label: 'Review', action: 'next' }],
  };
  const { container } = render(
    <PrototypeMap
      flows={[flow, { ...flow, id: 'free', label: 'Free', steps: [] }]}
      current="send"
      step={1}
      search="theme=dark&map=1"
    />
  );
  expect(within(container).queryByText('Free')).toBeNull();
  const link = within(container).getByRole('link', { name: /Review/ });
  expect(link.getAttribute('aria-current')).toBe('step');
  expect(link.getAttribute('href')).toBe('?theme=dark&mode=prototype&flow=send&step=1');
});
