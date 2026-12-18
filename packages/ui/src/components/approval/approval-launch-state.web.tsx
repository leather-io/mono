import { type ReactNode, createContext, useContext } from 'react';

const ApprovalLaunchStateContext = createContext(false);

interface ApprovalLaunchStateProviderProps {
  isLaunching: boolean;
  children: ReactNode;
}

export function ApprovalLaunchStateProvider({
  isLaunching,
  children,
}: ApprovalLaunchStateProviderProps) {
  return (
    <ApprovalLaunchStateContext.Provider value={isLaunching}>
      {children}
    </ApprovalLaunchStateContext.Provider>
  );
}

export function useApprovalLaunching() {
  return useContext(ApprovalLaunchStateContext);
}
