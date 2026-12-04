import { z } from 'zod';

import { defineRpcEndpoint } from '../../rpc/schemas';

export const policyRoleSchema = z.enum(['signer']);
export const policyArtworkIdSchema = z
  .string()
  .regex(/^[A-Za-z][A-Za-z0-9-]{0,31}$/)
  .optional()
  .catch(undefined);

const btcAddAccountRequestParamsSchema = z.object({
  descriptor: z.string(),
  name: z.string(),
  network: z.string().optional(),
  icon: policyArtworkIdSchema,
  theme: policyArtworkIdSchema,
});

const btcAddAccountResultBaseSchema = z.object({
  address: z.string(),
  descriptor: z.string(),
  role: policyRoleSchema,
});

const btcAccountAddedResultSchema = btcAddAccountResultBaseSchema.extend({
  added: z.literal(true),
  accountId: z.string(),
});

const btcAccountVerifiedResultSchema = btcAddAccountResultBaseSchema.extend({
  added: z.literal(false),
});

const btcAddAccountResponseBodySchema = z.discriminatedUnion('added', [
  btcAccountAddedResultSchema,
  btcAccountVerifiedResultSchema,
]);

export const btcAddAccount = defineRpcEndpoint({
  method: 'btc_addAccount',
  params: btcAddAccountRequestParamsSchema,
  result: btcAddAccountResponseBodySchema,
});
