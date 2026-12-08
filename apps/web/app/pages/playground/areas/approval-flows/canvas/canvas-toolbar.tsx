import { type ReactNode, useEffect, useRef } from 'react';

import { css } from 'leather-styles/css';
import { Flex, Stack, styled } from 'leather-styles/jsx';

import {
  ArrowRotateClockwiseIcon,
  Button,
  ChevronDownIcon,
  ExitIcon,
  ExternalLinkIcon,
  MoonIcon,
  SunIcon,
} from '@leather.io/ui';

import { catalogReturnUrl } from '../journeys/journey-navigation';
import { useCanvasNavigation } from './canvas-navigation';
import {
  type CanvasFormFactor,
  type CanvasThumbSize,
  type CanvasView,
  useActiveDirections,
  useCanvasSettings,
  useComparedDirections,
} from './canvas-settings';
import { Kbd } from './kbd';

const toolbarHeightVariable = '--canvas-toolbar-height';

const hiddenScrollbar = css({
  scrollbarWidth: 'none',
  '&::-webkit-scrollbar': { display: 'none' },
});

interface ToggleOption<T extends string> {
  value: T;
  label: string;
  title?: string;
}

interface ToggleGroupProps<T extends string> {
  label: string;
  value: T;
  options: ToggleOption<T>[];
  onChange(value: T): void;
}

function ToggleGroup<T extends string>({ label, value, options, onChange }: ToggleGroupProps<T>) {
  return (
    <Flex alignItems="center" gap="space.02" minWidth="0" maxWidth="100%">
      <styled.span textStyle="caption.02" color="ink.text-subdued" flexShrink={0}>
        {label}
      </styled.span>
      <Flex
        role="group"
        aria-label={label}
        className={hiddenScrollbar}
        minWidth="0"
        overflowX="auto"
        borderWidth={1}
        borderColor="ink.border-default"
        borderRadius="round"
        p="2px"
        gap="2px"
        bg="ink.background-primary"
      >
        {options.map(option => (
          <styled.button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            title={option.title}
            onClick={() => onChange(option.value)}
            textStyle="caption.01"
            px="space.02"
            py="2px"
            borderRadius="round"
            cursor="pointer"
            whiteSpace="nowrap"
            bg={option.value === value ? 'ink.action-primary-default' : 'transparent'}
            color={option.value === value ? 'ink.background-primary' : 'ink.text-subdued'}
            _hover={{
              color: option.value === value ? 'ink.background-primary' : 'ink.text-primary',
            }}
          >
            {option.label}
          </styled.button>
        ))}
      </Flex>
    </Flex>
  );
}

const viewOptions: ToggleOption<CanvasView>[] = [
  { value: 'screens', label: 'Screens', title: 'Every screen as a thumbnail' },
  { value: 'viewer', label: 'Viewer', title: 'One screen, big' },
  { value: 'about', label: 'About', title: 'What this proposal is and why' },
  { value: 'primitives', label: 'Primitives', title: 'The live approval building blocks' },
];

const segmentTrack = css({
  height: '32px',
  p: '2px',
  gap: '2px',
  borderWidth: 1,
  borderColor: 'ink.border-default',
  borderRadius: 'sm',
  bg: 'ink.background-secondary',
});

const segmentButton = css({
  borderRadius: 'xs',
  cursor: 'pointer',
  bg: 'transparent',
  color: 'ink.text-subdued',
  _hover: { color: 'ink.text-primary' },
  _pressed: {
    bg: 'ink.background-primary',
    color: 'ink.text-primary',
    boxShadow: '0 1px 2px rgba(18, 16, 15, 0.12)',
  },
});

function ViewSwitcher() {
  const { view } = useCanvasSettings();
  const { setView } = useCanvasNavigation();
  return (
    <Flex
      role="group"
      aria-label="View"
      className={[segmentTrack, hiddenScrollbar].join(' ')}
      overflowX="auto"
      maxWidth="100%"
      minWidth="0"
    >
      {viewOptions.map(option => (
        <styled.button
          className={segmentButton}
          key={option.value}
          type="button"
          aria-pressed={option.value === view}
          title={option.title}
          onClick={() => setView(option.value)}
          textStyle="label.03"
          px="space.03"
          py="space.01"
          whiteSpace="nowrap"
        >
          {option.label}
        </styled.button>
      ))}
    </Flex>
  );
}

function CompareDirectionPicker() {
  const { hiddenDirections, showToday, update } = useCanvasSettings();
  const activeDirections = useActiveDirections();
  const visibleCount = useComparedDirections().length;
  function toggle(id: string) {
    const isHidden = hiddenDirections.includes(id);
    if (!isHidden && visibleCount <= 1) return;
    update({
      hiddenDirections: isHidden
        ? hiddenDirections.filter(hiddenId => hiddenId !== id)
        : [...hiddenDirections, id],
    });
  }
  return (
    <Flex
      role="group"
      aria-label="Directions in the comparison"
      alignItems="center"
      gap="space.02"
      flexWrap="wrap"
      minWidth="0"
      data-compare-summary
    >
      <CompareChip
        label="Today"
        title="The real capture of the extension, where one exists"
        isOn={showToday}
        onToggle={() => update({ showToday: !showToday })}
      />
      {activeDirections.map(direction => {
        const isOn = !hiddenDirections.includes(direction.id);
        return (
          <CompareChip
            key={direction.id}
            label={direction.name}
            title={
              isOn && visibleCount <= 1
                ? 'Keep at least one direction'
                : `${isOn ? 'Remove' : 'Add'} ${direction.name}. ${direction.description}`
            }
            isOn={isOn}
            isLocked={isOn && visibleCount <= 1}
            onToggle={() => toggle(direction.id)}
          />
        );
      })}
    </Flex>
  );
}

interface CompareChipProps {
  label: string;
  title: string;
  isOn: boolean;
  isLocked?: boolean;
  onToggle(): void;
}

function CompareChip({ label, title, isOn, isLocked = false, onToggle }: CompareChipProps) {
  return (
    <styled.button
      type="button"
      aria-pressed={isOn}
      aria-disabled={isLocked}
      title={title}
      onClick={onToggle}
      display="flex"
      alignItems="center"
      gap="space.01"
      textStyle="caption.01"
      px="space.02"
      py="2px"
      borderWidth={1}
      borderStyle={isOn ? 'solid' : 'dashed'}
      borderColor={isOn ? 'ink.text-primary' : 'ink.border-default'}
      borderRadius="round"
      bg="ink.background-primary"
      color={isOn ? 'ink.text-primary' : 'ink.text-subdued'}
      whiteSpace="nowrap"
      cursor={isLocked ? 'not-allowed' : 'pointer'}
      _hover={{ color: 'ink.text-primary', borderColor: 'ink.text-primary' }}
    >
      <styled.span aria-hidden textStyle="caption.02">
        {isOn ? '✓' : '+'}
      </styled.span>
      {label}
    </styled.button>
  );
}

function CompareToggle() {
  const { isCompare } = useCanvasSettings();
  const { setCompare } = useCanvasNavigation();
  return (
    <styled.button
      type="button"
      aria-pressed={isCompare}
      onClick={() => setCompare(!isCompare)}
      title="Show every direction side by side, one column each"
      display="flex"
      alignItems="center"
      gap="space.02"
      flexShrink={0}
      textStyle="label.03"
      px="space.03"
      py="space.01"
      borderWidth={1}
      borderColor={isCompare ? 'ink.action-primary-default' : 'ink.border-default'}
      borderRadius="round"
      bg={isCompare ? 'ink.action-primary-default' : 'ink.background-primary'}
      color={isCompare ? 'ink.background-primary' : 'ink.text-primary'}
      whiteSpace="nowrap"
      cursor="pointer"
      _hover={{ borderColor: isCompare ? 'ink.action-primary-default' : 'ink.text-primary' }}
    >
      Compare {isCompare ? 'on' : 'off'} <Kbd>c</Kbd>
    </styled.button>
  );
}

function ReplayButton() {
  const { replay } = useCanvasSettings();
  return (
    <styled.button
      type="button"
      onClick={replay}
      aria-keyshortcuts="r"
      title="Replay the visible screens (r)"
      display="flex"
      alignItems="center"
      justifyContent="center"
      flexShrink={0}
      aria-label="Replay"
      width="32px"
      height="32px"
      color="ink.text-primary"
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="round"
      bg="ink.background-primary"
      cursor="pointer"
      _hover={{ borderColor: 'ink.text-primary' }}
    >
      <ArrowRotateClockwiseIcon variant="small" aria-hidden />
    </styled.button>
  );
}

const themeOptions = [
  { value: 'light', label: 'Light', Icon: SunIcon },
  { value: 'dark', label: 'Dark', Icon: MoonIcon },
] as const;

function ThemeToggle() {
  const { theme, update } = useCanvasSettings();
  return (
    <Flex role="group" aria-label="Theme" className={segmentTrack}>
      {themeOptions.map(({ value, label, Icon }) => (
        <styled.button
          className={segmentButton}
          key={value}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={theme === value}
          onClick={() => update({ theme: value })}
          display="grid"
          placeItems="center"
          width="32px"
        >
          <Icon variant="small" className={css({ color: 'inherit' })} aria-hidden />
        </styled.button>
      ))}
    </Flex>
  );
}

const thumbSizeOptions: ToggleOption<CanvasThumbSize>[] = [
  { value: 's', label: 'S' },
  { value: 'm', label: 'M' },
  { value: 'l', label: 'L' },
];

export function ThumbSizeToggle() {
  const { thumbSize, update } = useCanvasSettings();
  return (
    <Flex alignItems="center" gap="space.02" flexShrink={0}>
      <ToggleGroup
        label="Size"
        value={thumbSize}
        options={thumbSizeOptions}
        onChange={next => update({ thumbSize: next })}
      />
    </Flex>
  );
}

const formFactorOptions: ToggleOption<CanvasFormFactor>[] = [
  { value: 'extension', label: 'Extension', title: '390 × 756' },
  { value: 'phone', label: 'Phone', title: '390 × 844' },
  { value: 'small-phone', label: 'Small phone', title: '360 × 640' },
  { value: 'web', label: 'Web panel', title: '560 × 756' },
];

function FormFactorToggle() {
  const { formFactor, update } = useCanvasSettings();
  return (
    <Flex position="relative" alignItems="center">
      <styled.select
        aria-label="Form factor"
        value={formFactor}
        title={
          formFactor === 'extension'
            ? 'Form factor'
            : 'Layout preview · native safe areas, navigation and device signing need validation.'
        }
        onChange={event => {
          const selected = formFactorOptions.find(option => option.value === event.target.value);
          if (selected) update({ formFactor: selected.value });
        }}
        appearance="none"
        height="32px"
        pl="space.03"
        pr="space.06"
        textStyle="label.03"
        borderWidth={1}
        borderColor="ink.border-default"
        borderRadius="round"
        color="ink.text-primary"
        bg="ink.background-primary"
        cursor="pointer"
      >
        {formFactorOptions.map(option => (
          <option key={option.value} value={option.value} title={option.title}>
            {option.label}
          </option>
        ))}
      </styled.select>
      <Flex position="absolute" right="space.02" pointerEvents="none">
        <ChevronDownIcon variant="small" aria-hidden />
      </Flex>
    </Flex>
  );
}

function ToolbarSettings() {
  return (
    <Flex gap="space.03" rowGap="space.02" alignItems="center" flexShrink={0} ml="auto">
      <ThemeToggle />
    </Flex>
  );
}

function useToolbarHeightVariable() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty(
        toolbarHeightVariable,
        `${Math.round(element.getBoundingClientRect().height)}px`
      );
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty(toolbarHeightVariable);
    };
  }, []);
  return ref;
}

interface CanvasToolbarProps {
  navigation?: ReactNode;
}

export function CanvasToolbar({ navigation }: CanvasToolbarProps) {
  const { view } = useCanvasSettings();
  const { setView } = useCanvasNavigation();
  const isPrototype = view === 'journeys';
  const ref = useToolbarHeightVariable();
  const isStandalone = view === 'primitives';
  return (
    <Stack
      ref={ref}
      data-canvas-sticky
      position="sticky"
      top={0}
      zIndex={20}
      bg="ink.background-primary"
      borderBottomWidth={1}
      borderColor="ink.border-default"
      px={{ base: 'space.05', lg: 'space.08' }}
      py="space.03"
      gap="space.02"
    >
      <Flex gap="space.03" alignItems="flex-start" justifyContent="space-between" minWidth="0">
        <Flex
          gap="space.03"
          rowGap="space.02"
          flexWrap="wrap"
          alignItems="center"
          minWidth="0"
          flex="1"
        >
          {isPrototype ? (
            <styled.span textStyle="label.02" py="space.01">
              Prototype
            </styled.span>
          ) : (
            <>
              <ViewSwitcher />
              {view === 'viewer' && <FormFactorToggle />}
              {!isStandalone && <ReplayButton />}
              {isStandalone ? <ThemeToggle /> : <ToolbarSettings />}
            </>
          )}
        </Flex>
        <Button
          variant="outline"
          size="sm"
          cursor="pointer"
          iconStart={isPrototype ? ExitIcon : ExternalLinkIcon}
          onClick={() => {
            if (isPrototype) window.location.assign(catalogReturnUrl(window.location.search));
            else setView('journeys');
          }}
        >
          {isPrototype ? 'Leave prototype' : 'Launch prototype'}
        </Button>
      </Flex>
      {navigation}
    </Stack>
  );
}

export function ConceptControls() {
  const { isCompare } = useCanvasSettings();
  return (
    <Flex gap="space.03" rowGap="space.02" flexWrap="wrap" alignItems="center">
      <CompareToggle />
      {isCompare && <CompareDirectionPicker />}
    </Flex>
  );
}
