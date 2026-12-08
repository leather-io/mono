import { SbtcAvatarIcon, StxAvatarIcon } from '@leather.io/ui';

import {
  cautionShown,
  decided,
  frictionCompleted,
  resulted,
  viewed,
} from '../approval-flows.events';
import { ApprovalFooter } from '../pattern/approval-footer';
import { ApprovalHeader } from '../pattern/approval-header';
import { ApprovalCaution } from '../pattern/approval-notices';
import {
  ApprovalAssetRow,
  ApprovalContractRow,
  ApprovalFeeRow,
  ApprovalRow,
  ApprovalRowAction,
  ExactAmount,
} from '../pattern/approval-rows';
import { ApprovalIntent, ApprovalSection, ApprovalShell } from '../pattern/approval-shell';
import { BitflowSwapDetails } from './bitflow-swap-details';
import { ClaimRewardsScreen } from './contract-call-scenarios';
import {
  account1Stx,
  bitflow,
  bitflowQuote,
  contracts,
  feeUnderOneCent,
  mainnet,
} from './fixtures';
import type { Scenario } from './scenario';

interface SwapReviewProps {
  state: 'quoted' | 'likely-fail' | 'minimum-only';
}

function SwapReview({ state }: SwapReviewProps) {
  const isLikelyFail = state === 'likely-fail';
  return (
    <ApprovalShell
      footer={
        <ApprovalFooter
          primaryLabel="Approve"
          confirmation={
            isLikelyFail
              ? { mode: 'acknowledge', statement: 'I understand the fee is paid even if it fails' }
              : undefined
          }
          total={{
            amount: <ExactAmount value="1,000.003000" symbol="STX" />,
            fiat: '$812.40',
          }}
        />
      }
    >
      <ApprovalHeader requester={bitflow} account={account1Stx} network={mainnet} />
      <ApprovalIntent
        title="Swap STX for sBTC"
        kind="Contract call · Bitflow swap, recognised by Leather"
      />
      {isLikelyFail && (
        <ApprovalCaution
          title="Swap likely to fail"
          source="the example simulation"
          details="The minimum receive condition failed in this example. The pool price can change before confirmation."
        >
          If the swap fails on-chain, you receive no sBTC and still pay the network fee.
        </ApprovalCaution>
      )}
      <ApprovalSection label="What moves" isSwap>
        <ApprovalAssetRow
          icon={<StxAvatarIcon size="md" />}
          label="You send"
          qualifier="Exactly"
          amount={<ExactAmount value="1,000.000000" symbol="STX" />}
          fiat="$812.40"
        />
        {state === 'quoted' ? (
          <ApprovalAssetRow
            icon={<SbtcAvatarIcon size="md" />}
            label="Estimated to receive"
            amount={<ExactAmount value="0.00741000" symbol="sBTC" />}
            fiat="≈ $813.46"
            qualifier="Minimum if successful: 0.00735000 sBTC"
            direction="in"
            estimateSource={bitflowQuote}
          />
        ) : (
          <ApprovalAssetRow
            icon={<SbtcAvatarIcon size="md" />}
            label="Minimum if successful"
            amount={<ExactAmount value="0.00735000" symbol="sBTC" />}
            fiat="$806.87"
            direction="in"
          />
        )}
        <ApprovalContractRow
          label="Calls"
          contractId={contracts.bitflowSwap}
          caption="Bitflow swap · recognised by Leather"
        />
        <ApprovalFeeRow
          amount={<ExactAmount value="0.003000" symbol="STX" />}
          fiat={feeUnderOneCent}
          speed="standard"
          caption="Standard"
          action={<ApprovalRowAction label="Edit" />}
        />
      </ApprovalSection>
      <BitflowSwapDetails />
    </ApprovalShell>
  );
}

const slippage = {
  minimum: '0.00690000',
  expected: '0.00735000',
  expectedFiat: '≈ $806.87',
  percent: '6.1%',
  priceImpact: '4.2%',
};

function HighSlippageSwap() {
  return (
    <ApprovalShell
      footer={
        <ApprovalFooter
          primaryLabel="Approve"
          confirmation={{
            mode: 'acknowledge',
            statement: `I accept up to ${slippage.percent} less than expected`,
          }}
          total={{
            amount: <ExactAmount value="1,000.003000" symbol="STX" />,
            fiat: '$812.40',
          }}
        />
      }
    >
      <ApprovalHeader requester={bitflow} account={account1Stx} network={mainnet} />
      <ApprovalIntent
        title="Swap STX for sBTC"
        kind="Contract call · Bitflow swap, recognised by Leather"
      />
      <ApprovalCaution
        title={`You could get ${slippage.percent} less than expected`}
        source="the swap’s minimum and Bitflow’s quote"
        details={`This trade moves the pool’s price by ${slippage.priceImpact}. The minimum, rather than the quote, is enforced on-chain.`}
      >
        You accept as little as {slippage.minimum} sBTC. Check the minimum before approving.
      </ApprovalCaution>
      <ApprovalSection label="What moves" isSwap>
        <ApprovalAssetRow
          icon={<StxAvatarIcon size="md" />}
          label="You send"
          qualifier="Exactly"
          amount={<ExactAmount value="1,000.000000" symbol="STX" />}
          fiat="$812.40"
        />
        <ApprovalAssetRow
          icon={<SbtcAvatarIcon size="md" />}
          label="Estimated to receive"
          qualifier={`Minimum if successful: ${slippage.minimum} sBTC`}
          amount={<ExactAmount value={slippage.expected} symbol="sBTC" />}
          fiat={slippage.expectedFiat}
          direction="in"
          estimateSource={bitflowQuote}
        />
        <ApprovalFeeRow
          amount={<ExactAmount value="0.003000" symbol="STX" />}
          fiat={feeUnderOneCent}
          speed="standard"
          caption="Standard"
          action={<ApprovalRowAction label="Edit" />}
        />
      </ApprovalSection>
      <ApprovalSection label="Details" divided collapsible summary="Price impact, contract">
        <ApprovalRow
          label="Price impact"
          value={slippage.priceImpact}
          caption="From Bitflow’s quote"
        />
        <ApprovalContractRow label="Contract" contractId={contracts.bitflowSwap} />
      </ApprovalSection>
    </ApprovalShell>
  );
}

export const simulationScenarios: Scenario[] = [
  {
    id: 'contract-call-estimated',
    family: 'contract-call',
    label: 'Swap with a Bitflow quote',
    method: 'stx_callContract · deny mode · matching Bitflow quote',
    refs: ['#2587'],
    securityRefs: [12],
    note: 'This example uses a matching Bitflow quote for the estimated receipt and the transaction’s minimum for the successful swap. The quote can change before confirmation. The send side reads Exactly because the transaction caps it at the amount entered, and the contract being called is named on the main view, not only in Details. The same holds for a swap started inside Leather.',
    render() {
      return <SwapReview state="quoted" />;
    },
  },
  {
    id: 'contract-call-likely-fail',
    family: 'contract-call',
    label: 'Swap likely to fail (simulation concept)',
    method: 'stx_callContract · deny mode · example simulation',
    refs: ['#2587', '#2659'],
    events: [
      viewed('stx_callContract', 'contract_call', 'caution', true),
      cautionShown('dry_run'),
      frictionCompleted('acknowledge'),
      decided('cancel', '10_to_30s'),
    ],
    note: 'Future simulation concept with a mocked minimum-condition failure. A failed simulation can identify the condition without reporting an exact pool payout. The approval shows the enforced minimum and explains the fee if the transaction fails on-chain.',
    render() {
      return <SwapReview state="likely-fail" />;
    },
  },
  {
    id: 'contract-call-strict-unlisted-likely-fail',
    family: 'contract-call',
    label: 'Claim with nothing listed, likely to fail (simulation concept)',
    method: 'stx_callContract · deny mode, no post conditions · example simulation',
    refs: ['#2659', '#2326', '#2700'],
    events: [
      viewed('stx_callContract', 'contract_call', 'caution', true),
      cautionShown('dry_run'),
      frictionCompleted('acknowledge'),
      decided('cancel', '10_to_30s'),
    ],
    note: 'Future simulation concept, mocked, of the failure in #2659: a reward claim sent in deny mode with no post conditions. Strict with nothing listed means no asset transfers are permitted, so when the contract pays out sBTC the chain cancels the transaction and the fee is still spent. The quiet Strict line states the rule; the caution, sourced to the dry run, says the contract moves an asset that isn’t listed and what that costs, and Approve asks for the same acknowledgement as the failing swap. The detail points at the two fixes, listing the reward or sending it as Your account only. Without a simulation, only the Strict line would show.',
    render() {
      return <ClaimRewardsScreen mode="strict" />;
    },
  },
  {
    id: 'contract-call-simulation-unavailable',
    family: 'contract-call',
    label: 'Site swap with minimum only',
    method: 'stx_callContract · deny mode · no matching quote',
    refs: ['#2587'],
    note: 'A site-requested swap can specify a minimum without supplying a matching quote. The approval shows the minimum that applies if the swap succeeds.',
    render() {
      return <SwapReview state="minimum-only" />;
    },
  },
  {
    id: 'swap-high-slippage',
    family: 'contract-call',
    label: 'Swap that allows a large price drop',
    method: 'stx_callContract · deny mode · minimum 6.1% under the quote',
    refs: ['#2587'],
    events: [
      viewed('stx_callContract', 'contract_call', 'caution', true),
      cautionShown('quote'),
      frictionCompleted('acknowledge'),
      decided('approve', '30_to_120s'),
      resulted('broadcast'),
    ],
    note: 'The estimated receipt comes from Bitflow’s quote. The minimum comes from the transaction. This example asks for acknowledgement because the minimum is 6.1% below the quote.',
    render() {
      return <HighSlippageSwap />;
    },
  },
];
