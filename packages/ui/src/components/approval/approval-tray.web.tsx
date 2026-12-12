import {
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

import { css, cx } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { CloseIcon } from '../../icons/close-icon.web';
import { IconButton } from '../icon-button/icon-button.web';
import { Sheet } from '../sheet/sheet.web';
import {
  ApprovalWrappingButton,
  approvalFooterActionStyle,
  approvalReviewTimeMs,
  useFreshKeyPress,
} from './approval-confirm.web';
import { hasVisibleCharacter } from './approval-format.web';
import {
  ApprovalTrayBoundary,
  approvalVisibleScrollbar,
  useApprovalShellParts,
} from './approval-shell.web';
import { approvalContentInsetStyle, approvalSpacingValue } from './approval-spacing.web';
import { approvalGroupSurface } from './approval-surface.web';
import {
  type TrayQuietTimes,
  readTrayEventTime,
  takeTrayPress,
  useApprovalTrayHost,
} from './approval-tray-host.web';

const traySlideMs = 260;
const trayArmMs = traySlideMs + approvalReviewTimeMs;
const trayEase = 'cubic-bezier(0.32, 0.72, 0, 1)';
const trayScrim = '& > [data-state=open]:not(:has(:focus-visible))';
const trayPanel = '& > [data-state=open]:not(:has(:focus-visible)) > [role=dialog]';

const trayMotion = css({
  display: 'contents',
  '& > [data-state=open]': { overflow: 'clip' },
  '& > [data-state=open]:has(:focus-visible)': { transition: 'none' },
  '& > [data-state=open]:has(:focus-visible) > [role=dialog]': { transition: 'none' },
  _motionReduce: {
    [trayScrim]: { transition: 'opacity 100ms linear', _starting: { opacity: 0 } },
  },
  _motionSafe: {
    [trayScrim]: { transition: `opacity 180ms ${trayEase}`, _starting: { opacity: 0 } },
    [trayPanel]: {
      transition: `transform ${traySlideMs}ms ${trayEase}`,
      _starting: { transform: 'translateY(100%)' },
    },
  },
});

const focusRingStyle = {
  outline: '2px solid {colors.blue.action-primary-default}',
  outlineOffset: '-2px',
};
const focusRing = css({ outline: 'none', _focusVisible: focusRingStyle });

const trayBodyFloorPx = 120;
const trayScrollerSelector = '[data-approval-tray-scroller]';
const trayCheckedSelector = '[aria-checked=true]';
const defaultTrayMaxHeight = '78%';
const fullTrayMaxHeight = '100%';
const tallBasis = '1 1 100vh';
const trayTitleMinWidth = '96px';
const noTrayTitleLabel = 'Details';
const cancelLabel = 'Cancel';
const noActionLabel = 'Done';
const trayFooterStyle = {
  ...approvalContentInsetStyle,
  paddingTop: approvalSpacingValue('section'),
  paddingBottom: approvalSpacingValue('inset'),
};
const trayTitleStyle = { flexBasis: trayTitleMinWidth };

type TrayMode = 'fit' | 'full' | 'page';

interface TrayFill {
  mode: TrayMode;
  heldAtSize?: string;
}

interface TrayParts {
  frame: HTMLElement;
  header: HTMLElement;
  body: HTMLElement;
  footer: HTMLElement;
}

function readTrayRoom(frame: HTMLElement) {
  return frame.parentElement?.parentElement ?? frame;
}

function pickTrayFill(fill: TrayFill, { frame, header, body, footer }: TrayParts): TrayFill {
  const room = readTrayRoom(frame);
  const size = `${room.clientWidth}x${room.clientHeight}`;
  if (fill.mode === 'page') return fill.heldAtSize === size ? fill : { mode: 'fit' };
  const pinned = header.offsetHeight + footer.offsetHeight;
  const needed = pinned + Math.min(body.scrollHeight, trayBodyFloorPx);
  if (needed > room.clientHeight) return { mode: 'page', heldAtSize: size };
  if (fill.mode === 'full') return fill.heldAtSize === size ? fill : { mode: 'fit' };
  const isTooSmall = body.scrollHeight > body.clientHeight && body.clientHeight < trayBodyFloorPx;
  return isTooSmall ? { mode: 'full', heldAtSize: size } : fill;
}

export function readScrollStart(start: number, size: number, offset: number, view: number) {
  const end = start + size;
  if (start >= offset && end <= offset + view) return offset;
  return start < offset ? start : Math.min(start, end - view);
}

export function showInTrayBody(row: Element) {
  const scroller = row.closest<HTMLElement>(trayScrollerSelector);
  if (!scroller || scroller === row) return;
  const rowBox = row.getBoundingClientRect();
  const box = scroller.getBoundingClientRect();
  const top = rowBox.top - box.top + scroller.scrollTop;
  const left = rowBox.left - box.left + scroller.scrollLeft;
  const nextTop = readScrollStart(top, rowBox.height, scroller.scrollTop, scroller.clientHeight);
  const nextLeft = readScrollStart(left, rowBox.width, scroller.scrollLeft, scroller.clientWidth);
  if (nextTop !== scroller.scrollTop) scroller.scrollTop = nextTop;
  if (nextLeft !== scroller.scrollLeft) scroller.scrollLeft = nextLeft;
}

function showFocusedInTrayBody(event: FocusEvent) {
  if (event.target.matches(':focus-visible')) showInTrayBody(event.target);
}

function readRowToShow(frame: HTMLElement) {
  const active = document.activeElement;
  const scroller = active?.closest(trayScrollerSelector);
  if (active && scroller && scroller !== active && frame.contains(scroller)) return active;
  return frame.querySelector(trayCheckedSelector);
}

function focusReturnTarget(target: RefObject<RefObject<HTMLElement | null>>) {
  target.current.current?.focus();
}

function holdEvent(event: SyntheticEvent) {
  event.preventDefault();
  event.stopPropagation();
}

interface ApprovalTrayAction {
  label: string;
  isDisabled?: boolean;
  onClick(): void;
}

interface TrayButtonProps extends ApprovalTrayAction {
  variant?: 'outline';
}

function TrayButton({ label, isDisabled, variant, onClick }: TrayButtonProps) {
  const keyPress = useFreshKeyPress();
  return (
    <ApprovalWrappingButton
      variant={variant}
      size="lg"
      flex="1"
      style={approvalFooterActionStyle}
      disabled={isDisabled}
      onKeyDown={keyPress.onKeyDown}
      onKeyUp={keyPress.onKeyUp}
      onBlur={keyPress.onBlur}
      onClick={onClick}
    >
      {label}
    </ApprovalWrappingButton>
  );
}

interface ApprovalTrayProps {
  title: string;
  children: ReactNode;
  maxHeight?: string;
  isTall?: boolean;
  action: ApprovalTrayAction;
  returnFocusRef: RefObject<HTMLElement | null>;
  onDismiss(): void;
}

function TrayContent({
  title,
  children,
  maxHeight = defaultTrayMaxHeight,
  isTall,
  action,
  returnFocusRef,
  onDismiss,
}: ApprovalTrayProps) {
  const titleId = useId();
  const titleRef = useRef<HTMLParagraphElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const fill = useRef<TrayFill>({ mode: 'fit' });
  const quiet = useRef<TrayQuietTimes>({});
  const wasPage = useRef(false);
  const latestReturnFocus = useRef(returnFocusRef);
  const host = useApprovalTrayHost();
  const register = host?.register;
  const [mode, setMode] = useState<TrayMode>('fit');
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [armedTitle, setArmedTitle] = useState<string>();
  const shownTitle = hasVisibleCharacter(title) ? title : noTrayTitleLabel;

  useLayoutEffect(() => {
    latestReturnFocus.current = returnFocusRef;
  });

  useLayoutEffect(() => {
    return register?.(() => latestReturnFocus.current.current);
  }, [register]);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const header = headerRef.current;
    const body = bodyRef.current;
    const footer = footerRef.current;
    if (!frame || !header || !body || !footer) return undefined;
    const parts = { frame, header, body, footer };
    function measure() {
      fill.current = pickTrayFill(fill.current, parts);
      setMode(fill.current.mode);
      setIsOverflowing(parts.body.scrollHeight > parts.body.clientHeight);
    }
    measure();
    const observer = new ResizeObserver(measure);
    [readTrayRoom(frame), frame, header, body, footer, contentRef.current].forEach(box => {
      if (box) observer.observe(box);
    });
    return () => observer.disconnect();
  }, [mode]);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const isPageNow = mode === 'page';
    if (!frame || wasPage.current === isPageNow) return;
    wasPage.current = isPageNow;
    const row = readRowToShow(frame);
    if (row) showInTrayBody(row);
  }, [mode]);

  useEffect(() => {
    const timer = window.setTimeout(() => setArmedTitle(title), trayArmMs);
    return () => {
      window.clearTimeout(timer);
      setArmedTitle(undefined);
    };
  }, [title]);

  useEffect(() => {
    const titleElement = titleRef.current;
    titleElement?.focus({ preventScroll: true });
    const frame = window.requestAnimationFrame(() => {
      if (document.activeElement !== titleElement) return;
      titleElement?.blur();
      titleElement?.focus({ preventScroll: true });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      focusReturnTarget(latestReturnFocus);
    };
  }, []);

  function accept(isDismiss: boolean, canFire: boolean) {
    if (host) return host.accept(isDismiss, canFire);
    return takeTrayPress(quiet.current, readTrayEventTime(), isDismiss, canFire);
  }

  function dismiss() {
    if (accept(true, true)) onDismiss();
  }

  const isArmed = armedTitle === title;
  const isPage = mode === 'page';
  const isFilling = isTall || mode === 'full';

  return (
    <Box className={trayMotion} data-approval-tray="">
      <Sheet
        variant="contained-drawer"
        isShowing
        onClose={dismiss}
        title={shownTitle}
        containedMaxHeight={mode === 'fit' ? maxHeight : fullTrayMaxHeight}
        wrapChildren={false}
      >
        <Flex
          ref={frameRef}
          direction="column"
          flex={isFilling && !isPage ? tallBasis : '0 1 auto'}
          minHeight={0}
          overflow={isPage ? 'auto' : undefined}
          data-approval-tray-scroller={isPage ? '' : undefined}
          className={approvalVisibleScrollbar}
          onFocusCapture={showFocusedInTrayBody}
        >
          <Flex
            ref={headerRef}
            alignItems="center"
            flexWrap="wrap"
            gap="space.03"
            flexShrink={0}
            py="space.04"
            style={approvalContentInsetStyle}
          >
            <styled.p
              id={titleId}
              ref={titleRef}
              tabIndex={-1}
              flex="1"
              minWidth={0}
              textStyle="label.01"
              overflowWrap="anywhere"
              className={focusRing}
              style={trayTitleStyle}
            >
              {shownTitle}
            </styled.p>
            <IconButton
              icon={<CloseIcon variant="small" />}
              aria-label="Close"
              flexShrink={0}
              marginLeft="auto"
              _focusVisible={focusRingStyle}
              onClick={dismiss}
            />
          </Flex>
          <Box
            ref={bodyRef}
            flex={isFilling && !isPage ? tallBasis : undefined}
            flexShrink={isPage ? 0 : undefined}
            minWidth={0}
            minHeight={0}
            overflowY={isPage ? 'visible' : 'auto'}
            role="group"
            aria-labelledby={titleId}
            tabIndex={isOverflowing && !isPage ? 0 : undefined}
            data-approval-tray-body=""
            data-approval-tray-scroller={isPage ? undefined : ''}
            className={cx(approvalVisibleScrollbar, focusRing)}
            onClickCapture={isArmed ? undefined : holdEvent}
            onKeyDownCapture={(event: KeyboardEvent) => {
              if (!isArmed && event.key !== 'Tab') holdEvent(event);
            }}
          >
            <Box ref={contentRef}>{children}</Box>
          </Box>
          <Box ref={footerRef} flexShrink={0} style={trayFooterStyle}>
            <Flex gap="space.02" flexWrap="wrap">
              <TrayButton label={cancelLabel} variant="outline" onClick={dismiss} />
              <TrayButton
                label={hasVisibleCharacter(action.label) ? action.label : noActionLabel}
                isDisabled={action.isDisabled}
                onClick={() => {
                  if (accept(false, isArmed)) action.onClick();
                }}
              />
            </Flex>
          </Box>
        </Flex>
      </Sheet>
    </Box>
  );
}

export function ApprovalTray(props: ApprovalTrayProps) {
  const host = useApprovalTrayHost();
  const tray = (
    <ApprovalTrayBoundary>
      <TrayContent {...props} />
    </ApprovalTrayBoundary>
  );
  if (!host) return tray;
  return host.element ? createPortal(tray, host.element) : null;
}

const panelScroller = css({
  minWidth: 0,
  whiteSpace: 'break-spaces',
  overflowWrap: 'anywhere',
  unicodeBidi: 'isolate',
});
const defaultPanelMaxHeight = '176px';
const noPanelTextLabel = 'No visible text';
const panelScrollHint = 'Scroll to read all';
const panelScrollerLabel = 'Scrollable text';

interface ApprovalPanelProps {
  children: string;
  maxHeight?: string;
  isMono?: boolean;
  label?: string;
}

export function ApprovalPanel({
  children,
  maxHeight = defaultPanelMaxHeight,
  isMono,
  label,
}: ApprovalPanelProps) {
  const labelId = useId();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { hasScroller } = useApprovalShellParts();
  const [isOverflowing, setIsOverflowing] = useState(false);
  const hasText = hasVisibleCharacter(children);
  const isCapped = !hasScroller;

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !isCapped) return undefined;
    setIsOverflowing(scroller.scrollHeight > scroller.clientHeight);
    const observer = new ResizeObserver(() =>
      setIsOverflowing(scroller.scrollHeight > scroller.clientHeight)
    );
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [children, isCapped]);

  const isScrolling = isCapped && isOverflowing;

  return (
    <Stack
      gap="space.02"
      px="space.04"
      py="space.03"
      minWidth={0}
      className={approvalGroupSurface}
      role={label ? 'group' : undefined}
      aria-labelledby={label ? labelId : undefined}
    >
      {(label || isScrolling) && (
        <Flex alignItems="center" justifyContent="space-between" gap="space.03" flexWrap="wrap">
          {label && (
            <styled.span
              id={labelId}
              textStyle="label.03"
              color="ink.text-subdued"
              minWidth={0}
              overflowWrap="anywhere"
            >
              {label}
            </styled.span>
          )}
          {isScrolling && (
            <styled.span textStyle="caption.01" color="ink.text-subdued" marginLeft="auto">
              {panelScrollHint}
            </styled.span>
          )}
        </Flex>
      )}
      <Box
        ref={scrollerRef}
        style={isCapped ? { maxHeight } : undefined}
        overflowY={isCapped ? 'auto' : undefined}
        textStyle={isMono ? 'code' : 'body.02'}
        color={hasText ? 'ink.text-primary' : 'ink.text-subdued'}
        role={isScrolling ? 'group' : undefined}
        aria-label={isScrolling ? panelScrollerLabel : undefined}
        tabIndex={isScrolling ? 0 : undefined}
        className={cx(panelScroller, approvalVisibleScrollbar, focusRing)}
      >
        {hasText ? children : noPanelTextLabel}
      </Box>
    </Stack>
  );
}
