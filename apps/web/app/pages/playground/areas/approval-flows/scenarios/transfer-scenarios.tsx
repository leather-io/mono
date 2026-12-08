import { styled } from 'leather-styles/jsx';

import {
  AddressDisplayer,
  Avatar,
  PlaceholderIcon,
  SbtcAvatarIcon,
  StxAvatarIcon,
} from '@leather.io/ui';

import { decided, resulted, viewed } from '../approval-flows.events';
import { ApprovalFooter } from '../pattern/approval-footer';
import { noFiatPrice } from '../pattern/approval-format';
import { ApprovalHeader } from '../pattern/approval-header';
import { ApprovalCallout } from '../pattern/approval-notices';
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
import type { ApprovalAccount } from '../pattern/approval-types';
import {
  account1,
  account1Sbtc,
  account1Stx,
  contracts,
  explorer,
  feeUnderOneCent,
  gamma,
  mainnet,
  stxRecipient,
} from './fixtures';
import type { Scenario } from './scenario';

const unpricedToken = {
  symbol: 'PLUM',
  contractId: 'SP3D6PV2ACBPEKYJTCMH7HEN02KP87QSP8KTEH335.plum-token',
};

const unpricedTokenAccount1: ApprovalAccount = {
  ...account1,
  balance: { amount: '8,400.000000', symbol: unpricedToken.symbol },
};

const sip10Recipient = 'SP2F8VNY5K3T9QH6RAW0XJ4ZDMC7EB1GPSN3KHT8V';
const sip9Recipient = 'SP1K9TWBZ4HNDX7ME2QAVR0JC5G8FSY3P6NTKWB2D';
const nftCollection = 'SP2KAF9RF86PVX3NEE27DFV1CQX0T4WGR41X3S45C.bitcoin-monkeys';
const contractRecipient = 'SP3QXJ7T4W1ZP8Y9BQ2KGF5R6V0NMHC4DAE8S1TKR.vault-escrow-v1';
const testnetRecipient = 'ST2F8VNY5K3T9QH6RAW0XJ4ZDMC7EB1GPSN3KHT8V';

interface FeeLineProps {
  value: string;
}

function FeeLine({ value }: FeeLineProps) {
  return (
    <styled.span display="block">
      + <ExactAmount value={value} symbol="STX" />
    </styled.span>
  );
}

export const transferScenarios: Scenario[] = [
  {
    id: 'transfer-stx-large',
    family: 'transfer',
    label: 'Send STX, large amount',
    method: 'stx_transferStx',
    captureId: '06-stx-transfer-stx',
    refs: ['#2587'],
    events: [
      viewed('stx_transferStx', 'transfer', 'none'),
      decided('approve', '10_to_30s'),
      resulted('broadcast'),
    ],
    note: 'Exact amounts, never “1.23M STX”. The amount leads the screen, trailing zeros are dimmed rather than dropped, and the recipient is a full grouped address because people compare it character by character.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Send"
              reversibility="once-confirmed"
              total={{
                amount: <ExactAmount value="1,234,999.003000" symbol="STX" />,
                fiat: '$1,003,313.19',
              }}
            />
          }
        >
          <ApprovalHeader requester={explorer} account={account1Stx} network={mainnet} />
          <ApprovalIntent title="Send STX" kind="STX transfer · built by Leather" />
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<StxAvatarIcon size="md" />}
              label="You send"
              qualifier="Exactly"
              amount={<ExactAmount value="1,234,999.000000" symbol="STX" />}
              fiat="$1,003,313.19"
            />
            <ApprovalRecipientRow
              address={<AddressDisplayer address={stxRecipient} />}
              caption="Memo: invoice 0042"
            />
            <ApprovalFeeRow
              amount={<ExactAmount value="0.003000" symbol="STX" />}
              fiat={feeUnderOneCent}
              speed="standard"
              caption="Standard"
              action={<ApprovalRowAction label="Edit" />}
            />
          </ApprovalSection>
          <ApprovalSection label="Details" divided collapsible summary="Signing address">
            <ApprovalRow
              stacked
              label="Signing address"
              value={<AddressDisplayer address={account1Stx.address} />}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'transfer-stx-no-memo',
    family: 'transfer',
    label: 'Send STX with no memo',
    method: 'stx_transferStx · memo empty',
    refs: ['#3039'],
    events: [
      viewed('stx_transferStx', 'transfer', 'none'),
      decided('approve', '3_to_10s'),
      resulted('broadcast'),
    ],
    note: 'When a transfer has no memo, the Memo row reads No memo in subdued ink, the colour used for placeholders, so it reads as nothing set rather than a value or a row that failed to load. Mobile shows a blank Memo row today. A real memo sits in primary ink, so the two never look alike.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Send"
              reversibility="once-confirmed"
              total={{
                amount: <ExactAmount value="250.003000" symbol="STX" />,
                fiat: '$203.10',
              }}
            />
          }
        >
          <ApprovalHeader requester={explorer} account={account1Stx} network={mainnet} />
          <ApprovalIntent title="Send STX" kind="STX transfer · built by Leather" />
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<StxAvatarIcon size="md" />}
              label="You send"
              qualifier="Exactly"
              amount={<ExactAmount value="250.000000" symbol="STX" />}
              fiat="$203.10"
            />
            <ApprovalRecipientRow address={<AddressDisplayer address={stxRecipient} />} />
            <ApprovalFeeRow
              amount={<ExactAmount value="0.003000" symbol="STX" />}
              fiat={feeUnderOneCent}
              speed="standard"
              caption="Standard"
              action={<ApprovalRowAction label="Edit" />}
            />
          </ApprovalSection>
          <ApprovalSection label="Details" divided collapsible summary="Memo and signing address">
            <ApprovalRow
              label="Memo"
              value={<styled.span color="ink.text-subdued">No memo</styled.span>}
            />
            <ApprovalRow
              stacked
              label="Signing address"
              value={<AddressDisplayer address={account1Stx.address} />}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'transfer-sip10',
    family: 'transfer',
    label: 'Send a SIP-10 token (sBTC)',
    method: 'stx_transferSip10Ft · deny mode, built by Leather',
    refs: ['#2624', '#2995'],
    securityRefs: [45, 147, 27],
    note: 'A token transfer reads like the STX one: the amount in the movement row, sBTC to 8 decimals priced as sBTC, and the kind line says when Leather recognises the token contract, so a look-alike cannot pass for it; the contract and its deployer sit in details. Today this screen is titled “Sign transaction”, shows the amount only in the post-condition row and as a raw uint argument, and prices the base units as STX in the total. The total now keeps the token and the STX fee on separate lines instead of converting one into the other.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Send"
              reversibility="once-confirmed"
              total={{
                amount: (
                  <>
                    <styled.span display="block">
                      <ExactAmount value="0.02500000" symbol="sBTC" />
                    </styled.span>
                    <FeeLine value="0.003000" />
                  </>
                ),
                fiat: '$2,744.45',
              }}
            />
          }
        >
          <ApprovalHeader requester={explorer} account={account1Sbtc} network={mainnet} />
          <ApprovalIntent title="Send sBTC" kind="sBTC transfer · token recognised by Leather" />
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<SbtcAvatarIcon size="md" />}
              label="You send"
              qualifier="Exactly"
              amount={<ExactAmount value="0.02500000" symbol="sBTC" />}
              fiat="$2,744.45"
            />
            <ApprovalRecipientRow address={<AddressDisplayer address={sip10Recipient} />} />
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
            summary="Token contract and function"
          >
            <ApprovalContractRow
              label="Token contract"
              contractId={contracts.sbtcToken}
              caption="recognised by Leather"
            />
            <ApprovalRow
              label="Function"
              value={<ApprovalIdentifier>transfer</ApprovalIdentifier>}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'transfer-sip10-no-price',
    family: 'transfer',
    label: 'Send a SIP-10 token with no price',
    method: 'stx_transferSip10Ft · 6-decimal token, price lookup failed',
    refs: ['#2624', '#2995'],
    securityRefs: [45],
    events: [
      viewed('stx_transferSip10Ft', 'transfer', 'note'),
      decided('approve', '3_to_10s'),
      resulted('broadcast'),
    ],
    note: `A token Leather has no USD price for, with 6 decimals rather than sBTC’s 8. The amount is read in the token’s own decimals, so 1,250.500000 ${unpricedToken.symbol} is exactly what moves, never its base units read as STX. Where a token price would go it says No price, as on No price for the asset, and the total says No price too instead of inventing a value; the STX fee keeps its own line and its own price. Today the total prices the token’s base units as STX, which also produced a false insufficient balance.`,
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Send"
              reversibility="once-confirmed"
              total={{
                amount: (
                  <>
                    <styled.span display="block">
                      <ExactAmount value="1,250.500000" symbol={unpricedToken.symbol} />
                    </styled.span>
                    <FeeLine value="0.003000" />
                  </>
                ),
                fiat: noFiatPrice,
              }}
            />
          }
        >
          <ApprovalHeader requester={explorer} account={unpricedTokenAccount1} network={mainnet} />
          <ApprovalIntent
            title={`Send ${unpricedToken.symbol}`}
            kind={`${unpricedToken.symbol} transfer · built by Leather`}
          />
          <ApprovalCallout title={`USD price unavailable for ${unpricedToken.symbol}`}>
            The {unpricedToken.symbol} amount is exact, to its 6 decimals.
          </ApprovalCallout>
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<Avatar size="md" icon={<PlaceholderIcon />} />}
              label="You send"
              qualifier="Exactly"
              amount={<ExactAmount value="1,250.500000" symbol={unpricedToken.symbol} />}
              fiat={noFiatPrice}
            />
            <ApprovalRecipientRow address={<AddressDisplayer address={sip10Recipient} />} />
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
            summary="Token contract and function"
          >
            <ApprovalContractRow label="Token contract" contractId={unpricedToken.contractId} />
            <ApprovalRow
              label="Function"
              value={<ApprovalIdentifier>transfer</ApprovalIdentifier>}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'transfer-sip10-to-contract',
    family: 'transfer',
    label: 'Send a SIP-10 token to a contract',
    method: 'stx_transferSip10Ft · recipient is a contract principal',
    securityRefs: [143],
    events: [
      viewed('stx_transferSip10Ft', 'transfer', 'none'),
      decided('approve', '10_to_30s'),
      resulted('broadcast'),
    ],
    note: 'A token can go to a contract as well as to an address. When it does, the To row stays on the main view and shows the full contract id, the address and the contract name, so the recipient is never shortened to its address part or moved into details. The same holds for an NFT transfer to a contract.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Send"
              reversibility="once-confirmed"
              total={{
                amount: (
                  <>
                    <styled.span display="block">
                      <ExactAmount value="0.02500000" symbol="sBTC" />
                    </styled.span>
                    <FeeLine value="0.003000" />
                  </>
                ),
                fiat: '$2,744.45',
              }}
            />
          }
        >
          <ApprovalHeader requester={explorer} account={account1Sbtc} network={mainnet} />
          <ApprovalIntent title="Send sBTC" kind="sBTC transfer · token recognised by Leather" />
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<SbtcAvatarIcon size="md" />}
              label="You send"
              qualifier="Exactly"
              amount={<ExactAmount value="0.02500000" symbol="sBTC" />}
              fiat="$2,744.45"
            />
            <ApprovalRecipientRow
              address={<ApprovalIdentifier principal>{contractRecipient}</ApprovalIdentifier>}
              caption="A contract"
            />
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
            summary="Token contract and function"
          >
            <ApprovalContractRow
              label="Token contract"
              contractId={contracts.sbtcToken}
              caption="recognised by Leather"
            />
            <ApprovalRow
              label="Function"
              value={<ApprovalIdentifier>transfer</ApprovalIdentifier>}
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'transfer-recipient-other-network',
    family: 'transfer',
    label: 'Recipient address is for another network',
    method: 'stx_transferStx · Testnet recipient on a Mainnet transfer',
    securityRefs: [140],
    events: [viewed('stx_transferStx', 'transfer', 'blocking'), decided('cancel', '3_to_10s')],
    note: 'Every Stacks address belongs to one network. When the recipient is an address for a different network than the transfer, here a Testnet address on a Mainnet transfer, Leather stops and says so on the recipient row itself, and the footer repeats the reason. Nothing is converted or sent anyway, and Cancel stays.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Send"
              total={{
                amount: <ExactAmount value="250.003000" symbol="STX" />,
                fiat: '$203.10',
              }}
              blockedReason="The recipient is a Testnet address. This transfer is on Mainnet."
            />
          }
        >
          <ApprovalHeader requester={explorer} account={account1Stx} network={mainnet} />
          <ApprovalIntent title="Send STX" kind="STX transfer · built by Leather" />
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<StxAvatarIcon size="md" />}
              label="You send"
              qualifier="Exactly"
              amount={<ExactAmount value="250.000000" symbol="STX" />}
              fiat="$203.10"
            />
            <ApprovalRecipientRow
              address={<AddressDisplayer address={testnetRecipient} />}
              caption="Testnet address · can’t receive on Mainnet"
            />
            <ApprovalFeeRow
              amount={<ExactAmount value="0.003000" symbol="STX" />}
              fiat={feeUnderOneCent}
              speed="standard"
              caption="Standard"
            />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
  {
    id: 'transfer-sip9',
    family: 'transfer',
    label: 'Send an NFT (SIP-9)',
    method: 'stx_transferSip9Nft · deny mode, built by Leather',
    refs: ['#2587'],
    securityRefs: [82],
    note: 'The NFT is named in the title and its token ID sits under the collection name, because two items in one collection differ only by that number. Today the post condition shows a three-letter ticker and no ID, which only appears as a raw function argument. Leather builds the transfer and its post condition, so the guarantee is strict and the total is the item plus the STX fee.',
    render() {
      return (
        <ApprovalShell
          footer={
            <ApprovalFooter
              primaryLabel="Send"
              reversibility="once-confirmed"
              total={{
                amount: (
                  <>
                    <styled.span display="block">Bitcoin Monkeys #1234</styled.span>
                    <FeeLine value="0.003000" />
                  </>
                ),
              }}
            />
          }
        >
          <ApprovalHeader requester={gamma} account={account1Stx} network={mainnet} />
          <ApprovalIntent
            title="Send Bitcoin Monkeys #1234"
            kind="NFT transfer · built by Leather"
          />
          <ApprovalSection label="What moves">
            <ApprovalAssetRow
              icon={<Avatar size="md" variant="square" icon={<PlaceholderIcon />} />}
              label="You send"
              qualifier="Exactly this item"
              amount="Bitcoin Monkeys"
              fiat="Token ID 1234"
            />
            <ApprovalRecipientRow address={<AddressDisplayer address={sip9Recipient} />} />
            <ApprovalFeeRow
              amount={<ExactAmount value="0.003000" symbol="STX" />}
              fiat={feeUnderOneCent}
              speed="standard"
              caption="Standard"
              action={<ApprovalRowAction label="Edit" />}
            />
          </ApprovalSection>
          <ApprovalSection label="Details" divided collapsible summary="Collection and token ID">
            <ApprovalContractRow label="Collection" contractId={nftCollection} />
            <ApprovalRow label="Token ID" value={<ApprovalIdentifier>u1234</ApprovalIdentifier>} />
          </ApprovalSection>
        </ApprovalShell>
      );
    },
  },
];
