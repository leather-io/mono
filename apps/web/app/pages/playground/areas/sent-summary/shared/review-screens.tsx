import { IconButton, SettingsGearIcon } from '@leather.io/ui';

import type { ScreenProps } from '../../../shared/exploration/exploration-config';
import { AmountDisplay } from '../../../shared/recipes/amount-display';
import { ReviewDivider, ReviewRow, ReviewSection } from '../../../shared/recipes/review-sheet';
import { FramePage } from '../../../shared/recipes/tab-page';
import { RecipientAddress } from './extension-parts';
import { fiatLine, scenarios, stayOnPage } from './fixtures';

// The two other shipped Reviews, recreated for today and for variants a, b and
// c, which keep them. The STX Review is `ReviewScreen` in ./ledger-screens.tsx.
// Paths are relative to
// apps/extension/src/app/pages/send/send-crypto-asset-form/.

const btc = scenarios.btc;
const vault = scenarios.proposal;

// form/btc/btc-send-form-confirmation.tsx L150-205: "Review", the amount, To, a
// dashed separator, Total spend, Sending, Fee and "Estimated confirmation
// time". The Fee row is the rate (`feeRowValue`, "12 sats/vB"), not an amount.
// The transaction was signed at the fee choice; this screen only broadcasts.
// The spend-sources rows and the Taproot callout show only when Taproot inputs
// are spent, so they are not drawn.
export function BtcReviewScreen({ frame, onNavigate }: ScreenProps) {
  return (
    <FramePage
      frame={frame}
      title="Review"
      onBack={stayOnPage}
      trailing={<IconButton icon={<SettingsGearIcon />} aria-label="Settings" />}
      actions={{
        primary: { label: 'Confirm and send transaction', onClick: () => onNavigate?.('btc') },
      }}
    >
      <AmountDisplay
        amount={btc.amount}
        symbol={btc.symbol}
        fiat={btc.fiat ? fiatLine(btc.fiat) : undefined}
      />
      <ReviewSection>
        <ReviewRow label="To" value={<RecipientAddress address={btc.recipient} />} />
      </ReviewSection>
      <ReviewDivider />
      <ReviewSection>
        <ReviewRow label="Total spend" value={btc.total} />
        <ReviewRow label="Sending" value={btc.sending} />
        <ReviewRow label="Fee" value={btc.feeRate ?? btc.fee} />
        {btc.arrivesIn ? (
          <ReviewRow label="Estimated confirmation time" value={btc.arrivesIn} />
        ) : null}
      </ReviewSection>
    </FramePage>
  );
}

// form/stacks/stacks-send-form-confirmation.tsx with
// form/send-form-confirmation.layout.tsx for a vault account: the STX Review
// with "Propose transaction" as its button (L121) and no Nonce row (L118). The
// exchange callout shows as on any send to a standard principal.
export function VaultReviewScreen({ frame, onNavigate }: ScreenProps) {
  return (
    <FramePage
      frame={frame}
      title="Review"
      onBack={stayOnPage}
      trailing={<IconButton icon={<SettingsGearIcon />} aria-label="Settings" />}
      notice={{
        variant: 'info',
        message:
          'Sending to an exchange? Make sure you include the memo so the exchange can credit the STX to your account',
      }}
      actions={{
        primary: { label: 'Propose transaction', onClick: () => onNavigate?.('proposal') },
      }}
    >
      <AmountDisplay
        amount={vault.amount}
        symbol={vault.symbol}
        fiat={vault.fiat ? fiatLine(vault.fiat) : undefined}
      />
      <ReviewSection>
        <ReviewRow label="To" value={<RecipientAddress address={vault.recipient} />} />
      </ReviewSection>
      <ReviewDivider />
      <ReviewSection>
        <ReviewRow label="Total spend" value={vault.total} />
        <ReviewRow label="Sending" value={vault.sending} />
        <ReviewRow label="Fee" value={vault.fee} />
        <ReviewRow label="Memo" value={vault.memo ?? 'No memo'} />
      </ReviewSection>
    </FramePage>
  );
}
