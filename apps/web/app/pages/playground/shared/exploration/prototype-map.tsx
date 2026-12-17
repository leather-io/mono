import { Flex, Stack, styled } from 'leather-styles/jsx';

import { ChevronRightIcon } from '@leather.io/ui';

import { type PrototypeFlow, modeHref } from './exploration-modes';

interface PrototypeMapProps {
  flows: PrototypeFlow[];
  current: string;
  step: number;
  search: string;
}

function revealStep(element: HTMLAnchorElement | null) {
  element?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}

export function PrototypeMap({ flows, current, step, search }: PrototypeMapProps) {
  return (
    <Stack
      gap="space.06"
      flex="1"
      minHeight="0"
      overflow="auto"
      width="100%"
      p="space.04"
      data-prototype-map
    >
      {flows
        .filter(flow => flow.steps.length > 1)
        .map(flow => (
          <Stack key={flow.id} minWidth="max-content" gap="space.03" alignItems="start">
            <Stack gap="space.01" position="sticky" left="0">
              <styled.h3 textStyle="label.02" color="ink.text-primary">
                {flow.label}
              </styled.h3>
              <styled.p textStyle="caption.01" color="ink.text-secondary">
                {flow.description}
              </styled.p>
            </Stack>
            <styled.ol display="flex" gap="space.02" width="max-content">
              {flow.steps.map((entry, index) => {
                const selected = current === flow.id && step === index;
                return (
                  <Flex
                    as="li"
                    key={index}
                    alignItems="center"
                    gap="space.02"
                    color="ink.text-subdued"
                  >
                    {index > 0 ? <ChevronRightIcon variant="small" /> : null}
                    <styled.a
                      ref={selected ? revealStep : undefined}
                      aria-current={selected ? 'step' : undefined}
                      href={modeHref(search, {
                        mode: 'prototype',
                        flow: flow.id,
                        step: String(index),
                        map: null,
                      })}
                      display="flex"
                      flexDirection="column"
                      gap="space.02"
                      alignSelf="stretch"
                      width="144px"
                      p="space.03"
                      borderRadius="md"
                      borderWidth={1}
                      borderColor={selected ? 'ink.action-primary-default' : 'ink.border-default'}
                      bg={selected ? 'ink.action-primary-default' : 'ink.background-primary'}
                      color={selected ? 'ink.background-primary' : 'ink.text-primary'}
                      _hover={{ borderColor: 'ink.action-primary-default' }}
                      _focusVisible={{ outline: 'focus', outlineOffset: '2px' }}
                    >
                      <styled.span textStyle="caption.02">
                        Step {index + 1}
                        {entry.auto ? ' · Auto' : ''}
                      </styled.span>
                      <styled.span textStyle="label.03">{entry.label}</styled.span>
                    </styled.a>
                  </Flex>
                );
              })}
            </styled.ol>
          </Stack>
        ))}
    </Stack>
  );
}
