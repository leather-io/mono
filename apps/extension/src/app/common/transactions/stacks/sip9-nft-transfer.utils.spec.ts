import {
  createAddress,
  deserializeCV,
  deserializePostConditionWire,
  postConditionToWire,
  serializeCV,
  serializePostConditionWire,
  standardPrincipalCVFromAddress,
  uintCV,
} from '@stacks/transactions';

import { makeNftPostCondition } from '@shared/utils/post-conditions';

import { createSip9NftTransferContractCall } from './sip9-nft-transfer.utils';

const contractAddress = 'SP2PABAF9FTAJYNFZH93XENAJ8FVY99RRM50D2JG9';
const contractName = 'sample-nft';
const contractAssetName = 'sample-token';
const assetIdentifier = `${contractAddress}.${contractName}::${contractAssetName}`;
const serializedTokenId = serializeCV(uintCV(42));
const sender = 'SP3FBR2AGK5H9QBDH3EEN6DF8EK8JY7RX8QJ5SVTE';
const recipient = 'SP1P72Z3704VMT3DMHPP2CB8TGQWGDBHD3RPR9GZS';

describe(createSip9NftTransferContractCall.name, () => {
  const contractCall = createSip9NftTransferContractCall({
    assetIdentifier,
    serializedTokenId,
    sender,
    recipient,
  });

  it('targets the transfer function of the asset contract', () => {
    expect(contractCall.contractAddress).toEqual(contractAddress);
    expect(contractCall.contractName).toEqual(contractName);
    expect(contractCall.functionName).toEqual('transfer');
  });

  it('serializes the token id, sender and recipient as function args', () => {
    expect(contractCall.functionArgs).toEqual([
      serializedTokenId,
      serializeCV(standardPrincipalCVFromAddress(createAddress(sender))),
      serializeCV(standardPrincipalCVFromAddress(createAddress(recipient))),
    ]);
    expect(contractCall.functionArgs.map(arg => deserializeCV(arg))).toEqual([
      uintCV(42),
      standardPrincipalCVFromAddress(createAddress(sender)),
      standardPrincipalCVFromAddress(createAddress(recipient)),
    ]);
  });

  it('adds one nft post condition for the sender', () => {
    const expected = makeNftPostCondition({
      assetId: serializedTokenId,
      contractAddress,
      contractAssetName,
      contractName,
      stxAddress: sender,
    });

    expect(contractCall.postConditions).toEqual([
      serializePostConditionWire(postConditionToWire(expected)),
    ]);
    expect(deserializePostConditionWire(contractCall.postConditions[0])).toEqual(
      postConditionToWire(expected)
    );
  });
});
