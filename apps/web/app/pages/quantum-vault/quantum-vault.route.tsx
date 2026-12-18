import { type MetaDescriptor } from 'react-router';

import { canonicalLinkTag } from '~/constants/meta-tags';
import { QuantumVault } from '~/features/quantum-vault/quantum-vault';

export function meta() {
  return [
    { title: 'Post-quantum vault – Leather' },
    {
      name: 'description',
      content:
        'Open a post-quantum vault on Stacks Primary Testnet, deposit STX and withdraw it with a hash-based vault signature from Leather.',
    },
    canonicalLinkTag('/quantumvault'),
  ] satisfies MetaDescriptor[];
}

export default function QuantumVaultRoute() {
  return <QuantumVault />;
}
