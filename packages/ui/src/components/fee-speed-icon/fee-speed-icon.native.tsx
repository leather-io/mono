import { AnimalChameleonIcon } from '../../icons/fee-animals/animal-chameleon.native';
import { AnimalEagleIcon } from '../../icons/fee-animals/animal-eagle.native';
import { AnimalRabbitIcon } from '../../icons/fee-animals/animal-rabbit.native';
import { AnimalSnailIcon } from '../../icons/fee-animals/animal-snail.native';
import type { IconProps } from '../../icons/icon/create-icon.native';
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
