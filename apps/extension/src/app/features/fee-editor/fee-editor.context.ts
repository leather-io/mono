import { createContext, useContext } from 'react';

import type { MarketData, Money } from '@leather.io/models';

export type FeePriority = 'slow' | 'standard' | 'fast' | 'custom';

export interface Fee {
  priority: FeePriority;
  feeRate?: number;
  feeValue?: number;
  txFee: Money;
  time: string;
}

export type Fees = Record<FeePriority, Fee>;
export type FeeType = 'fee-rate' | 'fee-value';

interface FeeEditorContext {
  availableBalance: Money;
  customFee: string | undefined;
  feeType: FeeType;
  loadedFee: Fee | undefined;
  isInsufficientFunds: boolean;
  isLoadingFees: boolean;
  isSponsored: boolean;
  marketData: MarketData;
  fees: Fees | undefined;
  selectedFee: Fee | undefined;
  getCustomFee(rate: number): Fee;
  onGoBack(): void;
  onSetCustomFee(value: string | undefined): void;
  onSetLoadedFee(value: Fee): void;
  onSetSelectedFee(value: Fee): void;
  onUserActivatesFeeEditor(): void;
}

interface LoadedFeeEditorContext extends FeeEditorContext {
  fees: Fees;
  loadedFee: Fee;
  selectedFee: Fee;
}

export const feeEditorContext = createContext<FeeEditorContext | null>(null);

export function useFeeEditorContextWithOptionalFees() {
  const context = useContext(feeEditorContext);
  if (!context)
    throw new Error(
      '`useFeeEditorContextWithOptionalFees` must be used within a `FeeEditorProvider`'
    );
  return context;
}

export function useFeeEditorContext(): LoadedFeeEditorContext {
  const context = useContext(feeEditorContext);
  if (!context) throw new Error('`useFeeEditorContext` must be used within a `FeeEditorProvider`');
  const { fees, loadedFee, selectedFee } = context;
  if (!fees || !loadedFee || !selectedFee)
    throw new Error('`useFeeEditorContext` must be used once fees have loaded');
  return { ...context, fees, loadedFee, selectedFee };
}
