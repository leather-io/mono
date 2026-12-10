import { WhenClient } from '~/components/when-client';

import { ExplorationCanvas } from '../../shared/exploration/exploration-canvas';
import { sentSummaryConfig } from './sent-summary.config';

export default function SentSummaryRoute() {
  return (
    <WhenClient>
      <ExplorationCanvas config={sentSummaryConfig} />
    </WhenClient>
  );
}
