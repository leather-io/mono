import type { ApprovalFeeSpeed } from '../pattern/approval-direction';
import type { EstimateSource } from '../pattern/approval-estimate';

type JourneyStepKind = 'connect' | 'message' | 'transaction' | 'proposal' | 'sign' | 'broadcast';

type JourneyCategory = 'wallet' | 'apps' | 'vaults' | 'staking' | 'generic';

export interface JourneyMovement {
  symbol: string;
  amount: string;
  direction: 'in' | 'out' | 'neutral';
  fiat?: string;
  quote?: { source: EstimateSource; minimum: string };
}

export type JourneyFeeSpeed = Exclude<ApprovalFeeSpeed, 'custom'>;

export interface JourneyFee {
  amount: string;
  symbol: string;
  speed?: ApprovalFeeSpeed;
}

export interface JourneyFeeChoice {
  speed: JourneyFeeSpeed;
  amount: string;
}

interface JourneyContractDeployment {
  clarityVersion: number;
  code: string;
}

export interface JourneyStep {
  id: string;
  kind: JourneyStepKind;
  title: string;
  primaryLabel: string;
  method: string;
  chain: 'bitcoin' | 'stacks';
  movements: JourneyMovement[];
  outcomeMovements?: JourneyMovement[];
  bridgeCredit?: JourneyMovement;
  fee?: JourneyFee;
  feeChoices?: JourneyFeeChoice[];
  functionName?: string;
  contractName?: string;
  deployment?: JourneyContractDeployment;
  message?: string;
  recipient?: string;
  memo?: string;
  name?: string;
  note?: string;
  protection?: string;
  callout?: string;
}

interface JourneyVariant {
  id: string;
  label: string;
  steps: JourneyStep[];
}

export interface JourneyDefinition {
  id: string;
  title: string;
  category: JourneyCategory;
  appName: string;
  origin: string;
  description: string;
  goal: string;
  sourceUrl?: string;
  steps: JourneyStep[];
  variants?: JourneyVariant[];
}
