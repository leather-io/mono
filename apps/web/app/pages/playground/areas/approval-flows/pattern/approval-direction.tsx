import { type MouseEvent, type ReactNode, createContext, useContext } from 'react';

import type { EstimateSource } from './approval-estimate';
import type { ApprovalIdentityContext } from './approval-identity-context';
import type { ApprovalPresentation } from './approval-interaction-indicator';
import type { ApprovalContainers } from './approval-options';
import type { ApprovalAccount, ApprovalNetwork, ApprovalRequester } from './approval-types';

export type ApprovalLines = ReactNode | ReactNode[];

export type ApprovalGuaranteeKind =
  | 'strict'
  | 'account-only'
  | 'unrestricted'
  | 'final'
  | 'open'
  | 'staking';

export type ApprovalAssetDirection = 'out' | 'in' | 'neutral';

export type ApprovalFeeSpeed = 'slow' | 'standard' | 'fast' | 'custom';

export function isWhatMovesLabel(label?: string) {
  return label === 'What moves';
}

export interface DirectionSectionProps {
  isSwap?: boolean;
  label?: string;
  trailing?: ReactNode;
  divided?: boolean;
  collapsible?: boolean;
  summary?: ReactNode;
  isOpen: boolean;
  onToggle(event: MouseEvent<HTMLButtonElement>): void;
  children: ReactNode;
}

export interface DirectionAssetRowProps {
  icon: ReactNode;
  label: string;
  qualifier?: string;
  amount: ReactNode;
  fiat?: string;
  direction: ApprovalAssetDirection;
  estimateSource?: EstimateSource;
}

type ApprovalRecipientNameKind = 'bns' | 'yours';

export interface ApprovalRecipientName {
  value: string;
  kind: ApprovalRecipientNameKind;
  source?: string;
  caution?: string;
}

export interface DirectionRecipientRowProps {
  context?: ApprovalIdentityContext;
  address: ReactNode;
  label: string;
  name?: ApprovalRecipientName;
  caption?: ApprovalLines;
  avatar?: ReactNode;
}

export interface DirectionFeeRowProps {
  label: string;
  icon?: ReactNode;
  speed?: ApprovalFeeSpeed;
  amount: ReactNode;
  fiat?: string;
  caption?: ApprovalLines;
  action?: ReactNode;
  isGrouped?: boolean;
}

export interface DirectionFeeFootnoteProps {
  row: ReactNode;
  children: ReactNode;
}

export interface DirectionGuaranteeProps {
  kind: ApprovalGuaranteeKind;
  label: string;
  isWeak: boolean;
  children: ReactNode;
}

export interface DirectionRowProps {
  label: ReactNode;
  value: ReactNode;
  caption?: ApprovalLines;
  action?: ReactNode;
  stacked?: boolean;
}

export interface DirectionCheckRowProps {
  icon: ReactNode;
  title: string;
  caption?: ReactNode;
}

export type ApprovalPermissionKind = 'can' | 'cannot';

export interface DirectionPermissionProps {
  kind: ApprovalPermissionKind;
  children: string;
}

export interface DirectionAccountPickerProps {
  account: ApprovalAccount;
  caption: string;
  isConnected?: boolean;
}

export interface DirectionDisclosureRowProps {
  label: string;
  caption?: string;
  isExternal?: boolean;
  presentation?: ApprovalPresentation;
  isExpanded?: boolean;
}

export interface DirectionSwitchRowProps {
  switchId: string;
  title: ReactNode;
  caption?: ReactNode;
  icon?: ReactNode;
  isChecked: boolean;
  onCheckedChange(isChecked: boolean): void;
}

export interface DirectionChoiceProps {
  label: string;
  icon?: ReactNode;
  avatar?: ReactNode;
  caption?: ApprovalLines;
  badge?: ReactNode;
  value?: ReactNode;
  valueCaption?: ReactNode;
  isSelected: boolean;
  isDisabled?: boolean;
  children?: ReactNode;
  onSelect(): void;
}

export interface DirectionAccountBlockProps {
  account: ApprovalAccount;
}

export interface DirectionHeaderProps {
  requester: ApprovalRequester;
  network: ApprovalNetwork;
  account?: ApprovalAccount;
  connecting?: ApprovalAccount;
  trailing?: ReactNode;
}

export interface DirectionIntentProps {
  title: string;
  kind?: ReactNode;
  icon?: ReactNode;
}

interface ApprovalDirectionOptionOverrides {
  containers?: ApprovalContainers;
}

export interface ApprovalDirection {
  id: string;
  name: string;
  description: string;
  inspiration: string;
  optionOverrides?: ApprovalDirectionOptionOverrides;
  Header?(props: DirectionHeaderProps): ReactNode;
  Intent?(props: DirectionIntentProps): ReactNode;
  Section?(props: DirectionSectionProps): ReactNode;
  AssetRow?(props: DirectionAssetRowProps): ReactNode;
  RecipientRow?(props: DirectionRecipientRowProps): ReactNode;
  FeeRow?(props: DirectionFeeRowProps): ReactNode;
  FeeFootnote?(props: DirectionFeeFootnoteProps): ReactNode;
  Guarantee?(props: DirectionGuaranteeProps): ReactNode;
  Row?(props: DirectionRowProps): ReactNode;
  CheckRow?(props: DirectionCheckRowProps): ReactNode;
  Permission?(props: DirectionPermissionProps): ReactNode;
  AccountPicker?(props: DirectionAccountPickerProps): ReactNode;
  DisclosureRow?(props: DirectionDisclosureRowProps): ReactNode;
  SwitchRow?(props: DirectionSwitchRowProps): ReactNode;
  Choice?(props: DirectionChoiceProps): ReactNode;
  AccountBlock?(props: DirectionAccountBlockProps): ReactNode;
}

const ApprovalDirectionContext = createContext<ApprovalDirection | undefined>(undefined);

interface ApprovalDirectionProviderProps {
  direction?: ApprovalDirection;
  children: ReactNode;
}

export function ApprovalDirectionProvider({ direction, children }: ApprovalDirectionProviderProps) {
  return (
    <ApprovalDirectionContext.Provider value={direction}>
      {children}
    </ApprovalDirectionContext.Provider>
  );
}

export function useApprovalDirection() {
  return useContext(ApprovalDirectionContext);
}
