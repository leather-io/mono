import { type Ref, useState } from 'react';

import { Flex, styled } from 'leather-styles/jsx';

import { Button } from '@leather.io/ui';

import { ApprovalChoice, ApprovalChoiceList } from './approval-choice';
import { truncateMiddle } from './approval-format';
import { AccountAvatar, ApprovalAccountPicker } from './approval-identity';
import { ApprovalIdentifier } from './approval-rows';
import { ApprovalSection } from './approval-shell';
import { ApprovalTray } from './approval-tray';
import type { ApprovalAccount } from './approval-types';

interface ApprovalAccountPickerButtonProps {
  account: ApprovalAccount;
  caption?: string;
  isConnected?: boolean;
  isOpen: boolean;
  onClick(): void;
  triggerRef?: Ref<HTMLButtonElement>;
}

export function ApprovalAccountPickerButton({
  account,
  caption,
  isConnected,
  isOpen,
  onClick,
  triggerRef,
}: ApprovalAccountPickerButtonProps) {
  return (
    <styled.button
      ref={triggerRef}
      type="button"
      width="100%"
      textAlign="left"
      aria-label={`Change account, currently ${account.name}`}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      onClick={onClick}
    >
      <ApprovalAccountPicker account={account} caption={caption} isConnected={isConnected} />
    </styled.button>
  );
}

interface ApprovalAccountPickerSheetProps {
  accounts: ApprovalAccount[];
  account: ApprovalAccount;
  onSelect(account: ApprovalAccount): void;
  onDismiss(): void;
}

export function ApprovalAccountPickerSheet({
  accounts,
  account,
  onSelect,
  onDismiss,
}: ApprovalAccountPickerSheetProps) {
  const [draft, setDraft] = useState(account.address);
  const selected = accounts.find(option => option.address === draft);
  return (
    <ApprovalTray
      title="Choose account"
      maxHeight="100%"
      onDismiss={onDismiss}
      footer={
        <Flex gap="space.02">
          <Button flex="1" variant="outline" onClick={onDismiss}>
            Cancel
          </Button>
          <Button
            flex="1"
            disabled={!selected}
            onClick={() => {
              if (selected) onSelect(selected);
            }}
          >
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
              avatar={<AccountAvatar account={option} size="md" hasTile />}
              value={<ApprovalIdentifier>{truncateMiddle(option.address, 4)}</ApprovalIdentifier>}
              valueCaption={option.signer === 'ledger' ? 'Ledger' : 'Software account'}
              isSelected={draft === option.address}
              onSelect={() => setDraft(option.address)}
            />
          ))}
        </ApprovalChoiceList>
      </ApprovalSection>
    </ApprovalTray>
  );
}
