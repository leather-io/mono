import { AnimalChameleonIcon } from '../../icons/fee-animals/animal-chameleon.web';
import { AnimalEagleIcon } from '../../icons/fee-animals/animal-eagle.web';
import { AnimalRabbitIcon } from '../../icons/fee-animals/animal-rabbit.web';
import { AnimalSnailIcon } from '../../icons/fee-animals/animal-snail.web';
import type { IconProps } from '../../icons/icon/create-icon.web';
import type { FeeSpeed } from './fee-speed-icon.types.shared';

const feeSpeedIcons: Record<FeeSpeed, typeof AnimalSnailIcon> = {
  slow: AnimalSnailIcon,
  standard: AnimalRabbitIcon,
  fast: AnimalEagleIcon,
  custom: AnimalChameleonIcon,
};

interface FeeSpeedIconProps extends IconProps {
  speed: FeeSpeed;
}

export function FeeSpeedIcon({ speed, ...props }: FeeSpeedIconProps) {
  const Icon = feeSpeedIcons[speed];
  return <Icon {...props} />;
}
