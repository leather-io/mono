import { type ComponentProps } from 'react';

import { Flex } from 'leather-styles/jsx';

import {
  ApprovalCallout,
  ApprovalCaution,
  ApprovalCheck,
  ApprovalGuarantee,
  ApprovalInlineAction,
  ApprovalNote,
  ApprovalPermission,
  ApprovalSourceCheck,
  ApprovalWeakGuarantee,
} from '@leather.io/ui';

import { Section, Slot } from '../gallery-layout';
import { cautionDetails } from './approval-gallery-fixtures';

const sourceStatuses: ComponentProps<typeof ApprovalSourceCheck>['status'][] = [
  'clear',
  'neutral',
  'caution',
  'blocked',
];

type GuaranteeKind = ComponentProps<typeof ApprovalGuarantee>['kind'];
type WeakGuaranteeKind = ComponentProps<typeof ApprovalWeakGuarantee>['kind'];

const guaranteeBodies: Record<GuaranteeKind, string> = {
  strict: 'Only the amounts shown can leave.',
  'account-only': 'Only your account can spend from this transaction.',
  final: 'Outputs cannot change after you sign.',
  staking: 'Your STX stay in your account while locked.',
};

const weakGuaranteeBodies: Record<WeakGuaranteeKind, string> = {
  unrestricted: 'Any asset can leave.',
  open: 'Outputs can change after you sign.',
};

const guaranteeKinds: GuaranteeKind[] = ['strict', 'account-only', 'final', 'staking'];
const weakGuaranteeKinds: WeakGuaranteeKind[] = ['unrestricted', 'open'];

export function ApprovalNoticesGallery() {
  return (
    <Section
      title="Approval notices"
      note="Notes, callouts, cautions, checks, permissions and guarantees from @leather.io/ui."
    >
      <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start" color="ink.text-primary">
        <Slot label="ApprovalCaution — caution, no details">
          <ApprovalCaution title="Unrestricted">This contract can move any asset.</ApprovalCaution>
        </Slot>
        <Slot label="ApprovalCaution — caution, details behind a footnote">
          <ApprovalCaution title="Unrestricted" explanation={cautionDetails} source="Leather">
            This contract can move any asset.
          </ApprovalCaution>
        </Slot>
        <Slot label="ApprovalCaution — blocking, no details">
          <ApprovalCaution title="Can't read this request" tone="blocking">
            Leather can't show what you would sign.
          </ApprovalCaution>
        </Slot>
        <Slot label="ApprovalCaution — blocking, details inline">
          <ApprovalCaution title="Can't read this request" tone="blocking" details={cautionDetails}>
            Leather can't show what you would sign.
          </ApprovalCaution>
        </Slot>
        <Slot label="ApprovalCallout — default, with an inline action">
          <ApprovalCallout title="Fee updated">
            The network fee changed while you were reviewing.
            <ApprovalInlineAction label="See the new fee" onSelect={() => undefined} />
          </ApprovalCallout>
        </Slot>
        <Slot label="ApprovalNote — info and shield">
          <ApprovalNote>
            Signing proves you own this account.{' '}
            <ApprovalInlineAction label="Learn more" isInline onSelect={() => undefined} />
          </ApprovalNote>
          <ApprovalNote icon="shield">This message can't move your funds.</ApprovalNote>
        </Slot>
        <Slot label="ApprovalGuarantee — four kinds; ApprovalWeakGuarantee — two cautions">
          <Flex direction="column" gap="space.03">
            {guaranteeKinds.map(kind => (
              <ApprovalGuarantee key={kind} kind={kind}>
                {guaranteeBodies[kind]}
              </ApprovalGuarantee>
            ))}
            {weakGuaranteeKinds.map(kind => (
              <ApprovalWeakGuarantee key={kind} kind={kind}>
                {weakGuaranteeBodies[kind]}
              </ApprovalWeakGuarantee>
            ))}
          </Flex>
        </Slot>
        <Slot label="ApprovalCheck — with and without caption; ApprovalPermission — can and cannot">
          <ApprovalCheck title="Simulation passed" caption="Checked a moment ago" />
          <ApprovalCheck title="Simulation passed" />
          <ApprovalPermission>See your addresses and balances</ApprovalPermission>
          <ApprovalPermission kind="cannot">
            It can't move funds or sign anything without asking you first
          </ApprovalPermission>
        </Slot>
        <Slot label="ApprovalSourceCheck — four statuses">
          {sourceStatuses.map(status => (
            <ApprovalSourceCheck
              key={status}
              status={status}
              title={`Source is ${status}`}
              caption="From the site's published contract"
            />
          ))}
        </Slot>
      </Flex>
    </Section>
  );
}
