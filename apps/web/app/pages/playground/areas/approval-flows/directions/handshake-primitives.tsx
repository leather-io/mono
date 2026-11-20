import { type ComponentProps, type ReactNode, cloneElement, isValidElement } from 'react';

import { css, cx } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { AddressDisplayer, type AddressDisplayerProps, CopyIcon, Flag } from '@leather.io/ui';

import {
  ApprovalInteractionIndicator,
  type ApprovalPresentation,
} from '../pattern/approval-interaction-indicator';
import { approvalSpacingValue } from '../pattern/approval-spacing';
import { tactilePress } from './tactile-motion';

export const handshakeInteractiveSurface = css({
  bg: 'ink.background-secondary',
  borderWidth: 1,
  borderColor: 'ink.border-default',
  borderRadius: 'md',
  cursor: 'pointer',
  _hover: {
    backgroundImage:
      'linear-gradient(token(colors.ink.component-background-hover), token(colors.ink.component-background-hover))',
  },
  _active: {
    backgroundImage:
      'linear-gradient(token(colors.ink.component-background-pressed), token(colors.ink.component-background-pressed))',
  },
});

export const handshakeOutline = css({
  bg: 'ink.background-primary',
  borderWidth: 1,
  borderColor: 'ink.border-default',
  borderRadius: 'md',
});

export const handshakeFilledRow = cx(handshakeInteractiveSurface, tactilePress);

export function HandshakeLabeledRow({ style, ...props }: ComponentProps<typeof Stack>) {
  return (
    <Stack
      minWidth={0}
      {...props}
      style={{
        rowGap: `var(--approval-label-value-gap, ${approvalSpacingValue('standalone')})`,
        ...style,
      }}
    />
  );
}

interface HandshakeLabelRowProps {
  label: ReactNode;
  icon?: ReactNode;
  trailing?: ReactNode;
}

export function HandshakeLabelRow({ label, icon, trailing }: HandshakeLabelRowProps) {
  return (
    <Flex
      alignItems="center"
      justifyContent="space-between"
      gap="space.03"
      minWidth={0}
      css={{ '& [data-approval-action-cue]': { minHeight: '0' } }}
    >
      <styled.span
        display="inline-flex"
        alignItems="center"
        alignSelf="flex-end"
        gap="space.01"
        textStyle="label.03"
        color="ink.text-subdued"
        minWidth={0}
      >
        {icon && (
          <styled.span display="inline-flex" flexShrink={0} lineHeight={0} aria-hidden>
            {icon}
          </styled.span>
        )}
        {label}
      </styled.span>
      {trailing && (
        <styled.span
          display="inline-flex"
          alignItems="center"
          textStyle="label.03"
          color="ink.text-subdued"
          flexShrink={0}
        >
          {trailing}
        </styled.span>
      )}
    </Flex>
  );
}

interface HandshakeValueRowProps {
  icon?: ReactNode;
  children: ReactNode;
}

export function HandshakeValueRow({ icon, children }: HandshakeValueRowProps) {
  if (!icon)
    return (
      <Box minHeight="36px" minWidth={0}>
        {children}
      </Box>
    );

  return (
    <Flag
      align="top"
      width="100%"
      minWidth={0}
      img={
        <Flex
          width="32px"
          minHeight="36px"
          flexShrink={0}
          alignItems="center"
          justifyContent="center"
          lineHeight={0}
        >
          {icon}
        </Flex>
      }
    >
      <Box minHeight="36px" alignContent="center">
        {children}
      </Box>
    </Flag>
  );
}

interface HandshakeTileProps {
  shape?: 'round' | 'square';
  children: ReactNode;
}

export function HandshakeTile({ shape = 'round', children }: HandshakeTileProps) {
  return (
    <Flex
      width="32px"
      height="32px"
      flexShrink={0}
      alignItems="center"
      justifyContent="center"
      borderRadius={shape === 'round' ? 'round' : 'sm'}
      borderWidth={1}
      borderColor="ink.border-default"
      bg="ink.background-primary"
      lineHeight={0}
      aria-hidden
    >
      {children}
    </Flex>
  );
}

interface HandshakeActionCueProps {
  label: string;
  kind?: ApprovalPresentation | 'copy';
}

export function HandshakeActionCue({ label, kind = 'view' }: HandshakeActionCueProps) {
  return (
    <styled.span
      display="inline-flex"
      alignItems="center"
      gap="space.01"
      minHeight="28px"
      textStyle="label.03"
      color="ink.text-primary"
      flexShrink={0}
      whiteSpace="nowrap"
      data-approval-action-cue
    >
      {kind === 'copy' && <CopyIcon variant="small" />}
      {label}
      {kind !== 'copy' && <ApprovalInteractionIndicator presentation={kind} />}
    </styled.span>
  );
}

interface HandshakeAddressProps {
  children: ReactNode;
}

export function HandshakeAddress({ children }: HandshakeAddressProps) {
  if (isValidElement<AddressDisplayerProps>(children) && children.type === AddressDisplayer) {
    return cloneElement(children, { textStyle: 'code' });
  }
  return children;
}
