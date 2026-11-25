import type { ReactNode } from 'react';

import { Flex, Stack, styled } from 'leather-styles/jsx';

import { Button, CheckmarkCircleIcon, ErrorTriangleIcon, Spinner } from '@leather.io/ui';

import motion from '../pattern/approval-motion.module.css';

interface JourneySubmissionFeedbackProps {
  label: string;
  detail: string;
  tone?: 'success' | 'waiting' | 'warning';
  inline?: boolean;
  onViewActivity?(): void;
  progress?: ReactNode;
}

const feedbackIcons = {
  success: <CheckmarkCircleIcon variant="medium" color="green.action-primary-default" />,
  waiting: <Spinner size="24px" />,
  warning: <ErrorTriangleIcon variant="medium" color="yellow.action-primary-default" />,
};

export function JourneySubmissionFeedback({
  label,
  detail,
  tone = 'success',
  inline = false,
  onViewActivity,
  progress,
}: JourneySubmissionFeedbackProps) {
  return (
    <Flex
      position="absolute"
      top={inline ? undefined : '0'}
      right="0"
      bottom="0"
      left="0"
      zIndex="1"
      direction="column"
      bg="ink.background-primary"
      borderTopWidth={inline ? 1 : undefined}
      borderColor="ink.border-default"
      overflowY="auto"
      p={inline ? 'space.04' : 'space.06'}
    >
      <Stack
        alignItems={inline ? 'stretch' : 'center'}
        gap="space.05"
        margin={inline ? undefined : 'auto'}
        textAlign={inline ? 'left' : 'center'}
      >
        <Flex
          role="status"
          direction={inline ? 'row' : 'column'}
          alignItems="center"
          gap="space.03"
        >
          <Flex key={tone} className={motion.feedbackIcon} flexShrink={0} alignItems="center">
            {feedbackIcons[tone]}
          </Flex>
          <Stack gap="space.02">
            <styled.h2 textStyle={inline ? 'label.02' : 'heading.04'}>{label}</styled.h2>
            <styled.p textStyle="body.02" color="ink.text-subdued">
              {detail}
            </styled.p>
          </Stack>
        </Flex>
        {progress}
        {onViewActivity && <Button onClick={onViewActivity}>View activity</Button>}
      </Stack>
    </Flex>
  );
}
