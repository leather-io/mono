import { useNavigate } from 'react-router';

import { Box, Flex, styled } from 'leather-styles/jsx';

import { Button, Callout, SkeletonLoader } from '@leather.io/ui';

import { RouteUrls } from '@shared/route-urls';

import type { HasChildren } from '@app/common/has-children';
import { getSupportMailto } from '@app/features/compliance-lockout/compliance-lockout-content';

import type { ComplianceVerdict } from './use-compliance-verdict';

const recipientRefusedCopy = {
  send: {
    title: 'Leather can’t send this',
    sentences: [
      'This recipient is restricted, so nothing was sent.',
      'Your wallet isn’t affected.',
    ],
  },
  propose: {
    title: 'Leather can’t propose this',
    sentences: [
      'This recipient is restricted, so nothing was proposed.',
      'Your wallet isn’t affected.',
    ],
  },
};

const checkUnavailableCopy = {
  title: 'Can’t complete this right now',
  body: 'Nothing was signed. Please try again in a moment.',
  lead: 'If this keeps happening, ',
  linkLabel: 'contact support',
  trail: '.',
};

const closeCta = 'Close';
const cancelCta = 'Cancel';
const tryAgainCta = 'Try again';

interface RecipientRefusedCalloutProps {
  action: keyof typeof recipientRefusedCopy;
}
export function RecipientRefusedCallout({ action }: RecipientRefusedCalloutProps) {
  const { title, sentences } = recipientRefusedCopy[action];
  return (
    <Box pt="space.02" pb="space.05" animation="fadein 240ms ease-out">
      <Callout variant="error" title={title} pl="space.02">
        {sentences.map(sentence => (
          <styled.span key={sentence} display="block">
            {sentence}
          </styled.span>
        ))}
      </Callout>
    </Box>
  );
}

export function CheckUnavailableCallout() {
  return (
    <Box pt="space.02" animation="fadein 240ms ease-out">
      <Callout variant="warning" title={checkUnavailableCopy.title} pl="space.02">
        <styled.span display="block">{checkUnavailableCopy.body}</styled.span>
        <styled.span display="block">
          {checkUnavailableCopy.lead}
          <styled.a
            href={getSupportMailto()}
            textDecorationLine="underline"
            textUnderlineOffset="2px"
          >
            {checkUnavailableCopy.linkLabel}
          </styled.a>
          {checkUnavailableCopy.trail}
        </styled.span>
      </Callout>
    </Box>
  );
}

interface SendReviewActionProps extends HasChildren {
  verdict: ComplianceVerdict;
  onCheckAgain(): void;
}
export function SendReviewAction({ verdict, onCheckAgain, children }: SendReviewActionProps) {
  const navigate = useNavigate();

  if (verdict === 'screening') {
    return <SkeletonLoader isLoading height="48px" width="100%" borderRadius="round" />;
  }
  if (verdict === 'refused') {
    return (
      <Button fullWidth variant="outline" onClick={() => void navigate(RouteUrls.Home)}>
        {closeCta}
      </Button>
    );
  }
  if (verdict === 'unavailable') {
    return (
      <Flex gap="space.04" width="100%">
        <Button flex={1} variant="outline" onClick={() => void navigate(RouteUrls.Home)}>
          {cancelCta}
        </Button>
        <Button flex={1} onClick={onCheckAgain}>
          {tryAgainCta}
        </Button>
      </Flex>
    );
  }
  return children;
}
