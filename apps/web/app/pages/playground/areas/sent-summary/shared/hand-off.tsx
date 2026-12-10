import { Box, Grid } from 'leather-styles/jsx';

import {
  BasicTooltip,
  Button,
  CopyIcon,
  ExternalLinkIcon,
  IconButton,
  useClipboard,
} from '@leather.io/ui';

import { type SendScenario, openInNewTab, proposalUrl } from './fixtures';

// The hand-off to Leather Multisig (#2998): a link that opens the proposal in the
// web app in a new tab, and next to it a copy-link action for the same URL.

export const handOffLabel = 'View in Leather Multisig';
export const handOffNote =
  'Co-signers sign in Leather Multisig. Cancelling and broadcasting happen there too.';

interface HandOffProps {
  scenario: SendScenario;
  // A keeps Done as the one solid action, so the link is outline. In B the
  // hand-off is the screen's next step and takes the solid.
  variant: 'outline' | 'solid';
}

// One row: the labelled link fills the width and the copy action is the system's
// icon button beside it, its glyph on the rail (as list-row actions hang).
export function HandOff({ scenario, variant }: HandOffProps) {
  const url = proposalUrl(scenario);
  const { onCopy, hasCopied } = useClipboard(url);
  return (
    <Grid
      gridTemplateColumns="minmax(0, 1fr) auto"
      alignItems="center"
      gap="space.01"
      width="100%"
      minWidth={0}
    >
      <Button
        variant={variant}
        fullWidth
        minWidth={0}
        iconEnd={ExternalLinkIcon}
        onClick={() => openInNewTab(url)}
      >
        {handOffLabel}
      </Button>
      <Box mr="-space.02">
        <BasicTooltip label={hasCopied ? 'Copied!' : 'Copy link'} side="top" asChild>
          <IconButton icon={<CopyIcon />} aria-label="Copy link" onClick={() => void onCopy()} />
        </BasicTooltip>
      </Box>
    </Grid>
  );
}
