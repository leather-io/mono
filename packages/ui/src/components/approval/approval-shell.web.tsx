import {
  type ReactNode,
  type RefObject,
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { css } from 'leather-styles/css';
import { Box, styled } from 'leather-styles/jsx';

import { hasVisibleCharacter } from './approval-format.web';
import { ApprovalLaunchStateProvider } from './approval-launch-state.web';
import { useApprovalOptions } from './approval-options.web';
import {
  approvalContentInsetStyle,
  approvalScreenInsetStyle,
  approvalSpacingValue,
} from './approval-spacing.web';
import { ApprovalTrayHostProvider, useApprovalTrayGate } from './approval-tray-host.web';

interface ApprovalShellParts {
  reasonRef?: RefObject<HTMLDivElement | null>;
  isCovered?: boolean;
  hasScroller?: boolean;
}

const ApprovalShellContext = createContext<ApprovalShellParts>({});

export function useApprovalShellParts() {
  return useContext(ApprovalShellContext);
}

const trayParts: ApprovalShellParts = { hasScroller: true };

interface ApprovalTrayBoundaryProps {
  children: ReactNode;
}

export function ApprovalTrayBoundary({ children }: ApprovalTrayBoundaryProps) {
  return (
    <ApprovalShellContext.Provider value={trayParts}>
      <ApprovalLaunchStateProvider isLaunching={false}>{children}</ApprovalLaunchStateProvider>
    </ApprovalShellContext.Provider>
  );
}

export const approvalVisibleScrollbar = css({
  '&::-webkit-scrollbar': { width: '8px' },
  '&::-webkit-scrollbar-thumb': { bg: 'ink.text-subdued', borderRadius: 'round' },
});
const bodyFloorPx = 160;
const pinnedRows = `auto minmax(${bodyFloorPx}px, 1fr) auto`;
const pageRows = 'auto max-content auto';
const pinnedBodyStyle = { minHeight: 0 };
const pageBodyStyle = { minHeight: `${bodyFloorPx}px` };
const shellSelector = '[data-approval-shell]';
const bodyLabel = 'Request details';
const noTitleLabel = 'Review this request';
const titleInset = { ...approvalContentInsetStyle, paddingBottom: approvalSpacingValue('inset') };

function isFocusInsideShell() {
  const active = document.activeElement;
  return active !== null && active.closest(shellSelector) !== null;
}

interface ShellFlip {
  scrollTop: number;
  hadBodyFocus: boolean;
}

interface ShellMode {
  isPage: boolean;
  heldAtSize?: string;
  flip?: ShellFlip;
}

interface ShellBoxes {
  shell: HTMLElement;
  body: HTMLElement;
  headerBox: HTMLElement;
  footerBox: HTMLElement;
}

function pickShellMode(mode: ShellMode, { shell, body, headerBox, footerBox }: ShellBoxes) {
  const isTooTall =
    headerBox.offsetHeight + bodyFloorPx + footerBox.offsetHeight > shell.clientHeight;
  const size = `${shell.offsetWidth}x${shell.offsetHeight}`;
  if (isTooTall === mode.isPage) return { isPage: mode.isPage, flip: mode.flip };
  if (mode.heldAtSize === size) return mode;
  const scroller = mode.isPage ? shell : body;
  const flip = { scrollTop: scroller.scrollTop, hadBodyFocus: document.activeElement === body };
  return { isPage: isTooTall, heldAtSize: size, flip };
}

function restoreView(flip: ShellFlip, isPage: boolean, { shell, body }: ShellBoxes) {
  const scroller = isPage ? shell : body;
  const title = body.querySelector('h1');
  scroller.scrollTop = flip.scrollTop;
  if (isPage && flip.hadBodyFocus) title?.focus({ preventScroll: true });
  const active = document.activeElement;
  if (active === null || active === title || active === body || !shell.contains(active)) return;
  active.scrollIntoView({ block: 'nearest' });
}

interface ApprovalShellProps {
  title: string;
  header: ReactNode;
  footer: ReactNode;
  overlay?: ReactNode;
  isLaunching?: boolean;
  children: ReactNode;
}

export function ApprovalShell({
  title,
  header,
  footer,
  overlay,
  isLaunching = false,
  children,
}: ApprovalShellProps) {
  const { isSolo } = useApprovalOptions();
  const { isCovered, host, handlers, setElement } = useApprovalTrayGate();
  const isSoloOnMount = useRef(isSolo);
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const reasonRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const mode = useRef<ShellMode>({ isPage: false });
  const [isPage, setIsPage] = useState(false);
  const parts = useMemo(() => ({ reasonRef, isCovered, hasScroller: true }), [isCovered]);

  useLayoutEffect(() => {
    const shell = shellRef.current;
    const body = bodyRef.current;
    const headerBox = headerRef.current;
    const footerBox = footerRef.current;
    if (!shell || !body || !headerBox || !footerBox) return undefined;
    const observer = new ResizeObserver(() => {
      mode.current = pickShellMode(mode.current, { shell, body, headerBox, footerBox });
      setIsPage(mode.current.isPage);
    });
    observer.observe(shell);
    observer.observe(headerBox);
    observer.observe(footerBox);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const shell = shellRef.current;
    const body = bodyRef.current;
    const headerBox = headerRef.current;
    const footerBox = footerRef.current;
    if (!shell || !body || !headerBox || !footerBox) return;
    const boxes = { shell, body, headerBox, footerBox };
    const { flip, heldAtSize } = mode.current;
    mode.current = { isPage: mode.current.isPage, heldAtSize };
    if (flip) restoreView(flip, isPage, boxes);
    mode.current = pickShellMode(mode.current, boxes);
    setIsPage(mode.current.isPage);
  }, [isPage]);

  useEffect(() => {
    if (!isSoloOnMount.current || isFocusInsideShell()) return;
    const target = reasonRef.current ?? titleRef.current;
    target?.focus({ preventScroll: true });
  }, []);

  return (
    <Box
      ref={setElement}
      position="relative"
      height="100%"
      minHeight="0"
      style={approvalScreenInsetStyle}
      {...handlers}
    >
      <ApprovalTrayHostProvider value={host}>
        <ApprovalShellContext.Provider value={parts}>
          <ApprovalLaunchStateProvider isLaunching={isLaunching || isCovered}>
            <styled.section
              ref={shellRef}
              data-approval-shell=""
              inert={isCovered}
              aria-labelledby={titleId}
              display="grid"
              gridTemplateColumns="minmax(0, 1fr)"
              height="100%"
              overflowY="auto"
              bg="ink.background-primary"
              color="ink.text-primary"
              className={approvalVisibleScrollbar}
              style={{
                ...approvalScreenInsetStyle,
                gridTemplateRows: isPage ? pageRows : pinnedRows,
              }}
            >
              <Box ref={headerRef} gridRow="1" minWidth={0}>
                {header}
              </Box>
              <Box
                ref={bodyRef}
                gridRow="2"
                minWidth={0}
                overflowY={isPage ? 'visible' : 'auto'}
                style={isPage ? pageBodyStyle : pinnedBodyStyle}
                pb="space.06"
                scrollPaddingBottom="space.06"
                role="group"
                aria-label={bodyLabel}
                className={approvalVisibleScrollbar}
                tabIndex={isPage ? undefined : 0}
                outline="none"
                _focusVisible={{
                  outline: '2px solid {colors.blue.action-primary-default}',
                  outlineOffset: '-2px',
                }}
              >
                <Box style={titleInset}>
                  <styled.h1
                    id={titleId}
                    ref={titleRef}
                    tabIndex={-1}
                    outline="none"
                    textStyle="heading.03"
                    textWrap="balance"
                    overflowWrap="anywhere"
                    _focusVisible={{
                      outline: '2px solid {colors.blue.action-primary-default}',
                      outlineOffset: '-2px',
                    }}
                  >
                    {hasVisibleCharacter(title) ? title : noTitleLabel}
                  </styled.h1>
                </Box>
                {children}
              </Box>
              <Box ref={footerRef} gridRow="3" minWidth={0}>
                {footer}
              </Box>
            </styled.section>
          </ApprovalLaunchStateProvider>
        </ApprovalShellContext.Provider>
        {overlay}
      </ApprovalTrayHostProvider>
    </Box>
  );
}
