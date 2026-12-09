import type { ApprovalDirection } from '../pattern/approval-direction';
import {
  ActivityAccountBlock,
  ActivityAssetRow,
  ActivityFeeRow,
  ActivityGuarantee,
  ActivityRecipientRow,
  ActivitySection,
} from './activity-rows';

export const activityDirection: ApprovalDirection = {
  id: 'activity',
  name: 'Asset movements',
  description: 'Groups the assets you authorize by what leaves or enters your account.',
  inspiration: 'Leather activity details, Phantom, Rainbow',
  Section(props) {
    return <ActivitySection {...props} />;
  },
  AssetRow(props) {
    return <ActivityAssetRow {...props} />;
  },
  RecipientRow(props) {
    return <ActivityRecipientRow {...props} />;
  },
  FeeRow(props) {
    return <ActivityFeeRow {...props} />;
  },
  Guarantee(props) {
    return <ActivityGuarantee {...props} />;
  },
  AccountBlock(props) {
    return <ActivityAccountBlock {...props} />;
  },
};
