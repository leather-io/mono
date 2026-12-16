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

export const stxSignPqVaultAction = defineRpcEndpoint({
  method: 'stx_signPqVaultAction',
  params: stxSignPqVaultActionRequestSchema,
  result: z.object({
    key: z.string().optional(),
    signature: z.string().optional(),
    nextKey: z.string().optional(),
  }),
});
