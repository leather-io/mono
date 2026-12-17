import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';

import { css, cx } from 'leather-styles/css';
import { styled } from 'leather-styles/jsx';

import { Pressable } from '../pressable/pressable.web';
import { ApprovalMoreBadge } from './approval-badge.web';
import { approvalInkFocusRing } from './approval-surface.web';
import { ApprovalTooltip } from './approval-tooltip.web';

interface ApprovalOriginDisclosureProps {
  origin: string;
  scheme: string;
  subdomain: string;
  registrable: string;
  children: ReactNode;
  renderName?(name: ReactNode, address?: string): ReactNode;
}

export function ApprovalOriginDisclosure({
  origin,
  scheme,
  subdomain,
  registrable,
  children,
  renderName,
}: ApprovalOriginDisclosureProps) {
  const available = useRef<HTMLSpanElement>(null);
  const fullName = useRef<HTMLSpanElement>(null);
  const [collapsed, setCollapsed] = useState<boolean>();

  const hasRenderer = Boolean(renderName);
  useLayoutEffect(() => {
    const row = available.current;
    const name = fullName.current;
    if (!row || !name || typeof ResizeObserver === 'undefined') return;
    function measure() {
      if (!row || !name) return;
      setCollapsed(name.getBoundingClientRect().width > row.getBoundingClientRect().width);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    observer.observe(name);
    measure();
    return () => observer.disconnect();
  }, [hasRenderer]);

  const shortened = (
    <styled.span display="flex" alignItems="flex-start" gap="space.01" minWidth={0}>
      <styled.span display="flex" flex="1" minWidth={0} alignItems="baseline" dir="ltr">
        {scheme && (
          <styled.span fontWeight={400} color="ink.text-subdued">
            {scheme}
          </styled.span>
        )}
        <styled.span display="flex" flex="1" minWidth={0} alignItems="baseline">
          <styled.span
            fontWeight={400}
            color="ink.text-subdued"
            flex="1"
            minWidth={0}
            overflow="hidden"
            whiteSpace="nowrap"
            textOverflow="ellipsis"
            dir="rtl"
          >
            <bdi dir="ltr">{subdomain}</bdi>
          </styled.span>
          <styled.span flexShrink={0} maxWidth="100%" overflowWrap="anywhere">
            {registrable}
          </styled.span>
        </styled.span>
      </styled.span>
      <styled.span display="inline-flex" mt="1px">
        <ApprovalMoreBadge />
      </styled.span>
    </styled.span>
  );

  const reveal = (
    <ApprovalTooltip content={origin} side="bottom" pinnable>
      <Pressable
        type="button"
        aria-label={`Full site address: ${origin}`}
        className={cx(
          css({
            display: 'block',
            width: '100%',
            minHeight: '24px',
            my: '-2px',
            py: '2px',
            textAlign: 'left',
            textStyle: 'label.02',
            cursor: 'pointer',
          }),
          approvalInkFocusRing
        )}
      >
        {shortened}
      </Pressable>
    </ApprovalTooltip>
  );
  const name = (
    <styled.span display="block" minWidth={0} textStyle="label.02" color="ink.text-primary">
      <styled.span
        ref={available}
        display="block"
        overflow={collapsed ? 'clip' : undefined}
        height={collapsed ? '0' : undefined}
        aria-hidden={collapsed}
      >
        <styled.span
          ref={fullName}
          display="block"
          width={collapsed === undefined ? undefined : 'max-content'}
        >
          {children}
        </styled.span>
      </styled.span>
      {collapsed && (renderName ? shortened : reveal)}
    </styled.span>
  );
  return renderName ? renderName(name, collapsed ? origin : undefined) : name;
}
