import { Link, useSearchParams } from 'react-router';

import { Flex } from 'leather-styles/jsx';
import { WhenClient } from '~/components/when-client';
import { type VaultBalanceAppearance } from '~/features/quantum-vault/components/quantum-vault-balances';
import { QuantumVaultFlowContent } from '~/features/quantum-vault/components/quantum-vault-flow';
import { type VaultStepAppearance } from '~/features/quantum-vault/components/quantum-vault-step-rail';
import { QuantumVaultPage } from '~/features/quantum-vault/quantum-vault';
import { SignInSlotProvider } from '~/layouts/page/sign-in-slot';
import { useQuantumVaultFlowFixture } from '~/pages/playground/areas/quantum-vault-states/quantum-vault-fixture';
import {
  type FrameDefinition,
  getQuantumVaultPreviewFrame,
  quantumVaultEntryStates,
  quantumVaultSections,
} from '~/pages/playground/areas/quantum-vault-states/quantum-vault-states.data';
import { playgroundPaths } from '~/pages/playground/playground.constants';

import { Button, CheckmarkIcon, ChevronDownIcon, DropdownMenu } from '@leather.io/ui';

const previewSections = [
  { title: 'Page', frames: quantumVaultEntryStates },
  ...quantumVaultSections,
];

const widthChoices = [
  { id: 'full', label: 'Full app width', maxWidth: undefined },
  { id: '720', label: '720 px', maxWidth: 720 },
  { id: '900', label: '900 px', maxWidth: 900 },
] as const;

interface PreviewStateMenuProps {
  currentState?: string;
  currentWidth: (typeof widthChoices)[number]['id'];
  onSelect(parameter: 'preview' | 'width', value: string): void;
}

function PreviewStateMenu({ currentState, currentWidth, onSelect }: PreviewStateMenuProps) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button
          variant="outline"
          size="md"
          width="138px"
          alignSelf="center"
          iconEnd={ChevronDownIcon}
        >
          Preview states
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={16}
          width="320px"
          maxWidth="calc(100vw - 32px)"
          maxHeight="min(60vh, var(--radix-dropdown-menu-content-available-height))"
          overflowY="auto"
          p="space.02"
        >
          <DropdownMenu.Item asChild>
            <Link to={playgroundPaths.area('quantum-vault-states')}>Open state gallery</Link>
          </DropdownMenu.Item>
          <DropdownMenu.Label>Content width</DropdownMenu.Label>
          {widthChoices.map(({ id, label }) => (
            <DropdownMenu.Item
              key={id}
              aria-label={id === currentWidth ? `${label}, selected` : label}
              onSelect={() => onSelect('width', id)}
            >
              <Flex width="100%" alignItems="center" justifyContent="space-between" gap="space.02">
                {label}
                {id === currentWidth && <CheckmarkIcon variant="small" aria-hidden />}
              </Flex>
            </DropdownMenu.Item>
          ))}
          {previewSections.map(section => (
            <div key={section.title}>
              <DropdownMenu.Label>{section.title}</DropdownMenu.Label>
              {section.frames.map(({ id, label }) => (
                <DropdownMenu.Item
                  key={id}
                  aria-current={currentState === id ? 'true' : undefined}
                  onSelect={() => onSelect('preview', id)}
                >
                  <Flex
                    width="100%"
                    gap="space.02"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    {label}
                    {currentState === id && <CheckmarkIcon variant="small" aria-hidden />}
                  </Flex>
                </DropdownMenu.Item>
              ))}
            </div>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

interface VaultFixtureFlowProps {
  frame: FrameDefinition;
  balanceAppearance?: VaultBalanceAppearance;
  stepAppearance?: VaultStepAppearance;
}

function VaultFixtureFlow({ frame, balanceAppearance, stepAppearance }: VaultFixtureFlowProps) {
  const flow = useQuantumVaultFlowFixture(frame.id, frame.fixture);

  return (
    <QuantumVaultFlowContent
      flow={flow}
      balanceAppearance={balanceAppearance}
      stepAppearance={stepAppearance}
    />
  );
}

export default function QuantumVaultPreviewRoute() {
  const [search, setSearch] = useSearchParams();
  const preview = search.get('preview');
  const entry = quantumVaultEntryStates.find(state => state.id === preview);
  const frame = entry
    ? undefined
    : (getQuantumVaultPreviewFrame(preview) ?? getQuantumVaultPreviewFrame(null));
  const balance = search.get('balance');
  const tabs = search.get('tabs');
  const width = widthChoices.find(choice => choice.id === search.get('width')) ?? widthChoices[0];

  function selectPreviewOption(parameter: 'preview' | 'width', value: string) {
    const next = new URLSearchParams(search);
    next.set(parameter, value);
    setSearch(next, { preventScrollReset: parameter === 'width' });
  }

  return (
    <WhenClient>
      <SignInSlotProvider
        slot={
          <PreviewStateMenu
            currentState={entry?.id ?? frame?.id}
            currentWidth={width.id}
            onSelect={selectPreviewOption}
          />
        }
      >
        <QuantumVaultPage
          owner={entry?.owner ?? frame?.fixture.owner}
          contentMaxWidth={width.maxWidth}
        >
          {frame && (
            <VaultFixtureFlow
              key={frame.id}
              frame={frame}
              balanceAppearance={balance === 'tiles' || balance === 'ledger' ? balance : undefined}
              stepAppearance={tabs === 'underline' || tabs === 'track' ? tabs : undefined}
            />
          )}
        </QuantumVaultPage>
      </SignInSlotProvider>
    </WhenClient>
  );
}
