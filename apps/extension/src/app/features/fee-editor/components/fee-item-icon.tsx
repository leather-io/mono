import { Avatar, FeeSpeedIcon } from '@leather.io/ui';

import type { FeePriority } from '../fee-editor.context';

export function FeeItemIcon({ priority }: { priority: FeePriority }) {
  return (
    <Avatar
      size="lg"
      bg="ink.component-background-hover"
      outlineColor="ink.component-background-hover"
      icon={<FeeSpeedIcon speed={priority} />}
    />
  );
}
