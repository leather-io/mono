import { type ReactNode, useEffect, useRef, useState } from 'react';

import { handshakeDirection } from '../directions/handshake-direction';
import {
  ApprovalAccountPickerButton,
  ApprovalAccountPickerSheet,
} from '../pattern/approval-account-picker-sheet';
import { ApprovalDirectionProvider } from '../pattern/approval-direction';
import { ApprovalOptionsProvider } from '../pattern/approval-options';
import { ApprovalSection, ApprovalShell } from '../pattern/approval-shell';
import { account1, ledgerAccount } from '../scenarios/fixtures';
import { ApprovalExampleFrame } from './approval-example-frame';

const accounts = [account1, ledgerAccount];

interface ApprovalAccountChoiceExampleProps {
  children: ReactNode;
}

export function ApprovalAccountChoiceExample({ children }: ApprovalAccountChoiceExampleProps) {
  const [account, setAccount] = useState(account1);
  const [isOpen, setIsOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (isOpen || !restoreFocus.current) return;
    restoreFocus.current = false;
    trigger.current?.focus();
  }, [isOpen]);

  function closeAccountPicker() {
    restoreFocus.current = true;
    setIsOpen(false);
  }

  return (
    <ApprovalDirectionProvider direction={handshakeDirection}>
      <ApprovalOptionsProvider titleStyle="current" containers="interactive">
        <ApprovalExampleFrame>
          <ApprovalShell
            isBackgroundInert={isOpen}
            overlay={
              isOpen && (
                <ApprovalAccountPickerSheet
                  accounts={accounts}
                  account={account}
                  onSelect={selected => {
                    setAccount(selected);
                    closeAccountPicker();
                  }}
                  onDismiss={closeAccountPicker}
                />
              )
            }
          >
            <ApprovalSection>
              <ApprovalAccountPickerButton
                account={account}
                isOpen={isOpen}
                onClick={() => setIsOpen(true)}
                triggerRef={trigger}
              />
            </ApprovalSection>
            {children}
          </ApprovalShell>
        </ApprovalExampleFrame>
      </ApprovalOptionsProvider>
    </ApprovalDirectionProvider>
  );
}
