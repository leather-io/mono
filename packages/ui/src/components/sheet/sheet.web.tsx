import { type ComponentProps, type ReactElement, type ReactNode, cloneElement } from 'react';

import { type CssFunction, css, cx } from 'leather-styles/css';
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
  const isContained = variant === 'contained-drawer';
  const contentMaxHeight = getContentMaxHeight(getHeightOffset(header, footer), contentMaxVh);
  const fadeShadow = footerFade ? 'contentOverflowFade' : 'none';
  const footerShadow = isContained ? undefined : fadeShadow;
  const viewportWidth = maxWidth ? { width: `min(${maxWidth}, 100vw)`, maxWidth } : undefined;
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

  const panel = (
    <RadixDialog.Overlay
      className={cx(
        css({ inset: 0 }),
        isContained
          ? css({
              position: 'absolute',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              bg: 'ink.background-overlay',
              zIndex: 10,
            })
          : css({
              bg: 'overlay',
              position: 'fixed',
              animation: 'fadein 150ms cubic-bezier(0.16, 1, 0.3, 1)',
              zIndex: 999,
              '&[data-state=closed]': {
                animation: 'fadeout 150ms cubic-bezier(0.16, 1, 0.3, 1)',
              },
            })
      )}
    >
      <RadixDialog.Content
        {...(isContained && !description ? { 'aria-describedby': undefined } : {})}
        onPointerDownOutside={isContained ? undefined : onClose}
        onEscapeKeyDown={event => {
          if (isContained) event.stopPropagation();
          else onClose?.();
        }}
        onCloseAutoFocus={isContained ? event => event.preventDefault() : undefined}
        style={isContained ? { maxHeight: containedMaxHeight } : viewportWidth}
        className={cx(
          css({
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            bg: 'ink.background-primary',
            color: 'ink.text-primary',
          }),
          isContained &&
            css({ borderTopRadius: 'lg', borderTopWidth: 1, borderColor: 'ink.border-default' }),
          !isContained &&
            css({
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
            })
        )}
      >
        <VisuallyHidden.Root>
          <RadixDialog.Title asChild>
            <span>{title ?? 'Dialog'}</span>
          </RadixDialog.Title>
          {(description || !isContained) && (
            <RadixDialog.Description>{description ?? 'Dialog description'}</RadixDialog.Description>
          )}
        </VisuallyHidden.Root>
        {header && cloneElement(header, { onClose })}
        {wrapChildren ? (
          <Box
            overflowY="auto"
            style={
              isContained
                ? { minHeight: 0 }
                : {
                    height: '100%',
                    maxHeight: contentMaxHeight,
                    minHeight: 0,
                    marginBottom: footer ? 0 : token('spacing.space.04'),
                  }
            }
          >
            {children}
          </Box>
        ) : (
          children
        )}
        {footer && (
          <SheetFooter
            isContained={isContained}
            position="static"
            flexShrink={0}
            boxShadow={footerShadow}
            {...footerProps}
          >
            {footer}
          </SheetFooter>
        )}
      </RadixDialog.Content>
    </RadixDialog.Overlay>
  );

  return (
    <RadixDialog.Root
      open={isShowing}
      onOpenChange={
        isContained
          ? open => {
              if (!open) onClose?.();
            }
          : undefined
      }
    >
      {isContained ? panel : <RadixDialog.Portal>{panel}</RadixDialog.Portal>}
    </RadixDialog.Root>
  );
}
