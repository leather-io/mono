import { AddressDisplayer, BtcAvatarIcon, SbtcAvatarIcon, StxAvatarIcon } from '@leather.io/ui';

import { decided, resulted, viewed } from '../approval-flows.events';
import { ApprovalFooter } from '../pattern/approval-footer';
import { truncateMiddle } from '../pattern/approval-format';
import { ApprovalHeader } from '../pattern/approval-header';
import { ApprovalCaution, ApprovalGuarantee } from '../pattern/approval-notices';
import {
  ApprovalAssetRow,
  ApprovalFeeRow,
  ApprovalIdentifier,
  ApprovalRecipientRow,
  ApprovalRow,
  ApprovalRowAction,
  ExactAmount,
} from '../pattern/approval-rows';
import { ApprovalIntent, ApprovalSection, ApprovalShell } from '../pattern/approval-shell';
import { depositAddress } from './bitcoin-parts';
import {
  account1Stx,
  btcSigner,
  feeUnderOneCent,
  gamma,
  leatherApp,
  mainnet,
  stxVaultRecipient,
} from './fixtures';
import type { Scenario } from './scenario';

const stacksBurnAddress = 'SP00000000000003SCNSJTCSE62ZF4MSE';

const pendingBtcTxId = '9f2c6a1e4b7d3f80c5a2e9d1b6f4a3c8e7d2b5a9f1c4e6d8b3a7f2e5c9d1a4b6';

function SpeedUpBitcoinScreen() {
  return (
    <ApprovalShell
      footer={
        <ApprovalFooter
          primaryLabel="Speed up"
          reversibility="replaceable"
          total={{
            label: 'Extra fee',
            amount: <ExactAmount value="0.00001530" symbol="BTC" />,
            fiat: '$1.68',
          }}
        />
      }
    >
      <ApprovalHeader requester={gamma} account={btcSigner} network={mainnet} />
      <ApprovalIntent
        title="Speed up your BTC send"
        kind="Bitcoin replace-by-fee · built by Leather"
      />
      <ApprovalSection label="What changes">
        <ApprovalFeeRow
          label="Fee now"
          amount={<ExactAmount value="0.00000765" symbol="BTC" />}
          fiat="$0.84"
          caption="5 sat/vB · pending 40 min"
        />
        <ApprovalFeeRow
          label="New fee"
          amount={<ExactAmount value="0.00002295" symbol="BTC" />}
          fiat="$2.52"
          speed="fast"
          caption="15 sat/vB · about 10 min"
          action={<ApprovalRowAction label="Edit" />}
        />
      </ApprovalSection>
      <ApprovalSection label="Stays the same" divided>
        <ApprovalAssetRow
          icon={<BtcAvatarIcon size="md" />}
          label="You send"
          qualifier="Exactly, as before"
          amount={<ExactAmount value="0.00300000" symbol="BTC" />}
          fiat="$329.33"
        />
        <ApprovalRecipientRow address={<AddressDisplayer address={depositAddress} />} />
        <ApprovalRow
          label="Change"
          value={<ExactAmount value="0.00408235" symbol="BTC" />}
          caption="Less by the extra fee · back to Native SegWit"
        />
      </ApprovalSection>
      <ApprovalSection label="Details" divided collapsible summary="Replaced transaction ID">
        <ApprovalRow
          stacked
          label="Replaces"
          value={<ApprovalIdentifier>{pendingBtcTxId}</ApprovalIdentifier>}
          caption="Dropped once the new one confirms"
        />
      </ApprovalSection>
    </ApprovalShell>
  );
}

function SpeedUpStacksScreen() {
  return (
    <ApprovalShell
      footer={
        <ApprovalFooter
          primaryLabel="Speed up"
          reversibility="replaceable"
          total={{
            amount: <ExactAmount value="50.002100" symbol="STX" />,
            fiat: '$40.62',
          }}
        />
      }
    >
      <ApprovalHeader requester={leatherApp} account={account1Stx} network={mainnet} />
      <ApprovalIntent
        title="Speed up your STX transfer"
        kind="Same nonce, higher fee · built by Leather"
      />
      <ApprovalSection label="What changes">
        <ApprovalFeeRow
          label="Fee now"
          amount={<ExactAmount value="0.000400" symbol="STX" />}
          fiat={feeUnderOneCent}
          caption="Pending 25 min at nonce 41"
        />
        <ApprovalFeeRow
          label="New fee"
          amount={<ExactAmount value="0.002100" symbol="STX" />}
          fiat={feeUnderOneCent}
          speed="fast"
          caption="Fast"
          action={<ApprovalRowAction label="Edit" />}
        />
        <ApprovalGuarantee kind="strict">
          Only this amount and the new fee can leave your account. The old fee is never charged.
        </ApprovalGuarantee>
      </ApprovalSection>
      <ApprovalSection label="Stays the same" divided>
        <ApprovalAssetRow
          icon={<StxAvatarIcon size="md" />}
          label="You send"
          qualifier="Exactly, as before"
          amount={<ExactAmount value="50.000000" symbol="STX" />}
          fiat="$40.62"
        />
        <ApprovalRecipientRow address={<AddressDisplayer address={stxVaultRecipient} />} />
      </ApprovalSection>
      <ApprovalSection label="Details" divided collapsible summary="Nonce">
        <ApprovalRow label="Nonce" value="41" caption="Same as the pending transfer" />
      </ApprovalSection>
    </ApprovalShell>
  );
}

function SpeedUpSbtcDepositBlockedScreen() {
  return (
    <ApprovalShell
      footer={
        <ApprovalFooter
          primaryLabel="Speed up"
          secondaryLabel="Close"
          blockedReason="A pending sBTC deposit can’t be sped up."
        />
      }
    >
      <ApprovalHeader requester={leatherApp} account={btcSigner} network={mainnet} />
      <ApprovalIntent title="Speed up your sBTC deposit" kind="sBTC deposit · pending on Bitcoin" />
      <ApprovalCaution
        tone="blocking"
        title="This deposit can’t be sped up"
        source="Leather, from the deposit"
      >
        The sBTC signers process the deposit as it was sent, so Leather doesn’t replace it. It still
        confirms at its current fee, and if it isn’t processed, you can reclaim the BTC.
      </ApprovalCaution>
      <ApprovalSection label="Pending deposit">
        <ApprovalAssetRow
          icon={<BtcAvatarIcon size="md" />}
          label="You sent"
          qualifier="On Bitcoin"
          amount={<ExactAmount value="0.01000000" symbol="BTC" />}
          fiat="$1,097.78"
        />
        <ApprovalAssetRow
          icon={<SbtcAvatarIcon size="md" />}
          label="You receive"
          qualifier="At least, on Stacks, after the signer fee"
          amount={<ExactAmount value="0.00996000" symbol="sBTC" />}
          fiat="$1,093.39"
          direction="in"
        />
        <ApprovalFeeRow
          label="Fee now"
          amount={<ExactAmount value="0.00000765" symbol="BTC" />}
          fiat="$0.84"
          caption="5 sat/vB · pending 40 min"
        />
      </ApprovalSection>
      <ApprovalSection label="What you can do" divided>
        <ApprovalRow
          stacked
          label="Wait for it to confirm"
          value="sBTC is minted after 1 to 2 Bitcoin blocks"
          caption="Leather shows it in Activity once it arrives"
        />
        <ApprovalRow
          stacked
          label="If it isn’t processed"
          value="Reclaim the BTC"
          caption="After 950 blocks, about 6.6 days"
        />
      </ApprovalSection>
      <ApprovalSection label="Details" divided collapsible summary="Deposit transaction ID">
        <ApprovalRow
          stacked
          label="Deposit"
          value={<ApprovalIdentifier>{pendingBtcTxId}</ApprovalIdentifier>}
          caption={`To ${truncateMiddle(depositAddress, 4)}`}
        />
      </ApprovalSection>
    </ApprovalShell>
  );
}

function CancelStacksScreen() {
  return (
    <ApprovalShell
      footer={
        <ApprovalFooter
          primaryLabel="Cancel transfer"
          primaryIntent="danger"
          outcome="If the transfer confirms first, this cancel fails and costs nothing."
          total={{
            label: 'Cancel fee',
            amount: <ExactAmount value="0.002100" symbol="STX" />,
            fiat: feeUnderOneCent,
          }}
        />
      }
    >
      <ApprovalHeader requester={leatherApp} account={account1Stx} network={mainnet} />
      <ApprovalIntent
        title="Cancel your STX transfer"
        kind="Same nonce, higher fee · built by Leather"
      />
      <ApprovalSection label="What changes">
        <ApprovalRow
          label="Replaces"
          value="Nonce 41"
          caption="Your pending transfer · matched by Leather to the one you signed"
        />
        <ApprovalFeeRow
          label="Fee now"
          amount={<ExactAmount value="0.000400" symbol="STX" />}
          fiat={feeUnderOneCent}
          caption="Pending 25 min at nonce 41"
        />
        <ApprovalFeeRow
          label="Cancel fee"
          amount={<ExactAmount value="0.002100" symbol="STX" />}
          fiat={feeUnderOneCent}
          speed="fast"
          caption="Fast"
          action={<ApprovalRowAction label="Edit" />}
        />
        <ApprovalGuarantee kind="strict">
          Only the cancel fee can leave your account. The old fee is never charged.
        </ApprovalGuarantee>
      </ApprovalSection>
      <ApprovalSection label="No longer goes out" divided>
        <ApprovalAssetRow
          icon={<StxAvatarIcon size="md" />}
          label="Stays with you"
          qualifier="Not sent"
          amount={<ExactAmount value="50.000000" symbol="STX" />}
          fiat="$40.62"
        />
        <ApprovalRecipientRow
          label="Was going to"
          address={<AddressDisplayer address={stxVaultRecipient} />}
        />
      </ApprovalSection>
      <ApprovalSection label="Details" divided collapsible summary="Nonce and replacement">
        <ApprovalRow label="Nonce" value="41" caption="Same as the pending transfer" />
        <ApprovalRow
          stacked
          label="Replaced with"
          value={<AddressDisplayer address={stacksBurnAddress} />}
          caption="0.000001 STX to the burn address, so the nonce is used"
        />
      </ApprovalSection>
    </ApprovalShell>
  );
}

export const speedUpScenarios: Scenario[] = [
  {
    id: 'speed-up-bitcoin',
    family: 'bitcoin',
    label: 'Speed up a Bitcoin send',
    method: 'Speed up · replace-by-fee (BIP-125)',
    refs: ['#2587'],
    securityRefs: [19, 145],
    events: [
      viewed('speedUp', 'bitcoin_send', 'none'),
      decided('approve', '10_to_30s'),
      resulted('broadcast'),
    ],
    note: 'Increasing the fee from transaction details opens a new approval showing the fee now and the new fee side by side, each with its rate, and a second block for what stays the same, so the amount and recipient read as unchanged. The footer total is the extra fee only, which comes out of your change; the replaced transaction is named in details and is dropped once the new one confirms. The new rate has to beat the old one by at least the network’s minimum bump. When replace-by-fee isn’t possible, for example a PSBT a site built with inputs that aren’t yours, the same button would offer a child-pays-for-parent: a second transaction that spends your change with a high enough fee to pull both through, shown as its own send with its own fee. It’s not eligible either once the send confirms. Today Leather has an Increase fee action in Activity for Bitcoin sends that opens its own form.',
    render() {
      return <SpeedUpBitcoinScreen />;
    },
  },
  {
    id: 'speed-up-stacks',
    family: 'transfer',
    label: 'Speed up a Stacks transfer',
    method: 'Speed up · same nonce, higher fee',
    refs: ['#2587'],
    securityRefs: [126],
    events: [
      viewed('speedUp', 'transfer', 'none'),
      decided('approve', '3_to_10s'),
      resulted('broadcast'),
    ],
    note: 'On Stacks a pending transaction is replaced by signing the same one again at the same nonce with a higher fee, so the screen reads like the Bitcoin one: fee now and new fee, then what stays the same, with the nonce in details. Only one of the two can confirm, and a fee is charged only for the one that does, so the total counts the new fee once. If the pending transaction confirms first, this one fails at broadcast and Leather says so on the result screen. Today Leather offers Increase fee for pending Stacks transactions in Activity. Open question: the minimum bump the Stacks mempool accepts for a replacement.',
    render() {
      return <SpeedUpStacksScreen />;
    },
  },
  {
    id: 'speed-up-sbtc-deposit-blocked',
    family: 'bitcoin',
    label: 'Speed up isn’t offered for a pending sBTC deposit',
    method: 'Speed up · sBTC deposit · not available',
    refs: ['#2587', '#2719'],
    securityRefs: [136],
    note: 'Speed up and cancel replace a pending transaction with a new one. A pending sBTC deposit is processed by the sBTC signers as it was sent, so Leather doesn’t offer a replacement for it: the activity row leaves the action out, and if this screen is reached it is blocked, says why, and says what to do instead. The deposit still confirms at its fee; if the signers never process it, the reclaim path in the deposit script returns the BTC after the wait. Values follow the sbtc-deposit example.',
    render() {
      return <SpeedUpSbtcDepositBlockedScreen />;
    },
  },
  {
    id: 'cancel-stacks',
    family: 'transfer',
    label: 'Cancel a pending Stacks transfer',
    method: 'Cancel · same nonce, higher fee',
    refs: ['#2587'],
    securityRefs: [149],
    note: 'The cancel version of Speed up a Stacks transfer. Leather signs a tiny transfer to the burn address at the same nonce with a higher fee, so only one of the two can confirm. The screen names the nonce being replaced and ties it to the transfer you signed, rather than to whatever the network reports as next, shows the fee now and the cancel fee, and lists the amount and recipient under No longer goes out. The total is the cancel fee only. If the original confirms first, the cancel fails at broadcast and the result screen says the transfer went out.',
    render() {
      return <CancelStacksScreen />;
    },
  },
];
