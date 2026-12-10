import { bech32m } from '@scure/base';
import { hexToBytes } from '@stacks/common';
import {
  BytesReader,
  ClarityType,
  type ClarityValue,
  type ContractCallPayload,
  type TupleCV,
  deserializeCV,
  serializeCV,
} from '@stacks/transactions';
import { isDeepEqual, keys, values } from 'remeda';

import { getAddressFromOutScript, getBtcSignerLibNetworkConfigByMode } from '@leather.io/bitcoin';
import type { NetworkModes } from '@leather.io/models';

import { findClarityValueProblem } from './stacks-clarity-display';
import type {
  StacksApprovalArgumentPoxAddress,
  StacksApprovalPayout,
  StacksApprovalPoxAddress,
} from './stacks-transaction-approval.types';

const signerCalldataArgumentCounts = new Map([
  ['stake', 5],
  ['stake-update', 5],
  ['register-for-bond', 5],
  ['update-bond-registration', 3],
]);

const maxCalldataBytes = 500;
const maxAddressVersion = 6;
const taprootAddressVersion = 6;
const taprootWitnessVersion = 1;
const maxTwentyByteAddressVersion = 4;
const twentyByteHashLength = 20;
const thirtyTwoByteHashLength = 32;
const calldataShapes = [
  ['pox-addr'],
  ['max-fee', 'pox-addr'],
  ['max-fee', 'min-claim', 'pox-addr'],
];
const poxAddressShape = ['hashbytes', 'version'];

const unreadable: StacksApprovalPayout = { kind: 'unreadable' };

type PoxAddressEntry = ({ kind: 'address' } & StacksApprovalPoxAddress) | { kind: 'unreadable' };

function toHexByteLength(hex: string) {
  return hex.length / 2;
}

function hasKeys(value: TupleCV, expected: string[]) {
  return isDeepEqual(keys(value.value).sort(), expected);
}

function decodeCalldata(hex: string): ClarityValue | null {
  try {
    const reader = new BytesReader(hex);
    const value = deserializeCV(reader);
    if (reader.consumed !== reader.source.length) return null;
    if (serializeCV(value) !== hex) return null;
    return value;
  } catch {
    return null;
  }
}

function getOptionalUint(value: ClarityValue | undefined): { ok: boolean; value: bigint | null } {
  if (value === undefined) return { ok: true, value: null };
  if (value.type !== ClarityType.UInt) return { ok: false, value: null };
  return { ok: true, value: BigInt(value.value) };
}

function toScriptHex(version: number, hashbytes: string) {
  if (version === 0) return `76a914${hashbytes}88ac`;
  if (version <= 3) return `a914${hashbytes}87`;
  if (version === 4) return `0014${hashbytes}`;
  return `0020${hashbytes}`;
}

function toBitcoinAddress(version: number, hashbytes: string, mode: NetworkModes) {
  const network = getBtcSignerLibNetworkConfigByMode(mode);
  try {
    if (version === taprootAddressVersion)
      return bech32m.encode(network.bech32, [
        taprootWitnessVersion,
        ...bech32m.toWords(hexToBytes(hashbytes)),
      ]);
    return getAddressFromOutScript(hexToBytes(toScriptHex(version, hashbytes)), network);
  } catch {
    return null;
  }
}

function readPoxAddress(value: ClarityValue, mode: NetworkModes): StacksApprovalPoxAddress | null {
  if (value.type !== ClarityType.Tuple || !hasKeys(value, poxAddressShape)) return null;
  const { version: versionValue, hashbytes: hashbytesValue } = value.value;
  if (versionValue?.type !== ClarityType.Buffer || hashbytesValue?.type !== ClarityType.Buffer)
    return null;
  if (toHexByteLength(versionValue.value) !== 1) return null;
  const version = parseInt(versionValue.value, 16);
  if (version > maxAddressVersion) return null;
  const expectedHashLength =
    version <= maxTwentyByteAddressVersion ? twentyByteHashLength : thirtyTwoByteHashLength;
  if (toHexByteLength(hashbytesValue.value) !== expectedHashLength) return null;
  const hashbytes = hashbytesValue.value.toLowerCase();
  const bitcoinAddress = toBitcoinAddress(version, hashbytes, mode);
  if (!bitcoinAddress) return null;
  return { version, hashbytes, bitcoinAddress };
}

function isPoxAddressCandidate(value: TupleCV) {
  return poxAddressShape.every(key => key in value.value);
}

function readPoxAddressCandidate(value: TupleCV, mode: NetworkModes): PoxAddressEntry {
  const address = readPoxAddress(value, mode);
  return address ? { kind: 'address', ...address } : { kind: 'unreadable' };
}

function collectPoxAddresses(value: ClarityValue, mode: NetworkModes): PoxAddressEntry[] {
  switch (value.type) {
    case ClarityType.ResponseOk:
    case ClarityType.ResponseErr:
    case ClarityType.OptionalSome:
      return collectPoxAddresses(value.value, mode);
    case ClarityType.List:
      return value.value.flatMap(item => collectPoxAddresses(item, mode));
    case ClarityType.Tuple:
      if (isPoxAddressCandidate(value)) return [readPoxAddressCandidate(value, mode)];
      return values(value.value).flatMap(field => collectPoxAddresses(field, mode));
    default:
      return [];
  }
}

export function getStacksApprovalPoxAddresses(
  functionArgs: ClarityValue[],
  mode: NetworkModes
): StacksApprovalArgumentPoxAddress[] {
  return functionArgs.flatMap((argument, argumentIndex) =>
    collectPoxAddresses(argument, mode).map(entry => ({ argumentIndex, ...entry }))
  );
}

function readPayout(calldata: ClarityValue, mode: NetworkModes): StacksApprovalPayout {
  if (calldata.type === ClarityType.OptionalNone) return { kind: 'none' };
  if (calldata.type !== ClarityType.OptionalSome) return unreadable;
  const buffer = calldata.value;
  if (buffer.type !== ClarityType.Buffer) return unreadable;
  if (toHexByteLength(buffer.value) > maxCalldataBytes) return unreadable;
  const settings = decodeCalldata(buffer.value.toLowerCase());
  if (!settings || findClarityValueProblem(settings)) return unreadable;
  if (settings.type !== ClarityType.Tuple) return unreadable;
  if (!calldataShapes.some(shape => hasKeys(settings, shape))) return unreadable;
  const {
    'pox-addr': poxAddress,
    'max-fee': maxFeeValue,
    'min-claim': minClaimValue,
  } = settings.value;
  const address = poxAddress ? readPoxAddress(poxAddress, mode) : null;
  if (!address) return unreadable;
  const maxFee = getOptionalUint(maxFeeValue);
  const minClaim = getOptionalUint(minClaimValue);
  if (!maxFee.ok || !minClaim.ok) return unreadable;
  return { kind: 'address', ...address, maxFee: maxFee.value, minClaim: minClaim.value };
}

interface GetStacksApprovalPayoutArgs {
  payload: ContractCallPayload;
  contractAddress: string;
  poxContractAddress: string;
  poxContractName: string;
  mode: NetworkModes;
}

export function getStacksApprovalPayout({
  payload,
  contractAddress,
  poxContractAddress,
  poxContractName,
  mode,
}: GetStacksApprovalPayoutArgs): StacksApprovalPayout | null {
  if (contractAddress !== poxContractAddress) return null;
  if (payload.contractName.content !== poxContractName) return null;
  const argumentCount = signerCalldataArgumentCounts.get(payload.functionName.content);
  if (argumentCount === undefined) return null;
  const { functionArgs } = payload;
  if (functionArgs.length !== argumentCount) return unreadable;
  const calldata = functionArgs.at(-1);
  if (!calldata) return unreadable;
  return readPayout(calldata, mode);
}
