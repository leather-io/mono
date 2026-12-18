import { Stack, styled } from 'leather-styles/jsx';

import { ExternalLinkIcon, InlineIcon } from '@leather.io/ui';

import { quantumVaultContent } from '../quantum-vault-content';
import { type VaultStep } from './quantum-vault-step-rail';

interface QuantumVaultAboutProps {
  step: VaultStep;
}

export function QuantumVaultAbout({ step }: QuantumVaultAboutProps) {
  return (
    <Stack as="section" gap="space.03" aria-labelledby="quantum-vault-about-title">
      <styled.h2 id="quantum-vault-about-title" textStyle="heading.05">
        About this step
      </styled.h2>
      <styled.p
        maxWidth="60ch"
        textStyle="body.02"
        color="ink.text-secondary"
        data-testid="quantum-vault-about"
      >
        {quantumVaultContent.about[step - 1]}
      </styled.p>
      <Stack as="ul" gap="space.02">
        {quantumVaultContent.aboutLinks.map(({ label, href }) => (
          <styled.li key={href}>
            <styled.a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              textStyle="label.02"
              color="ink.text-primary"
              textDecoration="underline"
            >
              {label}
              <InlineIcon icon={ExternalLinkIcon} placement="end" tone="subdued" />
            </styled.a>
          </styled.li>
        ))}
      </Stack>
    </Stack>
  );
}
