import { type ChangeEvent, useEffect, useRef, useState } from 'react';

import { Flex, Stack, styled } from 'leather-styles/jsx';

import {
  AddressDisplayer,
  Button,
  GiftIcon,
  Input,
  SbtcAvatarIcon,
  StxAvatarIcon,
} from '@leather.io/ui';

import {
  cautionShown,
  decided,
  frictionCompleted,
  resulted,
  viewed,
} from '../approval-flows.events';
import { ApprovalChoice, ApprovalChoiceList } from '../pattern/approval-choice';
import { type ApprovalFeeSpeed, type ApprovalLines } from '../pattern/approval-direction';
import { ApprovalFeeIcon } from '../pattern/approval-fee-speed';
import { ApprovalFooter } from '../pattern/approval-footer';
import { displayOrigin, truncateMiddle } from '../pattern/approval-format';
import { ApprovalHeader } from '../pattern/approval-header';
import { RequesterIcon } from '../pattern/approval-identity';
import {
  ApprovalCaution,
  ApprovalCheck,
  ApprovalGuarantee,
  ApprovalNote,
} from '../pattern/approval-notices';
import { useApprovalOptions } from '../pattern/approval-options';
import {
  ApprovalAssetRow,
  ApprovalContractRow,
  ApprovalFeeRow,
  ApprovalIdentifier,
  ApprovalRecipientRow,
  ApprovalRow,
  ApprovalRowAction,
  ExactAmount,
} from '../pattern/approval-rows';
import { ApprovalIntent, ApprovalSection, ApprovalShell } from '../pattern/approval-shell';
import { ApprovalSigners } from '../pattern/approval-signers';
import { ApprovalTray } from '../pattern/approval-tray';
import { DeployContractScreen } from './contract-call-scenarios';
import {
  account1Sbtc,
  account1Stx,
  contracts,
  feeUnderOneCent,
  gamma,
  leatherApp,
  mainnet,
  stxRecipient,
  stxVaultRecipient,
  vaultAccount,
  vaultMember2,
  vaultMember3,
  vaultRequiredSignatures,
  vaultYou,
  zest,
} from './fixtures';
import type { Scenario } from './scenario';

const pendingTransfer = {
  nonce: '41',
  amount: '50',
  recipient: 'SP3QRZ8XWE5M2V6N1TDK9AF4HGB7C0JYSPW2ETR6M',
};

const stxUsdRate = 0.8124;
const microStxPerStx = 1_000_000;
const stxDecimals = 6;
const oneCentUsd = 0.01;
const highFeeMultiple = 3;
const stxFeePattern = /^\d+(\.\d{1,6})?$/;

const signOnlyAmountMicroStx = 1_500_000;
const appFeeInRangeMicroStx = 1_800;
const appFeeLowMicroStx = 400;
const appFeeHighMicroStx = 500_000;
const customFeeMicroStx = 2_500;

const slowFeeMicroStx = 1_500;
const leatherEstimateMicroStx = 2_100;
const fastFeeMicroStx = 3_000;

function formatStx(microStx: number) {
  return (microStx / microStxPerStx).toFixed(stxDecimals);
}

function formatStxUsd(microStx: number) {
  const usd = (microStx / microStxPerStx) * stxUsdRate;
  if (usd < oneCentUsd) return feeUnderOneCent;
  return usd.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

function parseStxFee(value: string) {
  if (!stxFeePattern.test(value)) return undefined;
  const microStx = Math.round(Number(value) * microStxPerStx);
  if (microStx <= 0 || !Number.isSafeInteger(microStx + signOnlyAmountMicroStx)) return undefined;
  return microStx;
}

function isBelowSlow(microStx: number) {
  return microStx < slowFeeMicroStx;
}

function isFarAboveFast(microStx: number) {
  return microStx >= fastFeeMicroStx * highFeeMultiple;
}

function customFeeHint(value: string) {
  const microStx = parseStxFee(value);
  if (microStx === undefined) return 'Enter a fee in STX, up to 6 decimals.';
  if (isBelowSlow(microStx)) return 'Below Slow. It may not confirm.';
  if (isFarAboveFast(microStx)) {
    return 'At least 3 times Fast. It won’t confirm much sooner, and you pay more.';
  }
  return 'The app gets the transaction back with this fee.';
}

interface StxFeeTier {
  id: ApprovalFeeSpeed;
  label: string;
  microStx: number;
}

const stxFeeTiers: StxFeeTier[] = [
  { id: 'slow', label: 'Slow', microStx: slowFeeMicroStx },
  { id: 'standard', label: 'Standard', microStx: leatherEstimateMicroStx },
  { id: 'fast', label: 'Fast', microStx: fastFeeMicroStx },
];

const appFeeId = 'app';
const customFeeId: ApprovalFeeSpeed = 'custom';

type StxFeeChoiceId = typeof appFeeId | ApprovalFeeSpeed;

interface StxFeeSelection {
  id: StxFeeChoiceId;
  microStx: number;
}

const leatherEstimate: StxFeeSelection = { id: 'standard', microStx: leatherEstimateMicroStx };

function feeSourceLabel(id: StxFeeChoiceId) {
  if (id === appFeeId) return 'Set by app';
  if (id === customFeeId) return 'Set by you';
  return 'Estimated by Leather';
}

function feeChoiceLabel(id: StxFeeChoiceId) {
  if (id === appFeeId) return 'App’s fee';
  return stxFeeTiers.find(tier => tier.id === id)?.label ?? 'Custom';
}

function signOnlyFeeCaption(fee: StxFeeSelection): ApprovalLines {
  if (fee.id === appFeeId) {
    return [
      'Set by app',
      <>
        Leather suggests <ExactAmount value={formatStx(leatherEstimateMicroStx)} symbol="STX" />
      </>,
    ];
  }
  const source =
    fee.id === customFeeId
      ? feeSourceLabel(fee.id)
      : `${feeSourceLabel(fee.id)} · ${feeChoiceLabel(fee.id)}`;
  return [source, 'Replaces the app’s fee'];
}

interface FeeActionProps {
  label: string;
  onSelect(): void;
}

function FeeAction({ label, onSelect }: FeeActionProps) {
  return (
    <styled.button type="button" cursor="pointer" onClick={onSelect}>
      <ApprovalRowAction label={label} />
    </styled.button>
  );
}

interface StxFeeSheetProps {
  appFeeMicroStx: number;
  initialFee: StxFeeSelection;
  onApply?(fee: StxFeeSelection): void;
  onDismiss?(): void;
}

function StxFeeSheet({ appFeeMicroStx, initialFee, onApply, onDismiss }: StxFeeSheetProps) {
  const [selectedId, setSelectedId] = useState<StxFeeChoiceId>(initialFee.id);
  const [customFee, setCustomFee] = useState(
    initialFee.id === customFeeId ? formatStx(initialFee.microStx) : ''
  );
  const selectedTier = stxFeeTiers.find(tier => tier.id === selectedId);

  function selectedMicroStx() {
    if (selectedId === appFeeId) return appFeeMicroStx;
    return selectedTier?.microStx ?? parseStxFee(customFee);
  }

  const microStx = selectedMicroStx();
  const shownMicroStx = microStx === undefined ? 0 : microStx;
  return (
    <ApprovalTray
      title="Network fee"
      maxHeight="88%"
      onDismiss={onDismiss}
      footer={
        <Stack gap="space.03">
          <Flex justifyContent="space-between" alignItems="flex-start" gap="space.04">
            <Stack gap="0">
              <styled.span textStyle="label.02">{feeChoiceLabel(selectedId)}</styled.span>
              <styled.span textStyle="caption.01" color="ink.text-subdued">
                {feeSourceLabel(selectedId)}
              </styled.span>
            </Stack>
            <Stack gap="0" alignItems="flex-end" textAlign="right">
              <styled.span textStyle="label.02">
                <ExactAmount value={formatStx(shownMicroStx)} symbol="STX" />
              </styled.span>
              <styled.span textStyle="caption.01" color="ink.text-subdued">
                {formatStxUsd(shownMicroStx)}
              </styled.span>
            </Stack>
          </Flex>
          <Flex gap="space.02">
            {onDismiss && (
              <Button size="lg" flex="1" variant="outline" onClick={onDismiss}>
                Cancel
              </Button>
            )}
            <Button
              size="lg"
              flex="1"
              disabled={microStx === undefined}
              onClick={() => {
                if (microStx !== undefined) onApply?.({ id: selectedId, microStx });
              }}
            >
              Done
            </Button>
          </Flex>
        </Stack>
      }
    >
      <ApprovalSection label="Fee">
        <ApprovalChoiceList label="Fee">
          <ApprovalChoice
            label="App’s fee"
            avatar={<RequesterIcon origin={gamma.origin} size={32} />}
            caption="Set by app"
            value={<ExactAmount value={formatStx(appFeeMicroStx)} symbol="STX" />}
            valueCaption={formatStxUsd(appFeeMicroStx)}
            isSelected={selectedId === appFeeId}
            onSelect={() => setSelectedId(appFeeId)}
          />
          {stxFeeTiers.map(tier => (
            <ApprovalChoice
              key={tier.id}
              label={tier.label}
              icon={<ApprovalFeeIcon speed={tier.id} />}
              caption="Estimated by Leather"
              value={<ExactAmount value={formatStx(tier.microStx)} symbol="STX" />}
              valueCaption={formatStxUsd(tier.microStx)}
              isSelected={tier.id === selectedId}
              onSelect={() => setSelectedId(tier.id)}
            />
          ))}
          <ApprovalChoice
            label="Custom"
            icon={<ApprovalFeeIcon speed={customFeeId} />}
            caption="Set your own fee"
            isSelected={selectedId === customFeeId}
            onSelect={() => setSelectedId(customFeeId)}
          >
            <Stack gap="space.02">
              <Input.Root>
                <Input.Label>Fee in STX</Input.Label>
                <Input.Field
                  inputMode="decimal"
                  value={customFee}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    setCustomFee(event.target.value)
                  }
                />
              </Input.Root>
              <styled.p textStyle="caption.01" color="ink.text-subdued">
                {customFeeHint(customFee)}
              </styled.p>
            </Stack>
          </ApprovalChoice>
        </ApprovalChoiceList>
      </ApprovalSection>
      <ApprovalNote>
        A new fee changes the transaction {displayOrigin(gamma.origin)} built. Leather signs it with
        your fee and returns it, so the app gets a different transaction ID.
      </ApprovalNote>
    </ApprovalTray>
  );
}

interface SignOnlyFeeScreenProps {
  appFeeMicroStx: number;
  initialFee?: StxFeeSelection;
  isFeeSheetPinned?: boolean;
}

function SignOnlyFeeScreen({
  appFeeMicroStx,
  initialFee,
  isFeeSheetPinned = false,
}: SignOnlyFeeScreenProps) {
  const { hasLaunch } = useApprovalOptions();
  const [fee, setFee] = useState<StxFeeSelection>(
    initialFee ?? { id: appFeeId, microStx: appFeeMicroStx }
  );
  const [isFeeSheetOpen, setFeeSheetOpen] = useState(false);
  const feeTrigger = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const isSheetShown = hasLaunch ? isFeeSheetOpen : isFeeSheetPinned;
  const totalMicroStx = signOnlyAmountMicroStx + fee.microStx;

  useEffect(() => {
    if (isFeeSheetOpen || !restoreFocus.current) return;
    restoreFocus.current = false;
    feeTrigger.current?.focus({ preventScroll: true });
  }, [isFeeSheetOpen]);

  function dismissFeeSheet() {
    restoreFocus.current = true;
    setFeeSheetOpen(false);
  }

  function applyLeatherEstimate() {
    setFee(leatherEstimate);
  }

  return (
    <ApprovalShell
      isBackgroundInert={isSheetShown}
      overlay={
        isSheetShown && (
          <StxFeeSheet
            appFeeMicroStx={appFeeMicroStx}
            initialFee={fee}
            onDismiss={hasLaunch ? dismissFeeSheet : undefined}
            onApply={selectedFee => {
              setFee(selectedFee);
              dismissFeeSheet();
            }}
          />
        )
      }
      footer={
        <ApprovalFooter
          primaryLabel="Sign"
          reversibility="signed-copy"
          outcome={`${displayOrigin(gamma.origin)} gets the signed transaction and decides when to send it. It stays valid until it’s used.`}
          total={{
            amount: <ExactAmount value={formatStx(totalMicroStx)} symbol="STX" />,
            fiat: formatStxUsd(totalMicroStx),
          }}
        />
      }
    >
      <ApprovalHeader requester={gamma} account={account1Stx} network={mainnet} />
      <ApprovalIntent
        title="Sign an STX transfer"
        kind={`STX transfer · built by ${displayOrigin(gamma.origin)}`}
      />
      {isBelowSlow(fee.microStx) && (
        <ApprovalCaution
          title="This fee is below what the network is asking now"
          source="Leather’s fee estimate"
        >
          The transaction may not confirm. Leather estimates{' '}
          <ExactAmount value={formatStx(leatherEstimateMicroStx)} symbol="STX" />.
          <styled.span display="block" mt="space.02">
            <FeeAction label="Use Leather’s estimate" onSelect={applyLeatherEstimate} />
          </styled.span>
        </ApprovalCaution>
      )}
      <ApprovalSection label="What moves">
        <ApprovalAssetRow
          icon={<StxAvatarIcon size="md" />}
          label="You send"
          qualifier="Exactly"
          amount={<ExactAmount value={formatStx(signOnlyAmountMicroStx)} symbol="STX" />}
          fiat={formatStxUsd(signOnlyAmountMicroStx)}
        />
        <ApprovalRecipientRow
          address={<AddressDisplayer address={stxRecipient} />}
          caption="Memo: order 7731"
        />
        <ApprovalFeeRow
          amount={<ExactAmount value={formatStx(fee.microStx)} symbol="STX" />}
          fiat={formatStxUsd(fee.microStx)}
          speed={fee.id === appFeeId ? undefined : fee.id}
          caption={signOnlyFeeCaption(fee)}
          action={hasLaunch ? undefined : <ApprovalRowAction label="Edit" />}
          editTriggerRef={feeTrigger}
          onEdit={hasLaunch ? () => setFeeSheetOpen(true) : undefined}
        />
      </ApprovalSection>
      {isFarAboveFast(fee.microStx) && (
        <ApprovalNote>
          This fee is much higher than needed. Leather estimates{' '}
          <ExactAmount value={formatStx(leatherEstimateMicroStx)} symbol="STX" />.{' '}
          <FeeAction label="Use Leather’s estimate" onSelect={applyLeatherEstimate} />
        </ApprovalNote>
      )}
      <ApprovalSection label="Details" divided collapsible summary="Nonce">
        <ApprovalRow label="Nonce" value="41" caption="Set by app" />
      </ApprovalSection>
    </ApprovalShell>
  );
}

export const signTransactionScenarios: Scenario[] = [
  {
    id: 'sign-transaction-app-fee',
    family: 'sign-transaction',
    label: 'Sign a transaction the app built, with its own fee',
    method: 'stx_signTransaction · sign only',
    captureId: '04b-stx-sign-transaction-in-balance',
    refs: ['#2399', '#2587'],
    securityRefs: [31, 70],
    events: [
      viewed('stx_signTransaction', 'sign_transaction', 'note'),
      decided('approve', '10_to_30s'),
      resulted('signed'),
    ],
    note: 'The app built this transaction and gets it back signed, so the screen says Leather only signs, and keeps the fee and nonce that are in it, labelled “Set by app”, with Leather’s estimate on the line below. Today both are replaced by Leather’s own without saying so, which hands the app back a different transaction than it built. Leather keeps the app’s fee by default, but on a sign-only request the fee can always be edited, because a fee the app got wrong leaves the user stuck with no way out. Edit opens the fee sheet; a new fee shows as Estimated by Leather or Set by you, and the app then gets back a transaction with that fee and a different transaction ID. The fee row names one of three sources: Set by app, Estimated by Leather, or Default estimate when Leather could not estimate.',
    render() {
      return <SignOnlyFeeScreen appFeeMicroStx={appFeeInRangeMicroStx} />;
    },
  },
  {
    id: 'sign-transaction-app-fee-low',
    family: 'sign-transaction',
    label: 'The app’s fee is too low to confirm',
    method: 'stx_signTransaction · sign only · fee below Slow',
    refs: ['#2399'],
    events: [
      viewed('stx_signTransaction', 'sign_transaction', 'caution'),
      decided('approve', '10_to_30s'),
      resulted('signed'),
    ],
    note: 'The app set a fee of 0.000400 STX where Leather estimates 0.002100, below even Slow, so the transaction can sit unconfirmed and the app may report FeeTooLow. A caution says so in plain words and offers Leather’s estimate in one tap; Edit opens the full fee sheet. Sign stays available, because the app may know something Leather doesn’t, so this is a caution, not a block. Today there is no way to raise the fee on a sign-only request at all. Taking Leather’s estimate changes the transaction, so the app gets it back with the new fee and a different transaction ID.',
    render() {
      return <SignOnlyFeeScreen appFeeMicroStx={appFeeLowMicroStx} />;
    },
  },
  {
    id: 'sign-transaction-app-fee-high',
    family: 'sign-transaction',
    label: 'The app’s fee is far higher than needed',
    method: 'stx_signTransaction · sign only · fee over 3 times Fast',
    refs: ['#2399'],
    securityRefs: [201],
    events: [
      viewed('stx_signTransaction', 'sign_transaction', 'note'),
      decided('approve', '10_to_30s'),
      resulted('signed'),
    ],
    note: 'The app put a flat 0.500000 STX on a small transfer where Leather estimates 0.002100, the kind of fallback fee people reported. Nothing is at risk beyond the cost, so it gets a quiet note under the fee rather than a caution, with Leather’s estimate one tap away and Edit for anything else. The threshold matches the custom fee hint: at least 3 times Fast. Today the user can’t lower it on a sign-only request.',
    render() {
      return <SignOnlyFeeScreen appFeeMicroStx={appFeeHighMicroStx} />;
    },
  },
  {
    id: 'sign-transaction-app-fee-editor',
    family: 'sign-transaction',
    label: 'Edit the fee on a transaction the app built',
    method: 'stx_signTransaction · sign only · fee sheet',
    refs: ['#2399'],
    events: [
      viewed('stx_signTransaction', 'sign_transaction', 'note'),
      decided('approve', '30_to_120s'),
      resulted('signed'),
    ],
    note: 'Edit on a sign-only fee opens the same sheet as a send, with one extra choice on top: the app’s own fee, labelled Set by app, so going back to it is one tap. Slow, Standard and Fast are Leather’s estimates, and Custom takes an exact amount in STX, here 0.002500. Custom warns below Slow, where it may not confirm, and at 3 times Fast or more. The sheet says that a new fee changes the transaction the app built: Leather signs it with your fee and the app gets back a different transaction ID, which an app tracking its own ID needs to handle.',
    render() {
      return (
        <SignOnlyFeeScreen
          appFeeMicroStx={appFeeInRangeMicroStx}
          initialFee={{ id: customFeeId, microStx: customFeeMicroStx }}
          isFeeSheetPinned
        />
      );
    },
  },
  {
    id: 'sign-transaction-deploy',
    family: 'sign-transaction',
    label: 'Sign a contract deploy the app built',
    method: 'stx_signTransaction · sign only, contract deploy payload',
    securityRefs: [24],
    events: [
      viewed('stx_signTransaction', 'sign_transaction', 'note'),
      decided('approve', '30_to_120s'),
      resulted('signed'),
    ],
    note: 'A deploy that arrives through sign-only reads as a deploy, not as a generic transaction: the same layout as Deploy a contract, with the full contract id, the Clarity version and the code panel. Only the title and footer change, because Leather only signs here: the title starts with Sign, and the footer says the app gets the signed deploy and decides when to send it.',
    render() {
      return <DeployContractScreen isSignOnly />;
    },
  },
  {
    id: 'sign-transaction-multisig-cosign',
    family: 'sign-transaction',
    label: 'Co-sign a vault transaction',
    method: 'stx_signTransaction · multisig co-sign',
    captureId: '05-stx-sign-transaction-multisig',
    refs: ['#2587'],
    securityRefs: [28, 30, 105, 46],
    note: 'A co-signer sees the vault the funds leave, that their account is a signer, and how close it is to its threshold, in the same Signers block as a Bitcoin vault spend; fee and nonce come from the proposed transaction and are read-only, because changing either voids the signatures already collected. Today both rows are hidden, the total shows a Leather estimate that is not what gets signed, and nothing checks that Leather’s key belongs to the transaction. The Signers block lists each member with their device and status against the 2 of 3 threshold, which lives here rather than in the header. It needs app.leather.io to send the signatures collected so far, since today each co-signer gets the unsigned proposal, and a member then broadcasts it from app.leather.io. Cancel closes the signing request and leaves the proposal pending.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Sign"
              total={{
                label: 'Total from vault',
                amount: <ExactAmount value="1,500.004200" symbol="STX" />,
                fiat: '$1,218.60',
              }}
            />
          }
        >
          <ApprovalHeader requester={leatherApp} account={vaultAccount} network={mainnet} />
          <ApprovalIntent
            title="Sign an STX transfer from Team Treasury"
            kind="STX vault transfer · you are co-signing"
          />
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<StxAvatarIcon size="md" />}
              label="Leaves the vault"
              qualifier="Exactly"
              amount={<ExactAmount value="1,500.000000" symbol="STX" />}
              fiat="$1,218.60"
            />
            <ApprovalRecipientRow address={<AddressDisplayer address={stxVaultRecipient} />} />
            <ApprovalFeeRow
              amount={<ExactAmount value="0.004200" symbol="STX" />}
              fiat={feeUnderOneCent}
              caption={['Set by the proposer · paid by the vault', 'Fixed once signing starts']}
            />
            <ApprovalGuarantee kind="strict">
              Only this amount and the fee can leave the vault. If the fee, nonce or recipient
              changes, your signature no longer counts.
            </ApprovalGuarantee>
          </ApprovalSection>
          <ApprovalSection label="Signers" divided>
            <ApprovalCheck
              title={`${vaultAccount.name} is a signer on this vault`}
              caption="Checked by Leather against the vault’s keys"
            />
            <ApprovalSigners
              required={vaultRequiredSignatures}
              signers={[
                { ...vaultMember2, status: 'signed', detail: 'proposed it' },
                { ...vaultYou, status: 'signing' },
                { ...vaultMember3, status: 'waiting' },
              ]}
              caption={`Yours makes 2 of 2, then ${displayOrigin(leatherApp.origin)} can broadcast it.`}
            />
          </ApprovalSection>
          <ApprovalSection label="Details" divided collapsible summary="Vault nonce">
            <ApprovalRow
              label="Nonce"
              value="7"
              caption="The vault’s nonce · assigned by the vault coordinator"
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'sign-transaction-sponsored',
    family: 'sign-transaction',
    label: 'Sign a sponsored transaction',
    method: 'stx_signTransaction · sponsored, deny mode',
    refs: ['#2784'],
    securityRefs: [31, 213, 117],
    note: 'Leather only signs here, so the title starts with Sign and one quiet note says the app decides whether and when to broadcast. A sponsor sets and pays the fee after you sign, and Leather cannot tell who, so the fee row says Sponsored with no amount instead of today’s green “FREE” badge, and the total counts only what leaves your account. The title assumes Zest is on the proposed Leather-owned list of known contracts; without it the function name leads.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Sign"
              reversibility="signed-copy"
              outcome={`${displayOrigin(zest.origin)} gets the signed transaction and decides when to send it, after a sponsor adds the fee. It stays valid until it’s used.`}
              total={{
                amount: <ExactAmount value="0.05000000" symbol="sBTC" />,
                fiat: '$5,488.90',
              }}
            />
          }
        >
          <ApprovalHeader requester={zest} account={account1Sbtc} network={mainnet} />
          <ApprovalIntent
            title="Sign an sBTC deposit to Zest"
            kind="Contract call · Zest lending, recognised by Leather"
          />
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<SbtcAvatarIcon size="md" />}
              label="You send"
              qualifier="Exactly"
              amount={<ExactAmount value="0.05000000" symbol="sBTC" />}
              fiat="$5,488.90"
            />
            <ApprovalFeeRow
              icon={<GiftIcon color="ink.text-primary" aria-hidden />}
              amount="Sponsored"
              caption="Set and paid by the sponsor after you sign"
            />
          </ApprovalSection>
          <ApprovalSection label="Details" divided collapsible summary="Contract and function">
            <ApprovalContractRow label="Contract" contractId={contracts.zestBorrowHelper} />
            <ApprovalRow label="Function" value={<ApprovalIdentifier>supply</ApprovalIdentifier>} />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'sign-transaction-nonce-pending',
    family: 'sign-transaction',
    label: 'The app’s nonce replaces a pending transaction',
    method: 'stx_signTransaction · sign only · nonce 41 already pending',
    refs: ['#2399', '#2587'],
    securityRefs: [31],
    events: [
      viewed('stx_signTransaction', 'sign_transaction', 'caution'),
      cautionShown('mempool'),
      frictionCompleted('acknowledge'),
      decided('approve', '10_to_30s'),
      resulted('signed'),
    ],
    note: `The app built this transaction with nonce ${pendingTransfer.nonce}, the number that orders an account’s transactions, and a transfer of ${pendingTransfer.amount} STX from this account is still pending at ${pendingTransfer.nonce}. Only one of the two can confirm, so the caution names the pending one in plain words and signing asks for a switch that says it gets replaced. The fee is higher than the pending one’s, which a replacement needs, so this one would likely win. Leather keeps the app’s nonce, as on Sign a transaction the app built; the way out is Cancel, and asking the app for a new one. The other case is a gap: a nonce above the next free one (say 43 while 42 is free) just waits, and the screen would say “Waits until nonce 42 confirms” in a quiet note, since nothing is lost. The replace case is the one shown because it quietly drops a payment. Today Leather shows the nonce only in details and checks neither case. Needs Leather to read the account’s pending transactions from the mempool before this screen.`,
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Sign"
              reversibility="signed-copy"
              confirmation={{
                mode: 'acknowledge',
                statement: `I understand the pending ${pendingTransfer.amount} STX transfer is replaced`,
              }}
              total={{
                amount: <ExactAmount value="1.502000" symbol="STX" />,
                fiat: '$1.22',
              }}
            />
          }
        >
          <ApprovalHeader requester={gamma} account={account1Stx} network={mainnet} />
          <ApprovalIntent
            title="Sign an STX transfer"
            kind={`STX transfer · built by ${displayOrigin(gamma.origin)}`}
          />
          <ApprovalCaution
            title={`This replaces your pending transfer of ${pendingTransfer.amount}\u00a0STX`}
            source="Leather, from your pending transactions"
          >
            {`Both use nonce ${pendingTransfer.nonce} and only one can confirm, so the transfer to ${truncateMiddle(pendingTransfer.recipient, 4)} would never happen.`}
            <styled.span display="block" mt="space.02">
              <ApprovalRowAction label="View pending transfer" />
            </styled.span>
          </ApprovalCaution>
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<StxAvatarIcon size="md" />}
              label="You send"
              qualifier="Exactly"
              amount={<ExactAmount value="1.500000" symbol="STX" />}
              fiat="$1.22"
            />
            <ApprovalRecipientRow address={<AddressDisplayer address={stxRecipient} />} />
            <ApprovalFeeRow
              amount={<ExactAmount value="0.002000" symbol="STX" />}
              fiat={feeUnderOneCent}
              caption="Set by app · higher than the pending one’s"
            />
          </ApprovalSection>
          <ApprovalSection label="Details" divided collapsible summary="Nonce">
            <ApprovalRow label="Nonce" value={pendingTransfer.nonce} caption="Set by app" />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
];
