import { type ReactNode, useLayoutEffect, useRef } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { CheckmarkCircleIcon, CheckmarkIcon, ErrorTriangleIcon, Spinner } from '@leather.io/ui';

import { AccountAvatar, RequesterIcon } from '../pattern/approval-identity';
import motion from '../pattern/approval-motion.module.css';
import type { ApprovalAccount } from '../pattern/approval-types';

interface JourneySubmissionFeedbackProps {
  label: string;
  detail: string;
  tone?: 'success' | 'waiting' | 'warning';
  inline?: boolean;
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
      </Stack>
    </Flex>
  );
}

interface JourneyConnectionFeedbackProps {
  origin: string;
  account: ApprovalAccount;
}

function moveConnectionIcon(icon: HTMLElement, source: Element, landingX: number, bend: number) {
  const start = source.getBoundingClientRect();
  const end = icon.getBoundingClientRect();
  const dx = start.left + start.width / 2 - end.left - end.width / 2;
  const dy = start.top + start.height / 2 - end.top - end.height / 2;
  const startScale = start.width / end.width;
  const frames = Array.from({ length: 31 }, (_, index) => {
    const t = index / 30;
    const arc = 4 * t * (1 - t) * bend;
    const x = dx * (1 - t) + landingX * t + arc;
    const y = dy * (1 - t) - arc * 0.35;
    const scale = startScale + (1 - startScale) * t;
    return {
      transform: `translate(${x}px, ${y}px) scale(${scale})`,
      opacity: 1,
    };
  });
  const travel = icon.animate(frames, {
    duration: 680,
    easing: 'cubic-bezier(0.77, 0, 0.175, 1)',
    fill: 'both',
  });
  const merge = icon.animate(
    [
      { transform: `translateX(${landingX}px) scale(1)` },
      { offset: 0.3, transform: `translateX(${landingX * 1.06}px) scale(1.055, 0.96)` },
      { offset: 0.8, transform: `translateX(${landingX * 0.18}px) scale(0.94, 1.045)` },
      { transform: 'translateX(0) scale(1)' },
    ],
    { delay: 860, duration: 300, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'forwards' }
  );
  return [travel, merge];
}

export function JourneyConnectionFeedback({ origin, account }: JourneyConnectionFeedbackProps) {
  const overlay = useRef<HTMLDivElement>(null);
  const site = useRef<HTMLDivElement>(null);
  const signer = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pair = overlay.current?.parentElement?.querySelector(
      '[data-approval-zone="requester"] [data-approval-pair]'
    );
    const sourceSite = pair?.firstElementChild;
    const sourceSigner = pair?.lastElementChild?.firstElementChild;
    if (!sourceSite || !sourceSigner || !site.current || !signer.current) return;
    const flights = [
      ...moveConnectionIcon(site.current, sourceSite, -28, -12),
      ...moveConnectionIcon(signer.current, sourceSigner, 28, 24),
    ];
    return () => flights.forEach(flight => flight.cancel());
  }, []);

  return (
    <Flex
      ref={overlay}
      position="absolute"
      inset="0"
      height="100%"
      alignItems="center"
      justifyContent="center"
      role="status"
    >
      <styled.span srOnly>Wallet connected</styled.span>
      <Box className={motion.connectionMark} aria-hidden>
        <Box ref={site} className={motion.connectionIcon}>
          <RequesterIcon origin={origin} size={48} />
        </Box>
        <Box ref={signer} className={motion.connectionIcon}>
          <AccountAvatar account={account} size="xl" hasTile />
        </Box>
        <Flex
          className={motion.connectedDisc}
          borderRadius="round"
          bg="ink.action-primary-default"
          color="ink.background-primary"
          alignItems="center"
          justifyContent="center"
        >
          <Box className={motion.connectedCheck} lineHeight={0}>
            <CheckmarkIcon color="ink.background-primary" width="40px" height="40px" />
          </Box>
        </Flex>
      </Box>
    </Flex>
  );
}
