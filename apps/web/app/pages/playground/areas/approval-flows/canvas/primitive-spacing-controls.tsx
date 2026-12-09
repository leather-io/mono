import { Grid, Stack, styled } from 'leather-styles/jsx';

import { Button } from '@leather.io/ui';

import {
  approvalSpacingFields,
  approvalSpacingLabel,
  approvalSpacingRoles,
  defaultApprovalSpacing,
  readApprovalSpacingToken,
} from '../pattern/approval-spacing';
import { useCanvasSettings } from './canvas-settings';

export function PrimitiveSpacingControls() {
  const { approvalSpacing, update } = useCanvasSettings();
  const hasOverrides = approvalSpacingRoles.some(
    role => approvalSpacing[role] !== defaultApprovalSpacing[role]
  );
  return (
    <Stack
      as="section"
      id="approval-spacing"
      aria-labelledby="approval-spacing-title"
      gap="space.03"
      bg="ink.background-secondary"
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="lg"
      p="space.04"
    >
      <styled.h2 id="approval-spacing-title" textStyle="heading.05">
        Preview spacing
      </styled.h2>
      <styled.p textStyle="caption.01" color="ink.text-subdued">
        Adjacent cards share one gap. After a full-width callout, the gap matches the screen gutter.
        Paired swap rows use 16 px above and below each row.
      </styled.p>
      <Grid gridTemplateColumns="repeat(auto-fit, minmax(min(100%, 164px), 1fr))" gap="space.03">
        {approvalSpacingRoles.map(role => {
          const { label, options } = approvalSpacingFields[role];
          return (
            <Stack as="label" key={role} gap="space.01" minWidth={0}>
              <styled.span textStyle="label.03">{label}</styled.span>
              <styled.select
                value={approvalSpacing[role]}
                onChange={event =>
                  update({
                    approvalSpacing: {
                      ...approvalSpacing,
                      [role]: readApprovalSpacingToken(role, event.target.value),
                    },
                  })
                }
                minHeight="40px"
                width="100%"
                px="space.02"
                bg="ink.background-primary"
                color="ink.text-primary"
                borderColor="ink.border-default"
                borderWidth={1}
                borderRadius="md"
                textStyle="label.03"
              >
                {options.map(option => (
                  <option key={option} value={option}>
                    {approvalSpacingLabel(option)}
                  </option>
                ))}
              </styled.select>
            </Stack>
          );
        })}
      </Grid>
      <styled.div alignSelf="flex-start">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!hasOverrides}
          onClick={() => update({ approvalSpacing: defaultApprovalSpacing })}
        >
          Reset spacing
        </Button>
      </styled.div>
    </Stack>
  );
}
