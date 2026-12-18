import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Box, Flex, Grid, Stack, styled } from 'leather-styles/jsx';
import { TestnetNetworkBadge } from '~/components/network-status';
import { type VaultBalanceAppearance } from '~/features/quantum-vault/components/quantum-vault-balances';
import { QuantumVaultFlowContent } from '~/features/quantum-vault/components/quantum-vault-flow';
import { type VaultStepAppearance } from '~/features/quantum-vault/components/quantum-vault-step-rail';
import {
  QuantumVaultGate,
  QuantumVaultNetworkNotice,
} from '~/features/quantum-vault/quantum-vault';
import { quantumVaultContent } from '~/features/quantum-vault/quantum-vault-content';

import { Button } from '@leather.io/ui';

import { useQuantumVaultFlowFixture } from './quantum-vault-fixture';
import {
  type FrameDefinition,
  getQuantumVaultPreviewChoice,
  getQuantumVaultPreviewFrame,
  quantumVaultEntryStates,
  quantumVaultPreviewChoices,
  quantumVaultSections,
} from './quantum-vault-states.data';

const aboutSelector = '& section[aria-labelledby="quantum-vault-about-title"]';

interface FrameShellProps {
  label: string;
  note: string;
  showAbout: boolean;
  previewUrl?: string;
  children: ReactNode;
}

function FrameShell({ label, note, showAbout, previewUrl, children }: FrameShellProps) {
  return (
    <Stack gap="space.03" width="100%" maxWidth="720px" minWidth={0}>
      <Stack gap="space.01" maxWidth="720px">
        <styled.h3 textStyle="label.02">{label}</styled.h3>
        <styled.p textStyle="caption.01" color="ink.text-subdued">
          {note}
        </styled.p>
        {previewUrl && (
          <styled.a
            href={previewUrl}
            aria-label={`Open ${label} in app layout`}
            textStyle="caption.01"
            textDecoration="underline"
            alignSelf="flex-start"
          >
            Open in app layout
          </styled.a>
        )}
      </Stack>
      <Box
        width="100%"
        borderWidth={1}
        borderColor="ink.border-default"
        borderRadius="md"
        p={['space.04', 'space.05']}
        bg="ink.background-primary"
        css={showAbout ? undefined : { [aboutSelector]: { display: 'none' } }}
      >
        {children}
      </Box>
    </Stack>
  );
}

interface FixtureFrameProps extends Pick<FrameShellProps, 'showAbout' | 'previewUrl'> {
  frame: FrameDefinition;
  balanceAppearance: VaultBalanceAppearance;
  stepAppearance: VaultStepAppearance;
  showHeader?: boolean;
}

function FixtureFrame({
  frame,
  showAbout,
  balanceAppearance,
  stepAppearance,
  showHeader,
  previewUrl,
}: FixtureFrameProps) {
  const flow = useQuantumVaultFlowFixture(frame.id, frame.fixture);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!frame.touchFields || !ref.current) return;
    for (const input of ref.current.querySelectorAll('input')) {
      input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    }
  }, [frame.touchFields]);

  return (
    <FrameShell label={frame.label} note={frame.note} showAbout={showAbout} previewUrl={previewUrl}>
      <Stack ref={ref} gap="space.05">
        {showHeader && (
          <Flex alignItems="center" justifyContent="space-between" gap="space.02" flexWrap="wrap">
            <Stack gap="space.01">
              <styled.h3 textStyle="heading.05">{quantumVaultContent.title}</styled.h3>
              <QuantumVaultNetworkNotice />
            </Stack>
            <TestnetNetworkBadge connected label={quantumVaultContent.testnetBadge} />
          </Flex>
        )}
        <QuantumVaultFlowContent
          flow={flow}
          balanceAppearance={balanceAppearance}
          stepAppearance={stepAppearance}
        />
      </Stack>
    </FrameShell>
  );
}

interface GateFrameProps extends Pick<FrameShellProps, 'showAbout' | 'previewUrl'> {
  label: string;
  note: string;
  owner: string | undefined;
}

function GateFrame({ label, note, owner, showAbout, previewUrl }: GateFrameProps) {
  return (
    <FrameShell label={label} note={note} showAbout={showAbout} previewUrl={previewUrl}>
      <Stack gap="space.05">
        <QuantumVaultNetworkNotice />
        <QuantumVaultGate owner={owner}>{null}</QuantumVaultGate>
      </Stack>
    </FrameShell>
  );
}

interface SectionHeadingProps {
  title: string;
  description: string;
}

function SectionHeading({ title, description }: SectionHeadingProps) {
  return (
    <Stack gap="space.02" maxWidth="70ch">
      <styled.h2 textStyle="heading.04">{title}</styled.h2>
      <styled.p textStyle="body.02" color="ink.text-subdued">
        {description}
      </styled.p>
    </Stack>
  );
}

interface AppearanceChoice<T> {
  value: T;
  label: string;
}

interface AppearanceControlProps<T> {
  label: string;
  value: T;
  choices: AppearanceChoice<T>[];
  onChange(value: T): void;
}

function AppearanceControl<T extends string>({
  label,
  value,
  choices,
  onChange,
}: AppearanceControlProps<T>) {
  return (
    <Stack gap="space.02" role="group" aria-label={label}>
      <styled.span textStyle="label.02">{label}</styled.span>
      <Flex gap="space.02" flexWrap="wrap">
        {choices.map(choice => (
          <Button
            key={choice.value}
            size="sm"
            variant={choice.value === value ? 'solid' : 'outline'}
            aria-pressed={choice.value === value}
            onClick={() => onChange(choice.value)}
          >
            {choice.label}
          </Button>
        ))}
      </Flex>
    </Stack>
  );
}

const balanceChoices: AppearanceChoice<VaultBalanceAppearance>[] = [
  { value: 'divided', label: 'Divided' },
  { value: 'tiles', label: 'Cards' },
  { value: 'ledger', label: 'Rows' },
];

const stepChoices: AppearanceChoice<VaultStepAppearance>[] = [
  { value: 'underline', label: 'Underlines' },
  { value: 'numbered', label: 'Numbered circles' },
  { value: 'track', label: 'Progress track' },
];

const themeChoices = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function QuantumVaultStatesPage() {
  const [queryClient] = useState(() => new QueryClient());
  const [showAbout, setShowAbout] = useState(false);
  const [balanceAppearance, setBalanceAppearance] = useState<VaultBalanceAppearance>('divided');
  const [stepAppearance, setStepAppearance] = useState<VaultStepAppearance>('numbered');
  const [search, setSearch] = useSearchParams();
  const [theme, setTheme] = useState('light');
  const example = getQuantumVaultPreviewChoice(search.get('preview'));
  const exampleFrame = getQuantumVaultPreviewFrame(example.value);

  function pagePreviewUrl(preview: string) {
    const params = new URLSearchParams({
      preview,
      balance: balanceAppearance,
      tabs: stepAppearance,
    });
    return `/playground/quantum-vault-preview?${params}`;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <Stack
        className={theme === 'dark' ? 'dark' : undefined}
        bg="ink.background-primary"
        color="ink.text-primary"
        gap="space.08"
        p={['space.04', 'space.07']}
        pb="space.11"
      >
        <Stack gap="space.03" maxWidth="70ch">
          <styled.h1 textStyle="heading.03">Post-quantum vault states</styled.h1>
          <styled.p textStyle="body.02" color="ink.text-subdued">
            Compare balances and step indicators with the real vault components. The choices apply
            to the preview and every fixture below.
          </styled.p>
          <styled.label display="flex" alignItems="center" gap="space.02" textStyle="label.02">
            <input
              type="checkbox"
              checked={showAbout}
              onChange={event => setShowAbout(event.target.checked)}
            />
            Show the About this step section under each frame
          </styled.label>
        </Stack>

        <Grid
          id="vault-design-preview"
          gridTemplateColumns={['minmax(0, 1fr)', 'minmax(0, 1fr)', '240px minmax(0, 720px)']}
          gap="space.05"
          alignItems="start"
        >
          <Stack gap="space.04">
            <AppearanceControl<VaultBalanceAppearance>
              label="Balances"
              value={balanceAppearance}
              choices={balanceChoices}
              onChange={setBalanceAppearance}
            />
            <AppearanceControl<VaultStepAppearance>
              label="Step indicator"
              value={stepAppearance}
              choices={stepChoices}
              onChange={setStepAppearance}
            />
            <AppearanceControl
              label="Preview state"
              value={example.value}
              choices={quantumVaultPreviewChoices}
              onChange={value => {
                const next = new URLSearchParams(search);
                next.set('preview', value);
                setSearch(next, { preventScrollReset: true });
              }}
            />
            <AppearanceControl
              label="Theme"
              value={theme}
              choices={themeChoices}
              onChange={setTheme}
            />
            <styled.a
              href={pagePreviewUrl(example.value)}
              textStyle="label.02"
              textDecoration="underline"
              alignSelf="flex-start"
            >
              Open in app layout
            </styled.a>
          </Stack>
          {exampleFrame && (
            <FixtureFrame
              key={exampleFrame.id}
              frame={exampleFrame}
              showAbout={showAbout}
              balanceAppearance={balanceAppearance}
              stepAppearance={stepAppearance}
              showHeader
            />
          )}
        </Grid>

        <Stack gap="space.06">
          <SectionHeading
            title="Page"
            description="What the page shows before the flow: no account connected, and a mainnet account."
          />
          <Flex gap="space.07" flexWrap="wrap" alignItems="flex-start">
            {quantumVaultEntryStates.map(({ id, label, note, owner }) => (
              <GateFrame
                key={id}
                label={label}
                note={note}
                owner={owner}
                showAbout={showAbout}
                previewUrl={pagePreviewUrl(id)}
              />
            ))}
          </Flex>
        </Stack>

        {quantumVaultSections.map(section => (
          <Stack key={section.id} gap="space.06">
            <SectionHeading title={section.title} description={section.description} />
            <Flex gap="space.07" flexWrap="wrap" alignItems="flex-start">
              {section.frames.map(frame => (
                <FixtureFrame
                  key={frame.id}
                  frame={frame}
                  previewUrl={pagePreviewUrl(frame.id)}
                  showAbout={showAbout}
                  balanceAppearance={balanceAppearance}
                  stepAppearance={stepAppearance}
                />
              ))}
            </Flex>
          </Stack>
        ))}
      </Stack>
    </QueryClientProvider>
  );
}
