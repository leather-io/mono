import { type ComponentType, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { BasicTooltip, Button, IconButton, MinusIcon, PlusIcon } from '@leather.io/ui';

import {
  type ExplorationConfig,
  type ScreenProps,
  compareFlowId,
  recreatedToday,
  screenJob,
} from './exploration-config';
import { type VariantModes, focusedScreen, shownGroups } from './exploration-modes';
import { DeviceFrame, frameLayout, frameSizes } from './frame';
import { Choice } from './rail';
import { ScreenBoundary } from './screen-boundary';
import { type ScreenPin, encodePin, pinLimit, readPins, screenOptions } from './screen-pins';
import { TodayRail } from './today-flow';
import type { ExplorationParams } from './use-exploration-params';

function useWidth() {
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!element) return;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, width] as const;
}

interface ScreensGridProps<V extends string, S extends string> {
  config: ExplorationConfig<V, S>;
  params: ExplorationParams<V, S>;
  modes: VariantModes<S>;
  labelOf(screen: S): string;
  hrefFor(screen: S): string;
  onOpen(screen: S): void;
  onBack(): void;
  onCompare(): void;
}

export function ScreensGrid<V extends string, S extends string>({
  config,
  params,
  modes,
  labelOf,
  hrefFor,
  onOpen,
  onBack,
  onCompare,
}: ScreensGridProps<V, S>) {
  const [query, setQuery] = useSearchParams();
  const [measure, width] = useWidth();
  const { screen, variant, grid, theme } = params;
  const pins = readPins(config, query);
  const comparing = query.get('pinned') === '1' && pins.size > 0;
  const small = grid && !comparing;
  const sizeKey = small ? 'tile' : 'zoom';
  const minimum = small ? 45 : 50;
  const defaultSize = small ? 75 : 100;
  const size = Math.max(minimum, Math.min(125, Number(query.get(sizeKey)) || defaultSize));
  const focus = focusedScreen(modes, 'key', screen);
  const title = grid ? 'Screens' : (focus.entry?.groupLabel ?? labelOf(screen));
  const baseline = recreatedToday(config);
  const definitions = config.variants[variant].options?.[screen];
  const canCompare = Boolean(baseline || config.today.flows.length);

  function change(key: string, value: string | null) {
    const next = new URLSearchParams(query);
    if (value === null) next.delete(key);
    else next.set(key, value);
    setQuery(next, { replace: true, preventScrollReset: true });
  }

  function resize(value: number) {
    change(sizeKey, String(value));
  }

  function toggle(pin: ScreenPin<V, S>) {
    const id = encodePin(pin);
    const next = new URLSearchParams(query);
    next.delete('pin');
    if (pins.has(id)) pins.delete(id);
    else if (pins.size < pinLimit) pins.set(id, pin);
    for (const key of pins.keys()) next.append('pin', key);
    if (!pins.size) next.delete('pinned');
    setQuery(next, { replace: true, preventScrollReset: true });
  }

  function optionKey(id: S) {
    return 'options.' + variant + '.' + id;
  }

  function snapshot(id: S): ScreenPin<V, S> {
    const options = screenOptions(
      config.variants[variant].options?.[id],
      new URLSearchParams(query.get(optionKey(id)) ?? undefined)
    );
    return { variant, screen: id, theme, today: false, options };
  }

  function card(pin: ScreenPin<V, S>, label: string) {
    const key = encodePin(pin);
    const active = pins.has(key);
    const action = active ? 'Unpin' : 'Pin for comparison';
    const layout = small || comparing ? 'popup' : params.frame;
    const frame = frameLayout(layout);
    const frameWidth = frameSizes[layout].width;
    const scale = Math.min(size / 100, (width || frameWidth) / frameWidth);
    const design = pin.today && baseline ? baseline : pin.variant;
    const Screen: ComponentType<ScreenProps> = config.variants[design].module.screens[pin.screen];
    const caption = pin.today ? 'Today · ' + label : label;
    const interactive = !small && !comparing;
    return (
      <Stack
        key={key}
        gap="space.02"
        minWidth="0"
        style={{ width: Math.floor(frameWidth * scale) }}
        data-screens-item={pin.screen}
      >
        <Flex alignItems="center" gap="space.01" minWidth="0">
          {small ? (
            <styled.a
              href={hrefFor(pin.screen)}
              onClick={event => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                onOpen(pin.screen);
              }}
              textStyle="caption.01"
              color="ink.text-secondary"
              truncate
              flex="1"
              _hover={{ textDecoration: 'underline' }}
            >
              {caption}
            </styled.a>
          ) : (
            <styled.span flex="1" truncate textStyle="caption.01" color="ink.text-secondary">
              {caption}
            </styled.span>
          )}
          {canCompare && !pin.today && !comparing ? (
            <Button size="sm" variant="ghost" aria-pressed={params.compare} onClick={onCompare}>
              Today
            </Button>
          ) : null}
          <BasicTooltip label={action} asChild>
            <IconButton
              size="sm"
              width="space.08"
              height="space.08"
              aria-label={action + ' · ' + caption}
              aria-pressed={active}
              disabled={!active && pins.size >= pinLimit}
              onClick={() => toggle(pin)}
              icon={active ? <MinusIcon variant="small" /> : <PlusIcon variant="small" />}
            />
          </BasicTooltip>
        </Flex>
        {comparing ? (
          <styled.p textStyle="caption.02" color="ink.text-subdued">
            {[
              pin.today ? 'Today' : config.variants[pin.variant].label,
              pin.theme,
              ...Object.values(pin.options),
            ].join(' · ')}
          </styled.p>
        ) : null}
        <Box position="relative" style={{ zoom: scale }} className={pin.theme}>
          <Box inert={!interactive}>
            {pin.today && !baseline ? (
              <TodayRail
                today={config.today}
                job={screenJob(config, pin.variant, pin.screen)}
                notInToday={config.screens[pin.screen].notInToday}
                flowId={compareFlowId(config, pin.variant)}
                frame={frame}
                theme={pin.theme}
              />
            ) : (
              <DeviceFrame frame={layout} theme={pin.theme} variant={design} screen={pin.screen}>
                <ScreenBoundary label={caption}>
                  <Screen
                    frame={frame}
                    theme={pin.theme}
                    options={pin.options}
                    onNavigate={to => {
                      const target = config.screenIds.find(id => id === to);
                      if (target) onOpen(target);
                    }}
                  />
                </ScreenBoundary>
              </DeviceFrame>
            )}
          </Box>
          {small ? (
            <styled.a
              href={hrefFor(pin.screen)}
              tabIndex={-1}
              aria-label={'Open ' + caption}
              position="absolute"
              inset="0"
              onClick={event => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                onOpen(pin.screen);
              }}
              _hover={{ outline: 'focus' }}
            />
          ) : null}
        </Box>
      </Stack>
    );
  }

  function pair(id: S, label: string) {
    const proposal = snapshot(id);
    return [
      card(proposal, label),
      params.compare && canCompare ? card({ ...proposal, today: true, options: {} }, label) : null,
    ];
  }

  function content() {
    if (comparing)
      return (
        <Flex gap="space.05" overflowX="auto" alignItems="start">
          {[...pins.values()].map(pin => (
            <Box flexShrink={0} key={encodePin(pin)}>
              {card(pin, labelOf(pin.screen))}
            </Box>
          ))}
        </Flex>
      );
    if (grid)
      return shownGroups(modes, 'key').map(group => (
        <Stack key={group.id} gap="space.03" data-screens-group={group.id}>
          <Stack gap="space.01">
            <styled.h3 textStyle="label.01">{group.label}</styled.h3>
            <styled.p textStyle="caption.01" color="ink.text-subdued">
              {group.description}
            </styled.p>
          </Stack>
          <Flex gap="space.05" flexWrap="wrap">
            {group.entries.map(entry => (
              <Flex key={entry.screen} flexWrap="wrap" gap="space.04">
                {pair(entry.screen, entry.label ?? labelOf(entry.screen))}
              </Flex>
            ))}
          </Flex>
        </Stack>
      ));
    const pin = snapshot(screen);
    return (
      <>
        <Flex justifyContent="center" gap="space.05" flexWrap="wrap">
          {pair(screen, focus.entry?.label ?? labelOf(screen))}
        </Flex>
        {definitions ? (
          <Flex flexWrap="wrap" justifyContent="center" gap="space.03">
            {Object.entries(definitions).map(([name, choices]) =>
              choices.length > 1 ? (
                <Choice
                  key={name}
                  label={name}
                  options={choices}
                  labels={Object.fromEntries(choices.map(choice => [choice, choice]))}
                  value={pin.options[name]}
                  onChange={value =>
                    change(
                      optionKey(screen),
                      new URLSearchParams({ ...pin.options, [name]: value }).toString()
                    )
                  }
                />
              ) : null
            )}
          </Flex>
        ) : null}
      </>
    );
  }

  return (
    <Stack gap="space.04" height="100%" minHeight="0">
      <Flex alignItems="center" gap="space.02" px="space.04" pt="space.03">
        {comparing ? (
          <Button variant="ghost" size="sm" onClick={() => change('pinned', null)}>
            Back
          </Button>
        ) : null}
        {!grid && !comparing ? (
          <Button variant="ghost" size="sm" onClick={onBack}>
            All screens
          </Button>
        ) : null}
        <styled.h2 textStyle="label.01" truncate>
          {comparing ? 'Pinned screens' : title}
        </styled.h2>
      </Flex>
      <Box overflow="auto" minHeight="0" flex="1" px="space.04">
        <Stack ref={measure} gap="space.07" pb="space.05">
          {content()}
        </Stack>
      </Box>
      <Flex
        borderTopWidth={1}
        borderColor="ink.border-default"
        alignItems="center"
        justifyContent="space-between"
        gap="space.02"
        p="space.02"
        flexWrap="wrap"
      >
        <Button
          size="sm"
          variant="ghost"
          disabled={!pins.size}
          aria-pressed={comparing}
          onClick={() => change('pinned', comparing ? null : '1')}
        >
          Pinned screens ({pins.size})
        </Button>
        {!grid && !comparing ? (
          <Flex>
            <Button
              size="sm"
              variant="ghost"
              disabled={!focus.previous}
              onClick={() => focus.previous && onOpen(focus.previous)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={!focus.next}
              onClick={() => focus.next && onOpen(focus.next)}
            >
              Next
            </Button>
          </Flex>
        ) : null}
        <Flex alignItems="center">
          <IconButton
            size="sm"
            aria-label="Zoom out"
            disabled={size <= minimum}
            icon={<MinusIcon variant="small" />}
            onClick={() => resize(size - 5)}
          />
          <styled.input
            type="range"
            min={minimum}
            max={125}
            value={size}
            width="space.11"
            aria-label="Screen size"
            onChange={event => resize(event.currentTarget.valueAsNumber)}
          />
          <IconButton
            size="sm"
            aria-label="Zoom in"
            disabled={size >= 125}
            icon={<PlusIcon variant="small" />}
            onClick={() => resize(size + 5)}
          />
          <Button
            variant="ghost"
            size="sm"
            aria-label="Reset size"
            onClick={() => resize(defaultSize)}
          >
            {size}%
          </Button>
        </Flex>
      </Flex>
    </Stack>
  );
}
