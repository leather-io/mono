import { z } from 'zod';

import { defineRpcEndpoint } from '../../rpc/schemas';

export const rpcSendTransferLegacyParamSchema = z.object({
  account: z.number().optional(),
  address: z.string(),
  amount: z.coerce.string(),
  network: z.string().optional(),
  broadcast: z.boolean().optional(),
});
export type RpcSendTransferLegacyParams = z.infer<typeof rpcSendTransferLegacyParamSchema>;

const transferRecipientParamSchema = z.object({
  address: z.string(),
  amount: z.coerce.string(),
});

export const rpcSendTransferNewParamsSchema = z.object({
  account: z.number().optional(),
  recipients: z.array(transferRecipientParamSchema),
  network: z.string().optional(),
  broadcast: z.boolean().optional(),
});
export type RpcSendTransferParams = z.infer<typeof rpcSendTransferNewParamsSchema>;

export const rpcSendTransferParamsSchema = z.union([
  rpcSendTransferLegacyParamSchema,
  rpcSendTransferNewParamsSchema,
]);

export const sendTransfer = defineRpcEndpoint({
  method: 'sendTransfer',
  params: rpcSendTransferParamsSchema,
  result: z.object({
    txid: z.string().optional(),
    transaction: z.string().optional(),
    // Present (and `status: 'proposed'`) when the active account is a multisig
    // policy: the transaction was proposed to the coordinator, not broadcast, so
    // `txid` is empty until co-signers complete and broadcast it.
    proposalId: z.string().optional(),
    status: z.enum(['broadcast', 'proposed']).optional(),
  }),
});
