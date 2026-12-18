import { styled } from 'leather-styles/jsx';

import { Callout, type CalloutProps } from '@leather.io/ui';

export function QuantumVaultCallout({ children, ...props }: CalloutProps) {
  return (
    <Callout {...props}>
      <styled.span display="block" maxWidth="60ch">
        {children}
      </styled.span>
    </Callout>
  );
}
