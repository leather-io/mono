import { assertUnreachable } from '@leather.io/utils';

import { useLedgerSteps } from '@app/features/ledger/flow/ledger-flow.context';
import {
  type LedgerInvalidPayloadReason,
  parseLedgerInvalidPayloadReason,
} from '@app/features/ledger/utils/stacks-ledger-utils';

import { LedgerDeviceInvalidPayloadLayout } from './device-invalid-payload.layout';

interface InvalidPayloadCopy {
  title: string;
  body: string;
  deviceReason?: string;
}

function getInvalidPayloadCopy(reason: LedgerInvalidPayloadReason): InvalidPayloadCopy {
  switch (reason.kind) {
    case 'blind-signing-required':
      return {
        title: 'Blind signing required',
        body: 'Your Ledger cannot display every value in this transaction. Open the Stacks app on the device, enable blind signing in Settings, then try again.',
      };
    case 'too-many-review-items':
      return {
        title: 'Transaction too large to review',
        body: 'This transaction likely has more review screens than the Ledger Stacks app can show. Blind signing will not help. Try a smaller transaction or a shorter route.',
        deviceReason: reason.reason,
      };
    case 'app-update-needed':
      return {
        title: 'Stacks app update needed',
        body: 'Your Stacks app version cannot show every review screen of this transaction. Update the Stacks app to 0.27.1 or later in Ledger Live, then try again.',
      };
    case 'unknown':
      return {
        title: 'Ledger rejected the request',
        body: `Your Ledger returned: "${reason.reason}". Try again, and if it repeats, share this message when asking for help.`,
      };
    case 'none':
      return {
        title: 'Data Invalid',
        body: 'Your Ledger device has rejected the payload stating it is invalid',
      };
    default:
      return assertUnreachable(reason);
  }
}

interface LedgerDeviceInvalidPayloadProps {
  errorMessage?: string;
}
export function LedgerDeviceInvalidPayload({ errorMessage }: LedgerDeviceInvalidPayloadProps) {
  const ledgerSteps = useLedgerSteps();
  const { title, body, deviceReason } = getInvalidPayloadCopy(
    parseLedgerInvalidPayloadReason(errorMessage)
  );
  return (
    <LedgerDeviceInvalidPayloadLayout
      title={title}
      body={body}
      deviceReason={deviceReason}
      onClose={() => ledgerSteps.dismissLedgerAction()}
    />
  );
}
