import { type ReactNode, createContext, useContext, useState } from 'react';

type ApprovalAccountPlacement = 'body' | 'header';
export type ApprovalContainers = 'groups' | 'interactive';

interface ApprovalOptions {
  accountPlacement: ApprovalAccountPlacement;
  hasLaunch: boolean;
  containers: ApprovalContainers;
  isConnect: boolean;
  isSolo: boolean;
  isDetailsOpen: boolean;
  setDetailsOpen(isOpen: boolean): void;
}

const detailsOpenStorageKey = 'leather.approval.details-open';

function readDetailsOpen() {
  try {
    return window.localStorage.getItem(detailsOpenStorageKey) === 'true';
  } catch {
    return false;
  }
}

function writeDetailsOpen(isOpen: boolean) {
  try {
    window.localStorage.setItem(detailsOpenStorageKey, String(isOpen));
  } catch {
    return undefined;
  }
  return undefined;
}

const defaultApprovalOptions: ApprovalOptions = {
  accountPlacement: 'header',
  hasLaunch: false,
  containers: 'groups',
  isConnect: false,
  isSolo: false,
  isDetailsOpen: false,
  setDetailsOpen() {
    return undefined;
  },
};

const ApprovalOptionsContext = createContext<ApprovalOptions>(defaultApprovalOptions);

interface ApprovalOptionsProviderProps {
  detailsInitiallyOpen?: boolean;
  hasLaunch?: boolean;
  containers?: ApprovalContainers;
  isConnect?: boolean;
  isSolo?: boolean;
  children: ReactNode;
}

export function ApprovalOptionsProvider({
  detailsInitiallyOpen,
  hasLaunch = false,
  containers = 'groups',
  isConnect = false,
  isSolo = false,
  children,
}: ApprovalOptionsProviderProps) {
  const [isDetailsOpen, setDetailsOpenState] = useState(
    () => detailsInitiallyOpen ?? readDetailsOpen()
  );
  return (
    <ApprovalOptionsContext.Provider
      value={{
        accountPlacement: 'header',
        hasLaunch,
        containers,
        isConnect,
        isSolo,
        isDetailsOpen,
        setDetailsOpen(isOpen) {
          setDetailsOpenState(isOpen);
          if (detailsInitiallyOpen === undefined) writeDetailsOpen(isOpen);
        },
      }}
    >
      {children}
    </ApprovalOptionsContext.Provider>
  );
}

export function useApprovalOptions() {
  return useContext(ApprovalOptionsContext);
}
