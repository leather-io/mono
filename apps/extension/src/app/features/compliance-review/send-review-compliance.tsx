import { useNavigate } from 'react-router';

import { Box, styled } from 'leather-styles/jsx';

import { Button, Callout, SkeletonLoader } from '@leather.io/ui';

import { RouteUrls } from '@shared/route-urls';

import type { HasChildren } from '@app/common/has-children';

import type { ComplianceVerdict } from './use-compliance-verdict';

const recipientRefusedCopy = {
  title: 'Leather can’t send this',
  sentences: ['This recipient is restricted, so nothing was sent.', 'Your wallet isn’t affected.'],
};

const closeCta = 'Close';

export function RecipientRefusedCallout() {
  return (
    <Box pt="space.02" pb="space.05" animation="fadein 240ms ease-out">
      <Callout variant="error" title={recipientRefusedCopy.title} pl="space.02">
        {recipientRefusedCopy.sentences.map(sentence => (
          <styled.span key={sentence} display="block">
            {sentence}
          </styled.span>
        ))}
      </Callout>
    </Box>
  );
}

interface SendReviewActionProps extends HasChildren {
  verdict: ComplianceVerdict;
}
export function SendReviewAction({ verdict, children }: SendReviewActionProps) {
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
  return children;
}
