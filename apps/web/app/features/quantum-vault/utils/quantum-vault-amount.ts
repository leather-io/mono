import BigNumber from 'bignumber.js';

import { principalSchema, stacksAddressNetwork } from '@leather.io/stacks';

const stxDecimals = 6;
const plainNumberPattern = /^(\d+\.?\d*|\.\d+)$/;

const depositFeeReserveMicroStx = 500_000n;

type VaultBalanceKind = 'available' | 'vaulted';

export type StxAmountCheck =
  | { status: 'valid'; microStx: bigint }
  | { status: 'invalid'; message: string };

export function formatStxAmount(microStx: bigint): string {
  return new BigNumber(microStx.toString()).shiftedBy(-stxDecimals).toFormat();
}

export function microStxToStxInput(microStx: bigint): string {
  return new BigNumber(microStx.toString()).shiftedBy(-stxDecimals).toFixed();
}

interface CheckStxAmountArgs {
  input: string;
  balanceMicroStx: bigint | null;
  kind: VaultBalanceKind;
}

export function checkStxAmount({
  input,
  balanceMicroStx,
  kind,
}: CheckStxAmountArgs): StxAmountCheck {
  const value = input.trim();
  if (value === '') return { status: 'invalid', message: 'Enter an amount.' };
  if (!plainNumberPattern.test(value)) {
    return { status: 'invalid', message: 'Enter the amount as a plain number, such as 0.5.' };
  }
  const amount = new BigNumber(value);
  if ((amount.decimalPlaces() ?? 0) > stxDecimals) {
    return { status: 'invalid', message: 'STX has 6 decimals.' };
  }
  const microStx = BigInt(amount.shiftedBy(stxDecimals).toFixed(0));
  if (microStx <= 0n) return { status: 'invalid', message: 'Enter an amount above zero.' };
  if (balanceMicroStx === null) {
    return {
      status: 'invalid',
      message: `Your ${kind} STX could not be read, so the amount cannot be checked.`,
    };
  }
  if (microStx > balanceMicroStx) {
    return {
      status: 'invalid',
      message: `You have ${formatStxAmount(balanceMicroStx)} ${kind} STX.`,
    };
  }
  return { status: 'valid', microStx };
}

export function getMaxDepositMicroStx(availableMicroStx: bigint): bigint {
  const max = availableMicroStx - depositFeeReserveMicroStx;
  return max > 0n ? max : 0n;
}

export function isTestnetPrincipal(value: string): boolean {
  const principal = value.trim();
  if (!principalSchema.safeParse(principal).success) return false;
  return stacksAddressNetwork(principal) === 'testnet';
}

export function isMainnetAddress(address: string): boolean {
  return stacksAddressNetwork(address) === 'mainnet';
}
