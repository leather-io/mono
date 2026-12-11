import {
  type ClarityValue,
  createAddress,
  deserializeCV,
  postConditionToWire,
  serializeCV,
  serializePostConditionWire,
  standardPrincipalCVFromAddress,
} from '@stacks/transactions';

import { getStacksAssetStringParts } from '@leather.io/stacks';

import { makeNftPostCondition } from '@shared/utils/post-conditions';

interface CreateSip9NftTransferContractCallArgs {
  assetIdentifier: string;
  serializedTokenId: string;
  sender: string;
  recipient: string;
}
export function createSip9NftTransferContractCall({
  assetIdentifier,
  serializedTokenId,
  sender,
  recipient,
}: CreateSip9NftTransferContractCallArgs) {
  const { contractAddress, contractAssetName, contractName } =
    getStacksAssetStringParts(assetIdentifier);

  const functionArgs: ClarityValue[] = [
    deserializeCV(serializedTokenId),
    standardPrincipalCVFromAddress(createAddress(sender)),
    standardPrincipalCVFromAddress(createAddress(recipient)),
  ];

  const postCondition = makeNftPostCondition({
    assetId: serializedTokenId,
    contractAddress,
    contractAssetName,
    contractName,
    stxAddress: sender,
  });

  return {
    contractAddress,
    contractName,
    functionName: 'transfer',
    functionArgs: functionArgs.map(arg => serializeCV(arg)),
    postConditions: [serializePostConditionWire(postConditionToWire(postCondition))],
  };
}
