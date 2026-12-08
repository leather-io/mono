import { styled } from 'leather-styles/jsx';

import { SbtcAvatarIcon, StxAvatarIcon } from '@leather.io/ui';

import {
  cautionShown,
  decided,
  detailsOpened,
  frictionCompleted,
  resulted,
  viewed,
} from '../approval-flows.events';
import { type ApprovalArgument, ApprovalArgumentRow } from '../pattern/approval-argument-row';
import { ApprovalDetailGroup, ApprovalDetailGroups } from '../pattern/approval-detail-group';
import { ApprovalFooter } from '../pattern/approval-footer';
import { displayOrigin } from '../pattern/approval-format';
import { ApprovalHeader } from '../pattern/approval-header';
import { RequesterIcon } from '../pattern/approval-identity';
import {
  ApprovalCallout,
  ApprovalCaution,
  ApprovalGuarantee,
  ApprovalInlineAction,
  ApprovalNote,
} from '../pattern/approval-notices';
import {
  ApprovalAssetRow,
  ApprovalFeeRow,
  ApprovalIdentifier,
  ApprovalRow,
  ApprovalRowAction,
  ExactAmount,
} from '../pattern/approval-rows';
import { ApprovalIntent, ApprovalSection, ApprovalShell } from '../pattern/approval-shell';
import { ApprovalPanel } from '../pattern/approval-tray';
import type { ApprovalRequester } from '../pattern/approval-types';
import { BitflowSwapDetails } from './bitflow-swap-details';
import { ContractRawTransaction } from './contract-raw-transaction';
import {
  account1,
  account1Stx,
  bitflow,
  contracts,
  explorer,
  feeUnderOneCent,
  leatherApp,
  mainnet,
  stxRecipient,
  vaultAccount,
  zest,
} from './fixtures';
import type { Scenario } from './scenario';

const lottoSite: ApprovalRequester = {
  origin: 'https://app.lottostx.xyz',
  connection: 'connected',
};

const lottoContract = 'SP3QXJ7T4W1ZP8Y9BQ2KGF5R6V0NMHC4DAE8S1TKR.lotto-v2';
const deployedContract = `${account1.address}.my-token`;

function contractName(contractId: string) {
  return contractId.split('.')[1] ?? contractId;
}

const myTokenSource = `(impl-trait 'SP3FBR2AGK5H9QBDH3EEN6DF8EK8JY7RX8QJ5SVTE.sip-010-trait-ft-standard.sip-010-trait)

(define-fungible-token my-token u1000000000000000)

(define-constant contract-owner tx-sender)
(define-constant err-owner-only (err u100))
(define-constant err-not-token-owner (err u101))

(define-public (transfer (amount uint) (sender principal) (recipient principal) (memo (optional (buff 34))))
  (begin
    (asserts! (is-eq tx-sender sender) err-not-token-owner)
    (try! (ft-transfer? my-token amount sender recipient))
    (match memo to-print (print to-print) 0x)
    (ok true)))

(define-read-only (get-name)
  (ok "My Token"))

(define-read-only (get-symbol)
  (ok "MYT"))

(define-read-only (get-decimals)
  (ok u6))

(define-read-only (get-balance (who principal))
  (ok (ft-get-balance my-token who)))

(define-read-only (get-total-supply)
  (ok (ft-get-supply my-token)))

(define-read-only (get-token-uri)
  (ok none))

(define-public (mint (amount uint) (recipient principal))
  (begin
    (asserts! (is-eq tx-sender contract-owner) err-owner-only)
    (ft-mint? my-token amount recipient)))`;

const myTokenLineCount = myTokenSource.split('\n').length;

const stakeArguments: ApprovalArgument[] = [
  { name: 'signer-manager', value: contracts.signerManager, type: 'principal' },
  {
    name: 'amount-ustx',
    value: 'u5000000000',
    type: 'uint',
    decoded: <ExactAmount value="5,000.000000" symbol="STX" />,
  },
  { name: 'num-cycles', value: 'u12', type: 'uint' },
];

const payoutArguments: ApprovalArgument[] = [
  { name: 'recipient', value: stxRecipient, type: 'principal' },
  { name: 'round', value: 'u88', type: 'uint' },
];

const claimRewardsArguments: ApprovalArgument[] = [
  { name: 'staker', value: account1.address, type: 'principal' },
  { name: 'reward-cycle', value: 'u131', type: 'uint' },
  { name: 'bond-index', value: 'none', type: 'optional' },
];

interface StakeScreenProps {
  isVault?: boolean;
}

function StakeScreen({ isVault }: StakeScreenProps) {
  const fee = isVault ? '0.004800' : '0.003000';
  const title = isVault ? 'Propose staking STX with Fast Pool' : 'Stake STX with Fast Pool';
  const kind = isVault
    ? 'Vault proposal · PoX-5 staking, recognised by Leather'
    : 'Contract call · PoX-5 staking, recognised by Leather';
  return (
    <ApprovalShell
      footer={
        <ApprovalFooter
          primaryLabel={isVault ? 'Propose' : 'Approve'}
          reversibility={isVault ? 'proposal' : undefined}
          total={{
            label: isVault ? 'Fee if broadcast' : 'Total spent',
            amount: <ExactAmount value={fee} symbol="STX" />,
            fiat: feeUnderOneCent,
          }}
          secondaryTotal={{
            label: isVault ? 'To lock once broadcast' : 'Locked, stays in your account',
            amount: <ExactAmount value="5,000.000000" symbol="STX" />,
          }}
        />
      }
    >
      <ApprovalHeader
        requester={leatherApp}
        account={isVault ? vaultAccount : account1Stx}
        network={mainnet}
      />
      <ApprovalIntent title={title} kind={kind} />
      {isVault && (
        <ApprovalCallout title="Account 1 signs the proposal now">
          Two of three signers must sign the transaction before the stake can be broadcast.
        </ApprovalCallout>
      )}
      <ApprovalSection label="What moves">
        <ApprovalAssetRow
          icon={<StxAvatarIcon size="md" />}
          label={isVault ? 'Team Treasury locks' : 'You lock'}
          qualifier="Exactly"
          amount={<ExactAmount value="5,000.000000" symbol="STX" />}
          fiat="$4,062.00"
        />
        <ApprovalFeeRow
          amount={<ExactAmount value={fee} symbol="STX" />}
          fiat={feeUnderOneCent}
          speed="standard"
          caption={isVault ? 'Standard for 2 of 3 · paid by the vault' : 'Standard'}
          action={<ApprovalRowAction label="Edit" />}
        />
        <ApprovalGuarantee kind="strict" isStandalone>
          No asset transfers are permitted. Any movement of assets cancels the transaction.
        </ApprovalGuarantee>
      </ApprovalSection>
      <ApprovalSection label="Staking" divided>
        <ApprovalRow
          label="Pool"
          value="Fast Pool"
          caption={contractName(contracts.signerManager)}
        />
        <ApprovalRow
          label="Staked for"
          value="Up to 12 cycles"
          caption="From cycle 132 · unstake at any cycle end"
        />
        <ApprovalRow label="Rewards" value="Paid in sBTC" caption="Claimable each cycle" />
      </ApprovalSection>
      <ApprovalSection label="Details" divided collapsible summary="Contract, arguments, fee">
        <ApprovalDetailGroups>
          <ApprovalDetailGroup label="Call">
            <ApprovalRow
              stacked
              label="Contract"
              value={<ApprovalIdentifier principal>{contracts.pox5}</ApprovalIdentifier>}
            />
            <ApprovalRow label="Function" value={<ApprovalIdentifier>stake</ApprovalIdentifier>} />
          </ApprovalDetailGroup>
          <ApprovalDetailGroup label="Arguments">
            {stakeArguments.map(argument => (
              <ApprovalArgumentRow key={argument.name} argument={argument} />
            ))}
          </ApprovalDetailGroup>
          <ApprovalDetailGroup label="Post conditions">
            <ApprovalRow label="Mode" value="Strict" caption="Encoded as deny" />
            <ApprovalRow
              label="Stake exactly"
              value={<ExactAmount value="5,000.000000" symbol="STX" />}
              caption={isVault ? vaultAccount.vault?.name : account1.name}
            />
          </ApprovalDetailGroup>
          <ApprovalDetailGroup label="Transaction">
            {isVault && (
              <ApprovalRow label="Nonce" value="Assigned when the proposal becomes active" />
            )}
            <ApprovalRow label="Network fee" value={<ExactAmount value={fee} symbol="STX" />} />
          </ApprovalDetailGroup>
        </ApprovalDetailGroups>
      </ApprovalSection>
    </ApprovalShell>
  );
}

const zestSupplyFunction = 'supply';
const zestSupplyNonce = '42';
const zestSupplyAmount = '1,500.000000';
const zestSupplyFee = '0.003000';
const zestSupplyArgument: ApprovalArgument = {
  name: 'amount',
  type: 'uint',
  value: 'u1500000000',
  decoded: <ExactAmount value={zestSupplyAmount} symbol="STX" />,
};

const zestSupplyRawTransaction =
  '00000000010400a46ff88886c2ef9762d970b4d2c63678835bd39d000000000000002a0000000000000bb8000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000030100000001000216a46ff88886c2ef9762d970b4d2c63678835bd39d010000000059682f00021605b65e5089ed1b09b299fe0d910a82e37570781f12626f72726f772d68656c7065722d76322d3106737570706c79000000010100000000000000000000000059682f00';

type ZestSupplyMode = 'account-only' | 'unrestricted';

interface ZestSupplyProps {
  mode: ZestSupplyMode;
}

function ZestSupplyDetails({ mode }: ZestSupplyProps) {
  const isUnrestricted = mode === 'unrestricted';
  return (
    <ApprovalSection label="Details" divided collapsible summary="Contract, function, nonce">
      <ApprovalDetailGroups>
        <ApprovalDetailGroup label="Call">
          <ApprovalRow
            stacked
            label="Contract"
            value={<ApprovalIdentifier principal>{contracts.zestBorrowHelper}</ApprovalIdentifier>}
          />
          <ApprovalRow
            label="Function"
            value={<ApprovalIdentifier>{zestSupplyFunction}</ApprovalIdentifier>}
          />
        </ApprovalDetailGroup>
        <ApprovalDetailGroup label="Arguments">
          <ApprovalArgumentRow argument={zestSupplyArgument} />
        </ApprovalDetailGroup>
        <ApprovalDetailGroup label="Post conditions">
          {isUnrestricted ? (
            <ApprovalRow label="Mode" value="Unrestricted" caption="Sent as allow" />
          ) : (
            <ApprovalRow label="Mode" value="Your account only" caption="Sent as originator" />
          )}
          <ApprovalRow
            label="Listed post condition"
            value={<ExactAmount value={zestSupplyAmount} symbol="STX" />}
            caption="Account 1 sends exactly this amount"
          />
        </ApprovalDetailGroup>
        <ApprovalDetailGroup label="Transaction">
          <ApprovalRow label="Nonce" value={zestSupplyNonce} />
          <ApprovalRow
            label="Network fee"
            value={<ExactAmount value={zestSupplyFee} symbol="STX" />}
          />
        </ApprovalDetailGroup>
        {isUnrestricted && <ContractRawTransaction value={zestSupplyRawTransaction} />}
      </ApprovalDetailGroups>
    </ApprovalSection>
  );
}

function ZestSupplyScreen({ mode }: ZestSupplyProps) {
  const isUnrestricted = mode === 'unrestricted';
  return (
    <ApprovalShell
      footer={
        isUnrestricted ? (
          <ApprovalFooter
            primaryLabel="Approve"
            confirmation={{ mode: 'hold' }}
            total={{
              label: 'Listed total',
              amount: <ExactAmount value="1,500.003000" symbol="STX" />,
              fiat: '$1,218.60',
            }}
            hint={
              <styled.p textStyle="caption.01" color="ink.text-subdued">
                Unlisted transfers are not counted.
              </styled.p>
            }
          />
        ) : (
          <ApprovalFooter
            primaryLabel="Approve"
            total={{
              amount: <ExactAmount value="1,500.003000" symbol="STX" />,
              fiat: '$1,218.60',
            }}
          />
        )
      }
    >
      <ApprovalHeader requester={zest} account={account1Stx} network={mainnet} />
      <ApprovalIntent
        title="Supply STX to Zest"
        kind="Contract call · Zest lending, recognised by Leather"
      />
      {isUnrestricted && (
        <ApprovalGuarantee kind="unrestricted">
          The transfers shown are checked, but this transaction can also move any other assets,
          including from your account, without limit. Only confirm if you fully trust the contract.
        </ApprovalGuarantee>
      )}
      <ApprovalSection label="What moves">
        <ApprovalAssetRow
          icon={<StxAvatarIcon size="md" />}
          label="You send"
          qualifier="Exactly"
          amount={<ExactAmount value={zestSupplyAmount} symbol="STX" />}
          fiat="$1,218.60"
        />
        <ApprovalFeeRow
          amount={<ExactAmount value={zestSupplyFee} symbol="STX" />}
          fiat={feeUnderOneCent}
          speed="standard"
          caption="Standard"
          action={<ApprovalRowAction label="Edit" />}
        />
        {!isUnrestricted && (
          <ApprovalGuarantee kind="account-only">
            Only the transfers shown can move assets out of your account. The contract can still
            move its own assets.
          </ApprovalGuarantee>
        )}
      </ApprovalSection>
      <ZestSupplyDetails mode={mode} />
    </ApprovalShell>
  );
}

type ClaimRewardsMode = 'account-only' | 'strict';

interface ClaimRewardsScreenProps {
  mode: ClaimRewardsMode;
}

export function ClaimRewardsScreen({ mode }: ClaimRewardsScreenProps) {
  const isStrict = mode === 'strict';
  return (
    <ApprovalShell
      footer={
        <ApprovalFooter
          primaryLabel="Approve"
          confirmation={
            isStrict
              ? { mode: 'acknowledge', statement: 'I understand the fee is paid even if it fails' }
              : undefined
          }
          total={{
            amount: <ExactAmount value="0.003000" symbol="STX" />,
            fiat: feeUnderOneCent,
          }}
        />
      }
    >
      <ApprovalHeader requester={leatherApp} account={account1Stx} network={mainnet} />
      <ApprovalIntent
        title="Claim staking rewards for cycle 131"
        kind="Contract call · Fast Pool rewards, recognised by Leather"
      />
      {isStrict && (
        <ApprovalCaution
          title="Claim likely to fail"
          source="the example simulation"
          details="Listing the reward, or sending the claim as Your account only, would let it through."
        >
          The dry run found the contract sending sBTC, which isn’t listed. The transaction would be
          cancelled and you still pay the network fee.
        </ApprovalCaution>
      )}
      <ApprovalSection label="What moves">
        <ApprovalAssetRow
          icon={<SbtcAvatarIcon size="md" />}
          label="Staking reward"
          amount="sBTC"
          fiat="Amount set by the contract"
          direction="in"
        />
        <ApprovalFeeRow
          amount={<ExactAmount value="0.003000" symbol="STX" />}
          fiat={feeUnderOneCent}
          speed="standard"
          caption="Standard"
          action={<ApprovalRowAction label="Edit" />}
        />
        {isStrict ? (
          <ApprovalGuarantee kind="strict" isStandalone>
            No asset transfers are permitted. Any movement of assets cancels the transaction.
          </ApprovalGuarantee>
        ) : (
          <ApprovalGuarantee kind="account-only" isStandalone>
            Nothing leaves your account except the fee. The contract can still move its own assets.
          </ApprovalGuarantee>
        )}
      </ApprovalSection>
      <ApprovalNote>
        The contract pays this reward in sBTC, with no minimum. Anything an app does with it
        afterwards isn’t part of this transaction.
      </ApprovalNote>
      <ApprovalSection label="Details" divided collapsible summary="Contract, arguments, fee">
        <ApprovalDetailGroups>
          <ApprovalDetailGroup label="Call">
            <ApprovalRow
              stacked
              label="Contract"
              value={<ApprovalIdentifier principal>{contracts.signerManager}</ApprovalIdentifier>}
            />
            <ApprovalRow
              label="Function"
              value={<ApprovalIdentifier>claim-staker-rewards</ApprovalIdentifier>}
            />
          </ApprovalDetailGroup>
          <ApprovalDetailGroup label="Arguments">
            {claimRewardsArguments.map(argument => (
              <ApprovalArgumentRow key={argument.name} argument={argument} />
            ))}
          </ApprovalDetailGroup>
          <ApprovalDetailGroup label="Post conditions">
            {isStrict ? (
              <ApprovalRow label="Mode" value="Strict" caption="Encoded as deny" />
            ) : (
              <ApprovalRow label="Mode" value="Your account only" caption="Sent as originator" />
            )}
            <ApprovalRow label="Listed post conditions" value="None" />
          </ApprovalDetailGroup>
          <ApprovalDetailGroup label="Transaction">
            <ApprovalRow
              label="Network fee"
              value={<ExactAmount value="0.003000" symbol="STX" />}
            />
          </ApprovalDetailGroup>
        </ApprovalDetailGroups>
      </ApprovalSection>
    </ApprovalShell>
  );
}

function BitflowSwapScreen() {
  return (
    <ApprovalShell
      footer={
        <ApprovalFooter
          primaryLabel="Approve"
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
          label="You receive"
          qualifier="At least"
          amount={<ExactAmount value="0.00735000" symbol="sBTC" />}
          fiat="$806.87"
          direction="in"
        />
        <ApprovalFeeRow
          amount={<ExactAmount value="0.003000" symbol="STX" />}
          fiat={feeUnderOneCent}
          speed="standard"
          caption="Standard"
          action={<ApprovalRowAction label="Edit" />}
        />
        <ApprovalGuarantee kind="strict">
          Only the transfers shown are allowed, enforced on-chain. Any other movement of assets
          cancels the transaction.
        </ApprovalGuarantee>
      </ApprovalSection>
      <BitflowSwapDetails />
    </ApprovalShell>
  );
}

interface DeployContractScreenProps {
  isSignOnly?: boolean;
}

const deployTotal = {
  amount: <ExactAmount value="0.012000" symbol="STX" />,
  fiat: feeUnderOneCent,
};

export function DeployContractScreen({ isSignOnly }: DeployContractScreenProps) {
  const origin = displayOrigin(explorer.origin);
  return (
    <ApprovalShell
      footer={
        isSignOnly ? (
          <ApprovalFooter
            primaryLabel="Sign"
            reversibility="signed-copy"
            outcome={`${origin} gets the signed deploy and decides when to send it. It stays valid until it’s used.`}
            total={deployTotal}
          />
        ) : (
          <ApprovalFooter primaryLabel="Deploy" total={deployTotal} />
        )
      }
    >
      <ApprovalHeader requester={explorer} account={account1Stx} network={mainnet} />
      <ApprovalIntent
        title={isSignOnly ? 'Sign a deploy of my-token' : 'Deploy my-token'}
        kind={
          isSignOnly
            ? `Contract deploy · built by ${origin}`
            : `Contract deploy · code from ${origin}`
        }
      />
      <ApprovalSection label="What moves">
        <ApprovalFeeRow
          amount={<ExactAmount value="0.012000" symbol="STX" />}
          fiat={feeUnderOneCent}
          icon={<RequesterIcon origin={explorer.origin} size={32} />}
          caption="Set by app"
          action={<ApprovalRowAction label="Edit" />}
          footnote={
            <>
              Leather estimates <ExactAmount value="0.050000" symbol="STX" />.{' '}
              <ApprovalInlineAction label="Use Leather’s estimate" isInline />
            </>
          }
        />
        <ApprovalGuarantee kind="strict" isStandalone>
          No asset transfers are permitted. Any movement of assets cancels the transaction.
        </ApprovalGuarantee>
      </ApprovalSection>
      <ApprovalSection
        label="Details"
        divided
        collapsible
        summary="Contract, Clarity version, code"
      >
        <ApprovalRow
          stacked
          label="Contract id"
          value={<ApprovalIdentifier principal>{deployedContract}</ApprovalIdentifier>}
        />
        <ApprovalRow label="Clarity version" value="Clarity 3" />
        <ApprovalRow label="Post-condition mode" value="Strict" caption="Encoded as deny" />
        <ApprovalRow
          stacked
          label="Code"
          action={
            <styled.span textStyle="caption.01" color="ink.text-subdued">
              {myTokenLineCount} lines
            </styled.span>
          }
          value={
            <ApprovalPanel mono maxHeight="176px">
              {myTokenSource}
            </ApprovalPanel>
          }
        />
      </ApprovalSection>
    </ApprovalShell>
  );
}

export const contractCallScenarios: Scenario[] = [
  {
    id: 'contract-call-known',
    family: 'contract-call',
    label: 'Contract call from a known protocol',
    method: 'stx_callContract · deny mode',
    captureId: '01-stx-call-contract',
    refs: ['#2700', '#2587', '#2326'],
    events: [
      viewed('stx_callContract', 'contract_call', 'none', true),
      decided('approve', '3_to_10s'),
      resulted('broadcast'),
    ],
    note: 'The headline is written by Leather from the decoded call, never by the site. Post conditions become the “what moves” block, phrased as limits, closed by one quiet line that names the mode in plain words, Strict, and says the limits are enforced on-chain: any other movement of assets cancels the transaction. The protocol name, deny, stays in Details. Today the title flips between “Sign contract” and “Sign transaction” on whether post conditions exist, and the total shows only the fee, in US dollars; arguments and the raw transaction now sit one tap away.',
    render() {
      return <BitflowSwapScreen />;
    },
  },
  {
    id: 'contract-call-unknown',
    family: 'contract-call',
    label: 'Contract call Leather does not recognise',
    method: 'stx_callContract · deny mode',
    refs: ['#2700', '#2587', '#2326'],
    events: [
      viewed('stx_callContract', 'contract_call', 'none', false),
      detailsOpened('section'),
      decided('approve', '30_to_120s'),
      resulted('broadcast'),
    ],
    note: 'When the contract is not on the Leather-owned list, the title falls back to the function name and the kind line carries the full contract id, so nothing on screen is the site’s own wording. The neutral callout identifies the unrecognized contract. Post conditions still determine what can move, and the Strict line under them says so in plain words. The list does not exist yet: it needs a small Leather-maintained registry the extension can read.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Approve"
              total={{
                amount: <ExactAmount value="25.003000" symbol="STX" />,
                fiat: '$20.31',
              }}
            />
          }
        >
          <ApprovalHeader requester={lottoSite} account={account1Stx} network={mainnet} />
          <ApprovalIntent
            title="Call enter-draw, sending STX"
            kind={
              <>
                Contract call to <ApprovalIdentifier principal>{lottoContract}</ApprovalIdentifier>
              </>
            }
          />
          <ApprovalCallout title="Leather doesn’t recognize this contract">
            Check the contract address in Details before approving.
          </ApprovalCallout>
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<StxAvatarIcon size="md" />}
              label="You send"
              qualifier="Exactly"
              amount={<ExactAmount value="25.000000" symbol="STX" />}
              fiat="$20.31"
            />
            <ApprovalFeeRow
              amount={<ExactAmount value="0.003000" symbol="STX" />}
              fiat={feeUnderOneCent}
              speed="standard"
              caption="Standard"
              action={<ApprovalRowAction label="Edit" />}
            />
            <ApprovalGuarantee kind="strict">
              Only the transfers shown are allowed, enforced on-chain. Any other movement of assets
              cancels the transaction.
            </ApprovalGuarantee>
          </ApprovalSection>
          <ApprovalSection
            label="Details"
            divided
            collapsible
            summary="Contract, post conditions, fee"
          >
            <ApprovalRow
              stacked
              label="Contract"
              value={<ApprovalIdentifier principal>{lottoContract}</ApprovalIdentifier>}
            />
            <ApprovalRow
              label="Function"
              value={<ApprovalIdentifier>enter-draw</ApprovalIdentifier>}
            />
            <ApprovalRow label="Post-condition mode" value="Strict" caption="Encoded as deny" />
            <ApprovalRow
              label="You send, exactly"
              value={<ExactAmount value="25.000000" symbol="STX" />}
            />
            <ApprovalRow
              label="Network fee"
              value={<ExactAmount value="0.003000" symbol="STX" />}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'contract-call-originator',
    family: 'contract-call',
    label: 'Claim staking rewards, your account only',
    method: 'stx_callContract · originator mode, no post conditions',
    refs: ['#2659', '#2326', '#2700'],
    securityRefs: [59],
    note: 'The claim names Account 1 as the staker and cycle 131 as the reward cycle. Originator mode (SIP-040) is named Your account only, and its line says what it does: nothing leaves your account except the fee, while the contract can still move its own assets. Today this reads “Only the network fee can leave your account”, the same sentence as deny, which is the confusion in #2659. With nothing listed there is no minimum incoming reward; the contract calculates the sBTC reward when the claim runs. One calm note says the reward is paid in sBTC and that anything an app does with it afterwards isn’t part of this transaction, because a user who picked BTC upstream read the sBTC row as a mistake (#2700). Details keeps the protocol name as a caption.',
    render() {
      return <ClaimRewardsScreen mode="account-only" />;
    },
  },
  {
    id: 'contract-call-account-only-listed',
    family: 'contract-call',
    label: 'Contract call, your account only, with listed transfers',
    method: 'stx_callContract · originator mode, post conditions listed',
    refs: ['#2659', '#2326'],
    securityRefs: [59],
    note: 'The same Zest supply sent in originator mode (SIP-040), named Your account only. The listed transfer is the only thing that can leave your account, but the contract can still move its own assets, so the line says both. It stays quiet, like Strict, because your own account is fully covered. Details keeps the protocol name as a caption. The raw transaction is left out because the illustrative bytes are encoded as allow.',
    render() {
      return <ZestSupplyScreen mode="account-only" />;
    },
  },
  {
    id: 'contract-call-allow',
    family: 'contract-call',
    label: 'Contract call in unrestricted mode',
    method: 'stx_callContract · allow mode',
    captureId: '02-stx-call-contract-allow-mode',
    refs: ['#2326'],
    events: [
      viewed('stx_callContract', 'contract_call', 'caution', false),
      cautionShown('allow_mode'),
      frictionCompleted('hold'),
      decided('approve', '10_to_30s'),
      resulted('broadcast'),
    ],
    note: 'Today the allow-mode warning replaces the post-condition list, so the one limit the app did set disappears. Here the mode leads the review as an Unrestricted caution: the transfers shown are still checked, but anything else can move, including from your account. The listed transfer stays in What moves, and Details shows it alongside the protocol name, allow. The raw bytes are an illustrative unsigned transaction generated for this scenario. Approve needs a press and hold, because this is the one mode where anything can leave the account.',
    render() {
      return <ZestSupplyScreen mode="unrestricted" />;
    },
  },
  {
    id: 'contract-call-allow-unlisted',
    family: 'contract-call',
    label: 'Contract call in unrestricted mode, nothing listed',
    method: 'stx_callContract · allow mode, no post conditions',
    refs: ['#2326'],
    events: [
      viewed('stx_callContract', 'contract_call', 'caution', false),
      cautionShown('allow_mode'),
      frictionCompleted('hold'),
      decided('cancel', '10_to_30s'),
    ],
    note: 'Allow mode with no post conditions: nothing on screen limits what can leave the account. The Unrestricted caution leads the review and says so, and What moves holds only the fee, with the footer total labelled as listed so it doesn’t read as everything you could lose. The contract is one Leather doesn’t recognise, so the caution asks you to have verified it; the kind line carries the full contract id instead of a second callout. Approve needs a press and hold, as in the other unrestricted screen.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Approve"
              confirmation={{ mode: 'hold' }}
              total={{
                label: 'Listed total',
                amount: <ExactAmount value="0.003000" symbol="STX" />,
                fiat: feeUnderOneCent,
              }}
              hint={
                <styled.p textStyle="caption.01" color="ink.text-subdued">
                  Unlisted transfers are not counted.
                </styled.p>
              }
            />
          }
        >
          <ApprovalHeader requester={lottoSite} account={account1Stx} network={mainnet} />
          <ApprovalIntent
            title="Call claim-prize"
            kind={
              <>
                Contract call to <ApprovalIdentifier principal>{lottoContract}</ApprovalIdentifier>
              </>
            }
          />
          <ApprovalGuarantee kind="unrestricted">
            This transaction can transfer any of your assets. Only confirm if you trust and have
            verified the contract.
          </ApprovalGuarantee>
          <ApprovalSection label="What moves">
            <ApprovalFeeRow
              amount={<ExactAmount value="0.003000" symbol="STX" />}
              fiat={feeUnderOneCent}
              speed="standard"
              caption="Standard"
              action={<ApprovalRowAction label="Edit" />}
            />
          </ApprovalSection>
          <ApprovalSection
            label="Details"
            divided
            collapsible
            summary="Contract, post conditions, fee"
          >
            <ApprovalRow
              stacked
              label="Contract"
              value={<ApprovalIdentifier principal>{lottoContract}</ApprovalIdentifier>}
            />
            <ApprovalRow
              label="Function"
              value={<ApprovalIdentifier>claim-prize</ApprovalIdentifier>}
            />
            <ApprovalRow label="Post-condition mode" value="Unrestricted" caption="Sent as allow" />
            <ApprovalRow label="Listed post conditions" value="None" />
            <ApprovalRow
              label="Network fee"
              value={<ExactAmount value="0.003000" symbol="STX" />}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'contract-call-address-argument',
    family: 'contract-call',
    label: 'Contract call with an address in its arguments',
    method: 'stx_callContract · originator mode, principal argument, nothing listed',
    securityRefs: [113],
    events: [
      viewed('stx_callContract', 'contract_call', 'note', false),
      detailsOpened('section'),
      decided('approve', '30_to_120s'),
      resulted('broadcast'),
    ],
    note: 'An address passed as an argument is never promoted to a To row. What moves comes only from post conditions, and the address stays in Details under Arguments, with its name and type, labelled as an argument. A contract decides what it does with an address it is given, so when nothing is listed for a call that names one, one calm line says Leather can’t confirm where assets go from the arguments alone.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Approve"
              total={{
                amount: <ExactAmount value="0.003000" symbol="STX" />,
                fiat: feeUnderOneCent,
              }}
            />
          }
        >
          <ApprovalHeader requester={lottoSite} account={account1Stx} network={mainnet} />
          <ApprovalIntent
            title="Call pay-out"
            kind={
              <>
                Contract call to <ApprovalIdentifier principal>{lottoContract}</ApprovalIdentifier>
              </>
            }
          />
          <ApprovalCallout title="Leather can’t confirm where assets go from arguments alone">
            This call names an address, but nothing listed says what moves to it.
          </ApprovalCallout>
          <ApprovalSection label="What moves">
            <ApprovalFeeRow
              amount={<ExactAmount value="0.003000" symbol="STX" />}
              fiat={feeUnderOneCent}
              speed="standard"
              caption="Standard"
              action={<ApprovalRowAction label="Edit" />}
            />
            <ApprovalGuarantee kind="account-only" isStandalone>
              Nothing leaves your account except the fee. The contract can still move its own
              assets.
            </ApprovalGuarantee>
          </ApprovalSection>
          <ApprovalSection label="Details" divided collapsible summary="Contract, arguments, fee">
            <ApprovalDetailGroups>
              <ApprovalDetailGroup label="Call">
                <ApprovalRow
                  stacked
                  label="Contract"
                  value={<ApprovalIdentifier principal>{lottoContract}</ApprovalIdentifier>}
                />
                <ApprovalRow
                  label="Function"
                  value={<ApprovalIdentifier>pay-out</ApprovalIdentifier>}
                />
              </ApprovalDetailGroup>
              <ApprovalDetailGroup label="Arguments">
                {payoutArguments.map(argument => (
                  <ApprovalArgumentRow key={argument.name} argument={argument} />
                ))}
              </ApprovalDetailGroup>
              <ApprovalDetailGroup label="Post conditions">
                <ApprovalRow label="Mode" value="Your account only" caption="Sent as originator" />
                <ApprovalRow label="Listed post conditions" value="None" />
              </ApprovalDetailGroup>
              <ApprovalDetailGroup label="Transaction">
                <ApprovalRow
                  label="Network fee"
                  value={<ExactAmount value="0.003000" symbol="STX" />}
                />
              </ApprovalDetailGroup>
            </ApprovalDetailGroups>
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'contract-call-staking',
    family: 'contract-call',
    label: 'Stake STX with a pool',
    method: 'stx_callContract · pox-5 stake · deny mode',
    refs: ['#2587', '#2710'],
    note: 'Staking locks STX in your account rather than sending it, so the row says You lock and the footer separates the fee that is spent from the 5,000 STX that is locked; today the total shows only the fee. The period reads Up to 12 cycles because the stake can be ended early, and an unstake takes effect at the end of a cycle. The period, start cycle and payout come from the call’s arguments (a BTC payout would read Paid in BTC to bc1…); the pool name needs the web app’s pool list shared with the extension, which does not exist yet. The callout explains the fee-only transfer limit. The exact lock comes from the staking post condition (SIP-045).',
    render() {
      return <StakeScreen />;
    },
  },
  {
    id: 'contract-call-multisig-propose',
    family: 'contract-call',
    label: 'Stake from a vault, as a proposal',
    method: 'stx_callContract · pox-5 stake · deny mode · vault account, propose',
    refs: ['#2587', '#2773', '#2628'],
    events: [
      viewed('stx_callContract', 'vault', 'none', true),
      decided('approve', '30_to_120s'),
      resulted('proposed'),
    ],
    note: 'With a vault connected, the same request becomes a proposal: the header names the vault and who signs, the button says Propose, and one quiet line says Propose signs only the commitment with Account 1’s key. Every transaction signature, including the proposer’s, is collected separately once the proposal is pending; 2 of 3 are required before broadcast. A queued Stacks proposal gets its nonce only when it becomes active, matching the current coordinator. The fee is sized for a 2 of 3 transaction; today it is estimated on a single-signature transaction, and the nonce row shows the parent account’s next nonce while a placeholder is proposed.',
    render() {
      return <StakeScreen isVault />;
    },
  },
  {
    id: 'deploy-contract',
    family: 'contract-call',
    label: 'Deploy a contract',
    method: 'stx_deployContract · deny mode',
    captureId: '03-stx-deploy-contract',
    refs: ['#2587', '#2771', '#2326'],
    securityRefs: [137, 172],
    events: [
      viewed('stx_deployContract', 'deploy', 'note'),
      detailsOpened('section'),
      decided('approve', '30_to_120s'),
      resulted('broadcast'),
    ],
    note: 'The contract id is written out in full, your address plus the name, next to the Clarity version that gets signed. The code sits in a fixed-height panel with a line count, so the fee and buttons never scroll away. The fee the app sent is kept and labelled Set by app, with Leather’s suggestion as an edit; today it is replaced without saying so. Deny mode with nothing listed reads as Strict: no asset transfers are permitted, so any movement of assets cancels the deploy. The protocol name stays in Details.',
    render() {
      return <DeployContractScreen />;
    },
  },
  {
    id: 'contract-call-details-tray',
    family: 'contract-call',
    label: 'Bitflow swap with Details expanded',
    method: 'stx_callContract · deny mode · inline details',
    detailsInitiallyOpen: true,
    refs: ['#2587', '#2700'],
    note: 'Details expands within the review to show the post conditions and their mode, the contract call and its typed arguments, the nonce, the fee, and the raw transaction. Copy the raw bytes to compare them on another device.',
    render() {
      return <BitflowSwapScreen />;
    },
  },
];
