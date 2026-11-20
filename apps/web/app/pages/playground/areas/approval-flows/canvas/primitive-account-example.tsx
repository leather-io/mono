import { useRef, useState } from 'react';

import { Box, Flex, styled } from 'leather-styles/jsx';

import { Button } from '@leather.io/ui';

import { handshakeDirection } from '../directions/handshake-direction';
import { HandshakeAccountPicker } from '../directions/handshake-rows';
import { ApprovalChoice, ApprovalChoiceList } from '../pattern/approval-choice';
import { ApprovalDirectionProvider } from '../pattern/approval-direction';
import { truncateMiddle } from '../pattern/approval-format';
import { AccountAvatar } from '../pattern/approval-identity';
import { ApprovalOptionsProvider } from '../pattern/approval-options';
import { ApprovalIdentifier } from '../pattern/approval-rows';
import { ApprovalSection, ApprovalShell } from '../pattern/approval-shell';
import { ApprovalTray } from '../pattern/approval-tray';
import { account1, ledgerAccount } from '../scenarios/fixtures';

const accounts = [account1, ledgerAccount];

export function ApprovalAccountChoiceExample() {
  const [account, setAccount] = useState(account1);
  const [draft, setDraft] = useState(account1);
  const [isOpen, setIsOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  function closeAccountPicker() {
    setIsOpen(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }

  function applyAccount() {
    setAccount(draft);
    closeAccountPicker();
  }

  return (
    <ApprovalDirectionProvider direction={handshakeDirection}>
      <ApprovalOptionsProvider titleStyle="current" containers="interactive">
        <Box
          width="100%"
          maxWidth="popupWidth"
          height="336px"
          mx="auto"
          overflow="hidden"
          borderWidth={1}
          borderColor="ink.border-default"
          borderRadius="sm"
        >
          <ApprovalShell
            isBackgroundInert={isOpen}
            overlay={
              isOpen && (
                <ApprovalTray
                  title="Choose account"
                  maxHeight="100%"
                  onDismiss={closeAccountPicker}
                  footer={
                    <Flex gap="space.02">
                      <Button flex="1" variant="outline" onClick={closeAccountPicker}>
                        Cancel
                      </Button>
                      <Button flex="1" onClick={applyAccount}>
                        Apply
                      </Button>
                    </Flex>
                  }
                >
                  <ApprovalSection>
                    <ApprovalChoiceList label="Account">
                      {accounts.map(option => (
                        <ApprovalChoice
                          key={option.address}
                          label={option.name}
                          icon={<AccountAvatar account={option} />}
                          value={
                            <ApprovalIdentifier>
                              {truncateMiddle(option.address, 4)}
                            </ApprovalIdentifier>
                          }
                          valueCaption={option.signer === 'ledger' ? 'Ledger' : 'Software account'}
                          isSelected={draft.address === option.address}
                          onSelect={() => setDraft(option)}
                        />
                      ))}
                    </ApprovalChoiceList>
                  </ApprovalSection>
                </ApprovalTray>
              )
            }
          >
            <ApprovalSection>
              <styled.button
                ref={trigger}
                type="button"
                width="100%"
                textAlign="left"
                aria-label={`Change account, currently ${account.name}`}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                onClick={() => {
                  setDraft(account);
                  setIsOpen(true);
                }}
              >
                <HandshakeAccountPicker
                  account={account}
                  caption={account.address}
                  presentation="overlay"
                />
              </styled.button>
            </ApprovalSection>
          </ApprovalShell>
        </Box>
      </ApprovalOptionsProvider>
    </ApprovalDirectionProvider>
  );
}
