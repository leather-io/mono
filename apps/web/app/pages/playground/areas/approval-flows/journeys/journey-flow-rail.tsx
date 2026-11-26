import { type ReactNode, useEffect, useRef } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { journeyDefinitions } from './journey-definitions';
import type { JourneyDefinition } from './journey-types';

const flowGroups: { category: JourneyDefinition['category']; label: string }[] = [
  { category: 'wallet', label: 'Wallet' },
  { category: 'apps', label: 'Apps' },
  { category: 'vaults', label: 'Vaults' },
  { category: 'staking', label: 'Staking' },
  { category: 'generic', label: 'Other requests' },
];

interface JourneyFlowOption {
  id: string;
  label: string;
  variant?: string;
}

function flowOptions(definition: JourneyDefinition): JourneyFlowOption[] {
  return [
    { id: definition.id, label: definition.title },
    ...(definition.variants ?? []).map(variant => ({
      id: `${definition.id}:${variant.id}`,
      label: `${definition.title} · ${variant.label}`,
      variant: variant.label,
    })),
  ];
}

const flowSections = flowGroups.map(group => ({
  ...group,
  options: journeyDefinitions
    .filter(definition => definition.category === group.category)
    .flatMap(flowOptions),
}));

interface JourneyFlowNavigationProps {
  activeId: string;
  onSelect(id: string): void;
  controls?: ReactNode;
}

export function JourneyFlowRail({ activeId, onSelect, controls }: JourneyFlowNavigationProps) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector('[aria-current="page"]');
    if (!list || !list.clientHeight || !(active instanceof HTMLElement)) return;
    if (active.offsetTop < list.scrollTop) list.scrollTop = active.offsetTop;
    const bottom = active.offsetTop + active.offsetHeight;
    if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }, [activeId]);

  return (
    <Flex
      as="nav"
      aria-label="Prototype flows"
      display={{ base: 'none', lg: 'flex' }}
      flexDirection="column"
      position="sticky"
      top="0"
      height="100dvh"
      width="264px"
      flexShrink={0}
      borderRightWidth={1}
      borderColor="ink.border-default"
      bg="ink.background-secondary"
    >
      <styled.h2 textStyle="label.02" px="space.04" pt="space.04" pb="space.03">
        Flows
      </styled.h2>
      <Stack
        ref={listRef}
        position="relative"
        flex="1"
        minHeight="0"
        overflowY="auto"
        px="space.02"
        pb="space.05"
        gap="space.03"
      >
        {flowSections.map(section => (
          <Box key={section.category}>
            <styled.h3 textStyle="caption.01" color="ink.text-subdued" px="space.03" py="space.02">
              {section.label}
            </styled.h3>
            <styled.ul>
              {section.options.map(option => {
                const current = option.id === activeId;
                return (
                  <styled.li key={option.id}>
                    <styled.button
                      type="button"
                      aria-current={current ? 'page' : undefined}
                      aria-label={option.variant ? option.label : undefined}
                      onClick={() => onSelect(option.id)}
                      display="block"
                      width="100%"
                      minHeight="32px"
                      textAlign="left"
                      textStyle="caption.01"
                      pl={option.variant ? 'space.06' : 'space.03'}
                      pr="space.03"
                      py="space.02"
                      borderRadius="sm"
                      color={option.variant && !current ? 'ink.text-subdued' : 'ink.text-primary'}
                      bg={current ? 'ink.component-background-hover' : undefined}
                      fontWeight={current ? 'semibold' : undefined}
                      cursor="pointer"
                      _hover={{ bg: 'ink.component-background-hover' }}
                    >
                      {option.variant ?? option.label}
                    </styled.button>
                  </styled.li>
                );
              })}
            </styled.ul>
          </Box>
        ))}
      </Stack>
      {controls && (
        <Box px="space.04" py="space.03" borderTopWidth={1} borderColor="ink.border-default">
          {controls}
        </Box>
      )}
    </Flex>
  );
}

export function JourneyFlowPicker({ activeId, onSelect, controls }: JourneyFlowNavigationProps) {
  return (
    <Flex
      as="nav"
      aria-label="Prototype flows"
      display={{ base: 'flex', lg: 'none' }}
      alignItems="center"
      flexWrap="wrap"
      gap="space.03"
      p="space.04"
      bg="ink.background-secondary"
      borderBottomWidth={1}
      borderColor="ink.border-default"
    >
      <styled.label textStyle="label.02" flex="1" minWidth="min(200px, 100%)">
        Flows
        <styled.select
          value={activeId}
          onChange={event => onSelect(event.currentTarget.value)}
          display="block"
          width="100%"
          minHeight="36px"
          mt="space.01"
          px="space.02"
          bg="ink.background-primary"
          borderWidth={1}
          borderColor="ink.border-default"
          borderRadius="sm"
          textStyle="body.02"
        >
          {flowSections.map(section => (
            <optgroup key={section.category} label={section.label}>
              {section.options.map(option => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          ))}
        </styled.select>
      </styled.label>
      {controls && <Box alignSelf="flex-end">{controls}</Box>}
    </Flex>
  );
}
