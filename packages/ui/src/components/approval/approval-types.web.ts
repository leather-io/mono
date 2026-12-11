import type { ReactNode } from 'react';

import type { ApprovalAccountIconName } from './approval-account-icon.web';

export type ApprovalLines = ReactNode | ReactNode[];

export type ApprovalGuaranteeKind =
  | 'strict'
  | 'account-only'
  | 'unrestricted'
  | 'final'
  | 'open'
  | 'staking';

export type ApprovalPermissionKind = 'can' | 'cannot';

type ApprovalSigner = 'software' | 'ledger';

export interface ApprovalAccount {
  icon: ApprovalAccountIconName;
  signer: ApprovalSigner;
  isVault?: boolean;
}
