import { Flex, type FlexProps } from 'leather-styles/jsx';

interface SheetFooterProps extends FlexProps {
  children: React.ReactNode;
  isContained?: boolean;
}

export function SheetFooter({ children, isContained, ...props }: SheetFooterProps) {
  return (
    <Flex
      gap="space.05"
      p="space.05"
      bottom={0}
      width="100%"
      zIndex={1}
      minHeight={isContained ? undefined : 'footerHeight'}
      flexShrink={isContained ? 0 : undefined}
      position={isContained ? 'static' : 'fixed'}
      borderBottomRadius="md"
      bg="ink.background-primary"
      boxShadow={isContained ? undefined : 'contentOverflowFade'}
      {...props}
    >
      {children}
    </Flex>
  );
}
