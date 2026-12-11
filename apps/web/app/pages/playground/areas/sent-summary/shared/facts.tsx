import { Flex, HStack, styled } from 'leather-styles/jsx';

import { Badge, BasicTooltip, CopyIcon, IconButton, useClipboard } from '@leather.io/ui';
import { truncateMiddle } from '@leather.io/utils';

import { InfoLabel } from '../../../shared/recipes/inline-info';
import { ReviewRow } from '../../../shared/recipes/review-sheet';
import { type SendScenario, sponsoredFeeTooltip } from './fixtures';

// Fact rows the concepts add to the review-sheet recipe's ReviewRow. Both keep
// its label and value columns (body.02 secondary label, label.02 value).

interface CopyRowProps {
  label: string;
  // A transaction ID or proposal ID.
  id: string;
  // `full` shows the whole ID in the address style, to be matched character by
  // character elsewhere; otherwise it is shortened and set like any row value.
  full?: boolean;
  copyLabel: string;
}

// A value with its copy action (i-need-to.md "Let someone copy a value"). The
// 40px button hangs 12px into the gutter so its 16px glyph lands on the rail,
// as list-row actions do. Copy always takes the original, untruncated ID.
export function CopyRow({ label, id, full = false, copyLabel }: CopyRowProps) {
  const { onCopy, hasCopied } = useClipboard(id);
  return (
    <Flex justifyContent="space-between" alignItems="flex-start" gap="space.04" minWidth={0}>
      <InfoLabel label={label} />
      <Flex alignItems="flex-start" gap="space.00" minWidth={0} mt="-space.02" mr="-space.03">
        <styled.span
          textStyle={full ? 'address' : 'label.02'}
          color="ink.text-primary"
          textAlign="right"
          overflowWrap="anywhere"
          maxWidth={full ? '20ch' : undefined}
          pt={full ? 'space.02' : '10px'}
        >
          {full ? id : truncateMiddle(id, 6)}
        </styled.span>
        <BasicTooltip label={hasCopied ? 'Copied!' : copyLabel} side="top" asChild>
          <IconButton
            icon={<CopyIcon variant="small" />}
            aria-label={copyLabel}
            onClick={() => void onCopy()}
          />
        </BasicTooltip>
      </Flex>
    </Flex>
  );
}

// The Fee row. A sponsored sBTC send keeps the Review's marker beside the label:
// the "Sponsored" badge and its tooltip from
// apps/extension/src/app/components/fees-row/components/sponsored-fee-badge.tsx,
// as send-form-confirmation.layout.tsx places it (titleAdditionalElement).
export function FeeRow({ scenario }: { scenario: SendScenario }) {
  if (!scenario.sponsored)
    return <ReviewRow label="Fee" value={scenario.fee} caption={scenario.feeRate} />;
  return (
    <Flex justifyContent="space-between" alignItems="flex-start" gap="space.04" minWidth={0}>
      <HStack gap="space.02">
        <InfoLabel label="Fee" />
        <BasicTooltip label={sponsoredFeeTooltip} side="bottom">
          <Badge label="Sponsored" variant="info" outlined />
        </BasicTooltip>
      </HStack>
      <styled.span textStyle="label.02" color="ink.text-primary" textAlign="right">
        {scenario.fee}
      </styled.span>
    </Flex>
  );
}
