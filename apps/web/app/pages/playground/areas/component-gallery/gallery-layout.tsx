import { type ReactNode } from 'react';

import { Box, styled } from 'leather-styles/jsx';

export function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <Box mb="space.11">
      <styled.h2
        textStyle="heading.05"
        mb="space.01"
        pb="space.02"
        borderBottomWidth="1px"
        borderBottomStyle="solid"
        borderBottomColor="ink.border-default"
      >
        {title}
      </styled.h2>
      {note && (
        <styled.p textStyle="caption.01" color="ink.text-subdued" mb="space.05">
          {note}
        </styled.p>
      )}
      <Box mt="space.05">{children}</Box>
    </Box>
  );
}

export function Slot({
  label,
  width,
  children,
}: {
  label: string;
  width?: string;
  children: ReactNode;
}) {
  return (
    <Box style={{ width: width ?? '420px' }} maxWidth="100%">
      <styled.div textStyle="caption.01" color="ink.text-subdued" mb="space.02">
        {label}
      </styled.div>
      {children}
    </Box>
  );
}
