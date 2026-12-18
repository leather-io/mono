import { Flex, Stack, styled } from 'leather-styles/jsx';

import { approvalGroupSurface } from './approval-surface.web';

const fingerprintGroupSize = 4;
const fingerprintGroupsPerLine = 4;
const noFingerprintLabel = 'Not available';
const hexCharacters = /^[0-9a-fA-F]+$/;

function toFingerprintGroups(value: string, size: number) {
  return Array.from({ length: Math.ceil(value.length / size) }, (_, index) =>
    value.slice(index * size, index * size + size)
  );
}

function toFingerprintLines(value: string) {
  return toFingerprintGroups(value, fingerprintGroupSize * fingerprintGroupsPerLine).map(line =>
    toFingerprintGroups(line, fingerprintGroupSize)
  );
}

interface ApprovalFingerprintProps {
  label: string;
  value: string;
  caption?: string;
}

export function ApprovalFingerprint({ label, value, caption }: ApprovalFingerprintProps) {
  return (
    <Stack gap="space.02" p="space.04" className={approvalGroupSurface}>
      <styled.span textStyle="caption.01" color="ink.text-subdued" overflowWrap="anywhere">
        {label}
      </styled.span>
      {hexCharacters.test(value) ? (
        <>
          <Stack gap="space.01" aria-hidden="true">
            {toFingerprintLines(value).map((groups, lineIndex) => (
              <Flex key={lineIndex} columnGap="1.5ch" rowGap="space.01" flexWrap="wrap">
                {groups.map((group, index) => (
                  <styled.span
                    key={index}
                    textStyle="address"
                    fontSize="16px"
                    letterSpacing="0.04em"
                    color={index % 2 === 0 ? 'ink.text-primary' : 'ink.text-subdued'}
                  >
                    {group}
                  </styled.span>
                ))}
              </Flex>
            ))}
          </Stack>
          <styled.span srOnly>{value.split('').join(' ')}</styled.span>
        </>
      ) : (
        <styled.span textStyle="label.02">{noFingerprintLabel}</styled.span>
      )}
      {caption && (
        <styled.span textStyle="caption.01" color="ink.text-subdued" overflowWrap="anywhere">
          {caption}
        </styled.span>
      )}
    </Stack>
  );
}
