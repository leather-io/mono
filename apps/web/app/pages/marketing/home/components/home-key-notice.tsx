import { useLocation } from 'react-router';

import { CompactWarningNotice } from '~/components/compact-warning-notice';
import { TARGET } from '~/constants/environment';

export function HomeKeyNotice() {
  const { search } = useLocation();
  const requestedVariant =
    TARGET === 'production' ? null : new URLSearchParams(search).get('keyNotice');
  const variant =
    requestedVariant === 'outline' || requestedVariant === 'plain' ? requestedVariant : 'soft';

  return (
    <CompactWarningNotice label="Wallet security" variant={variant}>
      Back up your Secret Key. Never share it.
    </CompactWarningNotice>
  );
}
