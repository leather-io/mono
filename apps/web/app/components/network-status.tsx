import { type HTMLStyledProps, styled } from 'leather-styles/jsx';

import { GlobeIcon } from '@leather.io/ui';

interface NetworkStatusProps {
  connected: boolean;
  label?: string;
}

export function NetworkStatus({ connected, label }: NetworkStatusProps) {
  return (
    <styled.span display="inline-flex" alignItems="center" gap="space.02">
      <styled.span
        position="relative"
        display="inline-flex"
        role="img"
        aria-label={connected ? 'Connected' : 'Disconnected'}
      >
        <GlobeIcon variant="small" aria-hidden="true" />
        <styled.span
          position="absolute"
          right="-3px"
          bottom="-2px"
          width="9px"
          height="9px"
          borderRadius="round"
          borderWidth="2px"
          borderStyle="solid"
          borderColor="ink.background-primary"
          bg={connected ? 'green.action-primary-default' : 'ink.border-default'}
        />
      </styled.span>
      {label && <styled.span>{label}</styled.span>}
    </styled.span>
  );
}

interface TestnetNetworkBadgeProps extends HTMLStyledProps<'span'> {
  connected: boolean;
  label: string;
}

export function TestnetNetworkBadge({ connected, label, ...props }: TestnetNetworkBadgeProps) {
  return (
    <styled.span
      display="inline-flex"
      alignItems="center"
      flexShrink={0}
      textStyle="label.02"
      whiteSpace="nowrap"
      height="36px"
      px="space.03"
      borderWidth="1px"
      borderStyle="solid"
      borderRadius="round"
      borderColor="yellow.border"
      bg="yellow.background-primary"
      color="yellow.text-primary"
      {...props}
    >
      <NetworkStatus connected={connected} label={label} />
    </styled.span>
  );
}
