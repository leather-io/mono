import { useState } from 'react';

import { Stack, styled } from 'leather-styles/jsx';

import { Input, Pressable } from '@leather.io/ui';

import {
  type ModeId,
  type ShowId,
  type VariantModes,
  findFlow,
  modeIds,
  modeLabels,
  shownGroups,
} from './exploration-modes';
import { Choice, RailHeading, RailItem, plainPressable } from './rail';

interface ModeSwitchProps<S extends string> {
  modes: VariantModes<S>;
  mode: ModeId;
  onChange(mode: ModeId): void;
}

export function ModeSwitch<S extends string>({ modes, mode, onChange }: ModeSwitchProps<S>) {
  if (!modes.prototype) return null;
  return (
    <Choice
      label="View"
      options={modeIds}
      labels={modeLabels}
      value={mode}
      hint="s · p"
      onChange={onChange}
    />
  );
}

interface GroupedScreenListProps<S extends string> {
  modes: VariantModes<S>;
  onAll(): void;
  show: ShowId;
  current: S | undefined;
  labelOf(screen: S): string;
  onSelect(screen: S): void;
}

export function GroupedScreenList<S extends string>({
  modes,
  show,
  onAll,
  current,
  labelOf,
  onSelect,
}: GroupedScreenListProps<S>) {
  const [query, setQuery] = useState('');
  return (
    <Stack gap="space.03" data-mode-list="screens">
      <Stack px="space.02">
        <Input.Root>
          <Input.Field
            aria-label="Search screens"
            placeholder="Search screens"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </Input.Root>
        <RailItem
          selected={!current}
          title="All screens"
          onSelect={() => {
            setQuery('');
            onAll();
          }}
        />
      </Stack>
      {shownGroups(modes, show)
        .map(group => ({
          ...group,
          entries: group.entries.filter(entry =>
            [group.label, entry.label, labelOf(entry.screen)]
              .join(' ')
              .toLowerCase()
              .includes(query.trim().toLowerCase())
          ),
        }))
        .filter(group => group.entries.length)
        .map(group => (
          <Stack key={group.id} gap="0">
            <styled.span
              textStyle="caption.02"
              color="ink.text-subdued"
              px="space.04"
              pb="space.01"
              data-screen-section={group.label}
            >
              {group.label}
            </styled.span>
            <styled.ol display="flex" flexDir="column" gap="1px" px="space.02">
              {group.entries.map(entry => (
                <li key={entry.screen}>
                  <RailItem
                    data-item={entry.screen}
                    selected={current === entry.screen}
                    muted={entry.role === 'context'}
                    onSelect={() => onSelect(entry.screen)}
                    title={entry.label ?? labelOf(entry.screen)}
                    caption={entry.role === 'context' ? 'Context' : undefined}
                  />
                </li>
              ))}
            </styled.ol>
          </Stack>
        ))}
    </Stack>
  );
}

interface FlowListProps<S extends string> {
  modes: VariantModes<S>;
  flow: string | null;
  step: number;
  onSelect(flow: string, step?: number): void;
}

export function FlowList<S extends string>({ modes, flow, step, onSelect }: FlowListProps<S>) {
  const flows = modes.prototype?.flows ?? [];
  const selected = findFlow(modes, flow);
  return (
    <Stack gap="0" data-mode-list="flows">
      <RailHeading>Flows</RailHeading>
      <styled.ul display="flex" flexDir="column" gap="1px" px="space.02">
        {flows.map(item => (
          <li key={item.id}>
            <RailItem
              data-item={item.id}
              selected={selected?.id === item.id}
              onSelect={() => onSelect(item.id)}
              title={item.label}
              caption={item.description}
            />
            {selected?.id === item.id && item.steps.length > 1 ? (
              <styled.ol
                display="flex"
                flexDir="column"
                gap="space.01"
                pl="space.05"
                pr="space.03"
                py="space.02"
                data-flow-steps={item.id}
              >
                {item.steps.map((entry, index) => (
                  <styled.li
                    key={`${index}-${entry.label}`}
                    display="flex"
                    gap="space.02"
                    textStyle="caption.01"
                    color={index === step ? 'ink.text-primary' : 'ink.text-subdued'}
                    fontWeight={index === step ? 500 : undefined}
                    aria-current={index === step ? 'step' : undefined}
                  >
                    <Pressable
                      {...plainPressable}
                      display="flex"
                      gap="space.02"
                      textAlign="left"
                      color="inherit"
                      cursor="pointer"
                      onClick={() => onSelect(item.id, index)}
                    >
                      <styled.span minWidth="16px" flexShrink={0}>
                        {index + 1}
                      </styled.span>
                      {entry.label}
                    </Pressable>
                  </styled.li>
                ))}
              </styled.ol>
            ) : null}
          </li>
        ))}
      </styled.ul>
    </Stack>
  );
}
