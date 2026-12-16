import { z } from 'zod';

import { principalSchema } from '@leather.io/stacks';

import { defineRpcEndpoint } from '../../rpc/schemas';
import { stacksRpcNetworkSchema } from './_stacks-helpers';

const stxSignPqVaultActionRegisterSchema = z.object({
  network: stacksRpcNetworkSchema.optional(),
  action: z.literal('register'),
});

const stxSignPqVaultActionWithdrawStxSchema = z.object({
  network: stacksRpcNetworkSchema.optional(),
  action: z.literal('withdraw-stx'),
  amount: z.coerce
    .number()
    .int('Amount must be an integer describing µSTX')
    .positive('Amount must be above zero'),
  recipient: principalSchema,
});

const stxSignPqVaultActionRotateKeySchema = z.object({
  network: stacksRpcNetworkSchema.optional(),
  action: z.literal('rotate-key'),
});

export const stxSignPqVaultActionRequestSchema = z.discriminatedUnion('action', [
  stxSignPqVaultActionRegisterSchema,
  stxSignPqVaultActionWithdrawStxSchema,
  stxSignPqVaultActionRotateKeySchema,
]);
export type StxSignPqVaultActionRequestParams = z.infer<typeof stxSignPqVaultActionRequestSchema>;

const vaultPublicKeyHexSchema = z.string().regex(/^[0-9a-f]{96}$/, 'Expected a 48-byte LMS key');
// Height-5 LMS signature: 4 + 1,252 + 4 + 5 * 24 bytes
const vaultSignatureHexSchema = z
  .string()
  .regex(/^[0-9a-f]{2760}$/, 'Expected a 1,380-byte LMS signature');

export const stxSignPqVaultActionRegisterResultSchema = z.strictObject({
  key: vaultPublicKeyHexSchema,
});

export const stxSignPqVaultActionWithdrawStxResultSchema = z.strictObject({
  signature: vaultSignatureHexSchema,
  nextKey: vaultPublicKeyHexSchema.optional(),
});

export const stxSignPqVaultActionRotateKeyResultSchema = z.strictObject({
  signature: vaultSignatureHexSchema,
  nextKey: vaultPublicKeyHexSchema,
});

/**
 * Experimental: only the pqSTX vault app may call this method, and its shape may change without
 * notice. Results by action: `register` returns `key`, `withdraw-stx` returns `signature` and an
 * optional `nextKey`, and `rotate-key` returns `signature` and `nextKey`.
 */
export const stxSignPqVaultAction = defineRpcEndpoint({
  method: 'stx_signPqVaultAction',
  params: stxSignPqVaultActionRequestSchema,
  result: z.union([
    stxSignPqVaultActionRegisterResultSchema,
    stxSignPqVaultActionRotateKeyResultSchema,
    stxSignPqVaultActionWithdrawStxResultSchema,
  ]),
});
