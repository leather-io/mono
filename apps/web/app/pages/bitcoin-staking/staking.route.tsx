import { type MetaDescriptor } from 'react-router';

import { canonicalLinkTag } from '~/constants/meta-tags';
import { StackingClientProvider } from '~/features/stacking/providers/stacking-client-provider';
import { Staking } from '~/pages/bitcoin-staking/staking';

export function meta() {
  return [
    { title: 'Bitcoin Staking – Leather' },
    { name: 'description', content: 'Bitcoin for the rest of us' },
    canonicalLinkTag('/staking'),
  ] satisfies MetaDescriptor[];
}

export default function StakingRoute() {
  return (
    <StackingClientProvider>
      <Staking />
    </StackingClientProvider>
  );
}
