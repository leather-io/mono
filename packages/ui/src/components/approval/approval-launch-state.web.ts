import { createContext, useContext } from 'react';

const ApprovalLaunchStateContext = createContext(false);

export function useApprovalLaunching() {
  return useContext(ApprovalLaunchStateContext);
}
