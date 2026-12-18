import { RpcErrorCode } from '@leather.io/rpc';

const userRejectionCodes: number[] = [RpcErrorCode.USER_REJECTION];
const permissionDeniedCodes: number[] = [RpcErrorCode.PERMISSION_DENIED];
const methodNotFoundCodes: number[] = [
  RpcErrorCode.METHOD_NOT_FOUND,
  RpcErrorCode.METHOD_NOT_SUPPORTED,
];

interface WalletErrorBody {
  code: number | null;
  message: string | null;
}

function readErrorBody(value: unknown): WalletErrorBody {
  if (!value || typeof value !== 'object') return { code: null, message: null };
  const code = 'code' in value && typeof value.code === 'number' ? value.code : null;
  const message = 'message' in value && typeof value.message === 'string' ? value.message : null;
  return { code, message };
}

function getWalletErrorBody(error: unknown): WalletErrorBody {
  const outer = readErrorBody(error);
  if (outer.code !== null) return outer;
  if (error && typeof error === 'object' && 'error' in error) {
    const inner = readErrorBody(error.error);
    if (inner.code !== null || inner.message !== null) return inner;
  }
  return outer;
}

function withFullStop(message: string) {
  return /[.!?]$/.test(message) ? message : `${message}.`;
}

export function getVaultWalletErrorMessage(error: unknown): string {
  const { code, message } = getWalletErrorBody(error);
  if (code !== null && userRejectionCodes.includes(code)) {
    return 'You rejected the request in Leather. Nothing was sent.';
  }
  if (code !== null && permissionDeniedCodes.includes(code)) {
    return "Leather takes vault requests only from Leather's own sites. Open this page on app.leather.io.";
  }
  if (code !== null && methodNotFoundCodes.includes(code)) {
    return 'This Leather version does not have the stx_signPqVaultAction request. It can connect and read balances. Creating a vault and withdrawing need a version that has it.';
  }
  return `Leather answered: ${withFullStop(message ?? 'an unknown error')}`;
}
