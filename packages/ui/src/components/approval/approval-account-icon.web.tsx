import { Box } from 'leather-styles/jsx';

import AlienSvg from '../../assets/icons/account-avatars/alien-24-24.svg';
import BankSvg from '../../assets/icons/account-avatars/bank-24-24.svg';
import BoxSvg from '../../assets/icons/account-avatars/box-24-24.svg';
import CarSvg from '../../assets/icons/account-avatars/car-24-24.svg';
import CodeSvg from '../../assets/icons/account-avatars/code-24-24.svg';
import ColorPaletteSvg from '../../assets/icons/account-avatars/color-palette-24-24.svg';
import FlagSvg from '../../assets/icons/account-avatars/flag-24-24.svg';
import FolderSvg from '../../assets/icons/account-avatars/folder-24-24.svg';
import GiftSvg from '../../assets/icons/account-avatars/gift-24-24.svg';
import HeartSvg from '../../assets/icons/account-avatars/heart-24-24.svg';
import HomeSvg from '../../assets/icons/account-avatars/home-24-24.svg';
import OrangeSvg from '../../assets/icons/account-avatars/orange-24-24.svg';
import PiggyBankSvg from '../../assets/icons/account-avatars/piggybank-24-24.svg';
import PizzaSvg from '../../assets/icons/account-avatars/pizza-24-24.svg';
import RocketSvg from '../../assets/icons/account-avatars/rocket-24-24.svg';
import SaturnSvg from '../../assets/icons/account-avatars/saturn-24-24.svg';
import SmileSvg from '../../assets/icons/account-avatars/smile-24-24.svg';
import SpaceSvg from '../../assets/icons/account-avatars/space-24-24.svg';
import SparklesSvg from '../../assets/icons/account-avatars/sparkles-24-24.svg';
import ZapSvg from '../../assets/icons/account-avatars/zap-24-24.svg';
import type { ApprovalAccountIconName } from './approval.types.shared';

const accountIcons = {
  pizza: PizzaSvg,
  sparkles: SparklesSvg,
  piggyBank: PiggyBankSvg,
  orange: OrangeSvg,
  car: CarSvg,
  alien: AlienSvg,
  saturn: SaturnSvg,
  bank: BankSvg,
  rocket: RocketSvg,
  folder: FolderSvg,
  smile: SmileSvg,
  code: CodeSvg,
  zap: ZapSvg,
  gift: GiftSvg,
  colorPalette: ColorPaletteSvg,
  home: HomeSvg,
  space: SpaceSvg,
  box: BoxSvg,
  heart: HeartSvg,
  flag: FlagSvg,
} satisfies Record<ApprovalAccountIconName, typeof AlienSvg>;

interface ApprovalAccountIconProps {
  icon: ApprovalAccountIconName;
  size: number;
}

export function ApprovalAccountIcon({ icon, size }: ApprovalAccountIconProps) {
  const Icon = accountIcons[icon];
  return (
    <Box flexShrink={0} color="ink.text-primary" style={{ width: size, height: size }}>
      <Icon aria-hidden="true" width={size} height={size} style={{ display: 'block' }} />
    </Box>
  );
}
