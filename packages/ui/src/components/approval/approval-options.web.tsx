import { type ReactNode, createContext, useContext, useMemo } from 'react';

interface ApprovalOptions {
  isSolo: boolean;
}

const ApprovalOptionsContext = createContext<ApprovalOptions>({ isSolo: true });

interface ApprovalOptionsProviderProps {
  isSolo?: boolean;
  children: ReactNode;
}

export function ApprovalOptionsProvider({ isSolo = true, children }: ApprovalOptionsProviderProps) {
  const options = useMemo(() => ({ isSolo }), [isSolo]);
  return (
    <ApprovalOptionsContext.Provider value={options}>{children}</ApprovalOptionsContext.Provider>
  );
}

export function useApprovalOptions() {
  return useContext(ApprovalOptionsContext);
}
