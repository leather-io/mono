import { Box, Stack, styled } from 'leather-styles/jsx';

import type { ScreenProps } from '../../../shared/exploration/exploration-config';
import { HelperText } from '../../../shared/recipes/inline-info';
import { FramePage } from '../../../shared/recipes/tab-page';
import { type ErrorId, type ErrorScenario, errors } from './fixtures';

// One error layout for BTC, Stacks and propose, shared by variants a and b. An
// error happens before any transaction exists, so neither concept has a summary
// or details to show for it.
//
// What changes from today (see ../variants/today/today-layout.tsx): every error
// is a page with a header and a close, the title says what happened in the
// shipped words, the raw response is secondary detail, and the footer has a way
// out. Today BTC is a page with no header and no buttons, and Stacks is a sheet
// whose only action is Close.

interface ErrorCopy {
  header: string;
  title: string;
  body: string;
  note?: string;
}

function copyFor(error: ErrorScenario): ErrorCopy {
  if (error.mode === 'unknown')
    return {
      header: 'Status unknown',
      // Shipped copy, components/broadcast-error-dialog/broadcast-error-dialog.tsx L57-61.
      title: 'Transaction status unknown',
      body: 'Your transaction may have been sent. Check your activity before trying again.',
    };
  if (error.mode === 'propose')
    return {
      header: 'Not submitted',
      title: 'Unable to propose transaction',
      body: 'Your proposal was not submitted.',
    };
  return {
    header: 'Not sent',
    title: 'Unable to broadcast transaction',
    body: 'Your transaction was not sent.',
    note:
      error.chain === 'bitcoin'
        ? 'This transaction was signed when you chose the fee. Going back to review tries the same signed transaction again.'
        : undefined,
  };
}

function ErrorPage({ frame, onNavigate, error }: ScreenProps & { error: ErrorScenario }) {
  const copy = copyFor(error);
  function toActivity() {
    onNavigate?.('activity');
  }
  function toReview() {
    onNavigate?.('review');
  }
  return (
    <FramePage
      frame={frame}
      title={copy.header}
      onClose={toActivity}
      actions={
        error.mode === 'unknown'
          ? { primary: { label: 'View activity', onClick: toActivity } }
          : {
              secondary: { label: 'Close', onClick: toActivity },
              // Returns to the `review` screen.
              primary: { label: 'Back to review', onClick: toReview },
            }
      }
    >
      <Stack gap="space.03" alignItems="center" textAlign="center" pt="space.05">
        <styled.img
          src="/multisig/illustrations/generic-error.png"
          width="106px"
          height="72px"
          alt=""
        />
        <styled.h2 textStyle="heading.05" color="ink.text-primary" mt="space.03">
          {copy.title}
        </styled.h2>
        <styled.p textStyle="body.02" color="ink.text-secondary" maxWidth="34ch">
          {copy.body}
        </styled.p>
      </Stack>
      {error.raw ? (
        <Stack gap="space.02">
          <styled.h3 textStyle="label.02" color="ink.text-secondary">
            Details
          </styled.h3>
          <Box
            bg="ink.component-background-default"
            borderRadius="sm"
            p="space.04"
            textStyle="code"
            color="ink.text-primary"
            wordBreak="break-all"
          >
            {error.raw}
          </Box>
        </Stack>
      ) : null}
      {copy.note ? <HelperText>{copy.note}</HelperText> : null}
    </FramePage>
  );
}

export function errorScreen(id: ErrorId) {
  return function ErrorScreen(props: ScreenProps) {
    return <ErrorPage {...props} error={errors[id]} />;
  };
}
