import {
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  cloneElement,
  useRef,
} from 'react';

import { type CssFunction, css } from 'leather-styles/css';
import { Box } from 'leather-styles/jsx';
import { token } from 'leather-styles/tokens';
import { Dialog as RadixDialog, VisuallyHidden } from 'radix-ui';

import { pxStringToNumber } from '@leather.io/utils';

import { SheetFooter } from './sheet-footer.web';

type SheetVariant = 'dialog' | 'drawer' | 'contained-drawer';

interface SheetProps {
  isShowing: boolean;
  onClose?(): void;
}
interface RadixDialogProps extends SheetProps {
  title?: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  footerProps?: Omit<ComponentProps<typeof SheetFooter>, 'children' | 'isContained'>;
  footerFade?: boolean;
  header?: ReactElement<Pick<SheetProps, 'onClose'>>;
  onGoBack?(): void;
  wrapChildren?: boolean;
  variant?: SheetVariant;
  contentMaxVh?: number;
  containedMaxHeight?: string;
  maxWidth?: string;
}

function getHeightOffset(header: ReactNode, footer: ReactNode) {
  const headerHeight = header ? pxStringToNumber(token('sizes.headerHeight')) : 0;
  const footerHeight = footer ? pxStringToNumber(token('sizes.footerHeight')) : 0;
  return headerHeight + footerHeight;
}

function getContentMaxHeight(maxHeightOffset: number, overrideVh?: number) {
  const defaultVh = window.innerWidth <= pxStringToNumber(token('sizes.popupWidth')) ? 100 : 70;
  const virtualHeight = overrideVh ? Math.max(defaultVh, overrideVh) : defaultVh;

  return `calc(${virtualHeight}vh - ${maxHeightOffset}px)`;
}

export function Sheet({
  children,
  footer,
  footerProps,
  footerFade = true,
  header,
  onClose,
  isShowing,
  wrapChildren = true,
  title,
  description,
  variant = 'dialog',
  contentMaxVh,
  containedMaxHeight = '100%',
  maxWidth,
}: RadixDialogProps) {
  const containedBackdropRef = useRef<HTMLDivElement>(null);

  if (variant === 'contained-drawer') {
    return (
      <RadixDialog.Root
        open={isShowing}
        modal={false}
        onOpenChange={open => {
          if (!open) onClose?.();
        }}
      >
        {isShowing && (
          <Box
            position="absolute"
            inset={0}
            zIndex={10}
            display="flex"
            flexDirection="column"
            justifyContent="flex-end"
          >
            <Box
              ref={containedBackdropRef}
              position="absolute"
              inset={0}
              bg="ink.background-overlay"
            />
            <RadixDialog.Content
              {...(description ? {} : { 'aria-describedby': undefined })}
              onInteractOutside={event => {
                if (event.target !== containedBackdropRef.current) event.preventDefault();
              }}
              onCloseAutoFocus={event => event.preventDefault()}
              style={{ maxHeight: containedMaxHeight }}
              className={css({
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                bg: 'ink.background-primary',
                color: 'ink.text-primary',
                borderTopRadius: 'lg',
                borderTopWidth: 1,
                borderColor: 'ink.border-default',
              })}
            >
              <VisuallyHidden.Root>
                <RadixDialog.Title>{title ?? 'Dialog'}</RadixDialog.Title>
                {description && <RadixDialog.Description>{description}</RadixDialog.Description>}
              </VisuallyHidden.Root>
              {header && cloneElement(header, { onClose })}
              {wrapChildren ? (
                <Box overflowY="auto" minHeight={0}>
                  {children}
                </Box>
              ) : (
                children
              )}
              {footer && (
                <SheetFooter isContained {...footerProps}>
                  {footer}
                </SheetFooter>
              )}
            </RadixDialog.Content>
          </Box>
        )}
      </RadixDialog.Root>
    );
  }

  const maxHeightOffset = getHeightOffset(header, footer);
  const contentMaxHeight = getContentMaxHeight(maxHeightOffset, contentMaxVh);
  const variantMap: Record<
    Exclude<SheetVariant, 'contained-drawer'>,
    Parameters<CssFunction>[0]
  > = {
    dialog: css.raw({
      top: '50%',
      transform: { base: 'translateY(-50%)', md: 'translate(-50%, -50%)' },
      height: { base: '100%', md: 'auto' },
    }),
    drawer: css.raw({
      bottom: { base: 0, md: 'unset' },
      top: { md: '50%' },
      borderTopRadius: 'lg',

      transform: { base: 'none', md: 'translate(-50%, -50%)' },
      height: { base: 'fit-content', md: 'auto' },
    }),
  };

  return (
    <RadixDialog.Root open={isShowing}>
      <RadixDialog.Portal>
        <VisuallyHidden.Root>
          <RadixDialog.Title>{title ?? 'Dialog'}</RadixDialog.Title>
          <RadixDialog.Description>{description ?? 'Dialog description'}</RadixDialog.Description>
        </VisuallyHidden.Root>
        <RadixDialog.Overlay
          className={css({
            bg: 'overlay',
            position: 'fixed',
            inset: 0,
            animation: 'fadein 150ms cubic-bezier(0.16, 1, 0.3, 1)',
            zIndex: 999,
            '&[data-state=closed]': {
              animation: 'fadeout 150ms cubic-bezier(0.16, 1, 0.3, 1)',
            },
          })}
        >
          <RadixDialog.Content
            onPointerDownOutside={onClose}
            onEscapeKeyDown={onClose}
            style={maxWidth ? { width: `min(${maxWidth}, 100vw)`, maxWidth } : undefined}
            className={css({
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              bg: 'ink.background-primary',
              color: 'ink.text-primary',
              // remove borderRadius on small to give impression of full page
              borderRadius: { base: '0', md: 'md' },
              boxShadow:
                'hsl(206 22% 7% / 35%) 0 10px 38px -10px, hsl(206 22% 7% / 20%) 0 10px 20px -15px',
              position: 'fixed',
              left: { base: 0, md: '50%' },
              right: { base: 0, md: 'auto' },
              width: { base: 'auto', md: '90vw' },
              maxWidth: { base: 'none', md: 'pageWidth' },
              maxHeight: { base: '100vh', md: '90vh' },
              '&[data-state=open]': {
                animation: { base: '', md: 'contentShow 150ms cubic-bezier(0.16, 1, 0.3, 1)' },
              },
              '&[data-state=closed]': {
                animation: { base: '', md: 'fadeout 150ms cubic-bezier(0.16, 1, 0.3, 1)' },
              },
              ...variantMap[variant],
            })}
          >
            {header && cloneElement(header, { onClose })}

            {wrapChildren ? (
              <Box
                style={{
                  height: '100%',
                  maxHeight: contentMaxHeight,
                  minHeight: 0,
                  marginBottom: footer ? 0 : token('spacing.space.04'),
                  overflowY: 'auto',
                }}
              >
                {children}
              </Box>
            ) : (
              children
            )}
            {footer && (
              <SheetFooter
                position="static"
                flexShrink={0}
                boxShadow={footerFade ? 'contentOverflowFade' : 'none'}
                {...footerProps}
              >
                {footer}
              </SheetFooter>
            )}
          </RadixDialog.Content>
        </RadixDialog.Overlay>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
