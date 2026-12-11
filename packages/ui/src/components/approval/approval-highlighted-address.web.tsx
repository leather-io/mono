import { Flex, styled } from 'leather-styles/jsx';

import { isPrintableAscii } from './approval-format.web';

const highlightGroupSize = 4;

interface HighlightGroup {
  offset: number;
  text: string;
}

function toHighlightGroups(value: string): HighlightGroup[] {
  return Array.from({ length: Math.ceil(value.length / highlightGroupSize) }, (_, index) => {
    const offset = index * highlightGroupSize;
    return { offset, text: value.slice(offset, offset + highlightGroupSize) };
  });
}

export function readHighlightedCharacters(address: string, start: number, length: number) {
  if (!isPrintableAscii(address)) return undefined;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(length)) return undefined;
  if (start < 0 || length < 1 || start + length > address.length) return undefined;
  return address.slice(start, start + length);
}

interface ApprovalHighlightedAddressProps {
  address: string;
  start: number;
  highlighted: string;
}

export function ApprovalHighlightedAddress({
  address,
  start,
  highlighted,
}: ApprovalHighlightedAddressProps) {
  const end = start + highlighted.length;
  return (
    <>
      <Flex direction="row" columnGap="1ch" rowGap="0" flexWrap="wrap" aria-hidden="true">
        {toHighlightGroups(address).map((group, groupIndex) => (
          <styled.span
            key={groupIndex}
            display="inline-flex"
            textStyle="address"
            color={groupIndex % 2 === 0 ? 'ink.text-primary' : 'ink.text-subdued'}
          >
            {group.text.split('').map((char, index) => {
              const position = group.offset + index;
              const isTarget = position >= start && position < end;
              return (
                <styled.span
                  key={index}
                  color={isTarget ? 'ink.text-primary' : undefined}
                  bg={isTarget ? 'yellow.background-secondary' : undefined}
                  borderBottomWidth={isTarget ? 2 : 0}
                  borderColor="yellow.action-primary-default"
                  fontWeight={isTarget ? 600 : undefined}
                >
                  {char}
                </styled.span>
              );
            })}
          </styled.span>
        ))}
      </Flex>
      <styled.span srOnly>
        {`${address}. Characters ${start + 1} to ${end} are highlighted: ${highlighted.split('').join(' ')}`}
      </styled.span>
    </>
  );
}
