import { useState } from 'react';

import { Box, Flex, Grid, Stack, styled } from 'leather-styles/jsx';

import { Button, FeeSpeedIcon } from '@leather.io/ui';

import { FeePoseIcon } from './fee-pose-icon';
import styles from './primitive-fee-motion-example.module.css';

interface FeeOption {
  speed: 'slow' | 'standard' | 'fast';
  label: string;
  estimate: string;
  fee: string;
}

const feeOptions: FeeOption[] = [
  { speed: 'slow', label: 'Slow', estimate: 'About 60 min', fee: '600 sats' },
  { speed: 'standard', label: 'Standard', estimate: 'About 30 min', fee: '1,200 sats' },
  { speed: 'fast', label: 'Fast', estimate: 'About 10 min', fee: '2,400 sats' },
];

export function ApprovalFeeMotionExample() {
  const [isPlaying, setPlaying] = useState(false);

  return (
    <Stack
      as="section"
      id="fee-icon-motion"
      aria-labelledby="fee-icon-motion-title"
      scrollMarginTop="space.09"
      gap="space.04"
    >
      <Flex alignItems="center" justifyContent="space-between" flexWrap="wrap" gap="space.03">
        <Stack gap="space.01">
          <styled.h2 id="fee-icon-motion-title" textStyle="heading.04">
            Fee icon motion study
          </styled.h2>
          <styled.p textStyle="caption.01" color="ink.text-subdued">
            Example Bitcoin network fees
          </styled.p>
        </Stack>
        <Box className={styles.playback}>
          <Button variant="outline" size="sm" onClick={() => setPlaying(playing => !playing)}>
            {isPlaying ? 'Pause motion' : 'Play motion'}
          </Button>
        </Box>
      </Flex>
      <Grid
        columns={{ base: 1, sm: 3 }}
        gap="space.03"
        className={isPlaying ? styles.playing : undefined}
      >
        {feeOptions.map(({ speed, label, estimate, fee }) => (
          <Flex
            key={speed}
            alignItems="center"
            gap="space.03"
            p="space.03"
            minWidth="0"
            borderWidth={1}
            borderColor="ink.border-default"
            borderRadius="lg"
          >
            <Flex
              aria-hidden="true"
              alignItems="center"
              justifyContent="center"
              flexShrink={0}
              width="60px"
              height="54px"
              overflow="hidden"
              borderRadius="md"
              bg="ink.component-background-default"
            >
              <Box className={speed === 'slow' ? styles.snail : undefined} data-speed={speed}>
                {speed === 'slow' ? (
                  <FeeSpeedIcon speed={speed} />
                ) : (
                  <FeePoseIcon speed={speed} playing={isPlaying} />
                )}
              </Box>
            </Flex>
            <Stack gap="space.01">
              <styled.span textStyle="label.02">{label}</styled.span>
              <styled.span textStyle="caption.01" color="ink.text-subdued">
                {estimate}
              </styled.span>
              <styled.span textStyle="label.03">{fee}</styled.span>
            </Stack>
          </Flex>
        ))}
      </Grid>
    </Stack>
  );
}
