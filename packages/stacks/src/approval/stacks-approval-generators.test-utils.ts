import { bytesToHex, hexToBytes } from '@stacks/common';
import { ChainId } from '@stacks/network';
import {
  AddressHashMode,
  AddressVersion,
  AnchorMode,
  ClarityType,
  type ClarityValue,
  ClarityVersion,
  type FungibleComparator,
  type NonFungibleComparator,
  type PostCondition,
  PostConditionMode,
  type PoxComparator,
  type StacksTransactionWire,
  TransactionSigner,
  addressFromPublicKeys,
  addressToString,
  boolCV,
  bufferCV,
  compressPublicKey,
  contractPrincipalCV,
  createAddress,
  createLPList,
  createSingleSigSpendingCondition,
  createStacksPublicKey,
  falseCV,
  intCV,
  listCV,
  makeUnsignedContractCall,
  makeUnsignedContractDeploy,
  makeUnsignedSTXTokenTransfer,
  noneCV,
  postConditionToWire,
  privateKeyToAddress,
  privateKeyToPublic,
  responseErrorCV,
  responseOkCV,
  serializeCV,
  someCV,
  standardPrincipalCV,
  stringAsciiCV,
  stringUtf8CV,
  trueCV,
  tupleCV,
  uintCV,
} from '@stacks/transactions';
import fc from 'fast-check';

import type { NetworkModes } from '@leather.io/models';

import type {
  StacksApprovalAnchorMode,
  StacksApprovalPostCondition,
  StacksPostConditionLevel,
  StacksSignerMembership,
  StacksTransactionApprovalFailure,
  StacksTransactionCaution,
  StacksTransactionReadingContext,
  StacksTransactionRefusal,
  StacksVaultFinding,
  StacksVaultPolicy,
  StacksVaultSignatures,
} from './stacks-transaction-reading.types';

const maxUint64 = 2n ** 64n - 1n;
const maxUint128 = 2n ** 128n - 1n;
const maxInt128 = 2n ** 127n - 1n;
const minInt128 = -(2n ** 127n);

export const amountArbitrary = fc.bigInt({ min: 0n, max: maxUint64 });

function oneIn(count: number) {
  return fc.oneof(
    { arbitrary: fc.constant(false), weight: count - 1 },
    { arbitrary: fc.constant(true), weight: 1 }
  );
}

interface GeneratedKey {
  privateKey: string;
  publicKey: string;
}

function createKey(index: number): GeneratedKey {
  const privateKey = `${(index + 1).toString(16).padStart(2, '0').repeat(32)}01`;
  return { privateKey, publicKey: compressPublicKey(privateKeyToPublic(privateKey)) };
}

const memberKeyCount = 6;
const memberKeys = Array.from({ length: memberKeyCount }, (_, index) => createKey(index));
const memberPublicKeys = memberKeys.map(key => key.publicKey);
const outsiderKey = createKey(memberKeyCount);
const invalidPublicKey = 'not a key';
const networkModes: NetworkModes[] = ['mainnet', 'testnet'];

const chainIds: Record<NetworkModes, number> = {
  mainnet: ChainId.Mainnet,
  testnet: ChainId.Testnet,
};

export const bootAddresses: Record<NetworkModes, string> = {
  mainnet: 'SP000000000000000000002Q6VF78',
  testnet: 'ST000000000000000000002AMW42H',
};

export const poxContractName = 'pox-5';
const olderPoxContractNames = ['pox', 'pox-2', 'pox-3', 'pox-4'];

const multiSigVersions: Record<NetworkModes, AddressVersion> = {
  mainnet: AddressVersion.MainnetMultiSig,
  testnet: AddressVersion.TestnetMultiSig,
};

export const accountAddresses: Record<NetworkModes, string[]> = {
  mainnet: [...memberKeys, outsiderKey].map(key => privateKeyToAddress(key.privateKey, 'mainnet')),
  testnet: [...memberKeys, outsiderKey].map(key => privateKeyToAddress(key.privateKey, 'testnet')),
};

function otherMode(mode: NetworkModes): NetworkModes {
  return mode === 'mainnet' ? 'testnet' : 'mainnet';
}

const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const maxContractNameLength = 40;
const maxClarityNameLength = 128;
const maxBuiltNameLength = 127;
const outsideNameGrammar = [' ', '.', '\n', '\u{202e}', '(', ')', "'", '"', '\u{e9}', '\u{0}'];

function nameArbitrary(tailCharacters: string, maxLength: number) {
  const unit = fc.constantFrom(...tailCharacters);
  const tail = fc.oneof(
    { arbitrary: fc.string({ unit, maxLength: 12 }), weight: 9 },
    {
      arbitrary: fc.string({ unit, minLength: maxLength - 1, maxLength: maxLength - 1 }),
      weight: 1,
    }
  );
  return fc.tuple(fc.constantFrom(...letters), tail).map(([head, rest]) => `${head}${rest}`);
}

function badNameArbitrary(name: fc.Arbitrary<string>, maxLength: number) {
  return fc.oneof(
    fc.tuple(name, fc.constantFrom(...outsideNameGrammar), fc.nat()).map(([text, piece, index]) => {
      const at = index % (text.length + 1);
      return `${text.slice(0, at)}${piece}${text.slice(at)}`;
    }),
    name.map(text => text.padEnd(maxLength + 1, 'a'))
  );
}

export const contractNameArbitrary = nameArbitrary(`${letters}0123456789_-`, maxContractNameLength);
export const clarityNameArbitrary = fc.oneof(
  { arbitrary: nameArbitrary(`${letters}0123456789_!?+<>=/*-`, maxBuiltNameLength), weight: 9 },
  { arbitrary: fc.constantFrom('-', '+', '=', '/', '*', '<', '>', '<=', '>='), weight: 1 }
);
export const badContractNameArbitrary = badNameArbitrary(
  contractNameArbitrary,
  maxContractNameLength
);
export const badClarityNameArbitrary = badNameArbitrary(clarityNameArbitrary, maxClarityNameLength);

const printableCharacter = fc.string({ minLength: 1, maxLength: 1 });
const codeCharacter = fc.oneof(
  { arbitrary: printableCharacter, weight: 8 },
  { arbitrary: fc.constantFrom('\t', '\n'), weight: 1 }
);
const asciiCharacter = fc.oneof(
  { arbitrary: printableCharacter, weight: 8 },
  { arbitrary: fc.constantFrom('\t', '\n', '\f', '\r', '"', '\\'), weight: 1 }
);
const unicodeCharacter = fc.oneof(
  printableCharacter,
  fc.constantFrom(
    '\u{202e}',
    '\u{202c}',
    '\u{e9}',
    '\u{1f600}',
    '\u{3164}',
    '\u{200b}',
    '\u{0}',
    '\n',
    '"',
    '\\'
  )
);

type ClarityWrapper = (value: ClarityValue) => ClarityValue;

function wrapInList(value: ClarityValue) {
  return listCV([value]);
}

const wrapperArbitrary: fc.Arbitrary<ClarityWrapper> = fc.oneof(
  fc.constantFrom<ClarityWrapper>(someCV, responseOkCV, responseErrorCV, wrapInList),
  clarityNameArbitrary.map(name => (value: ClarityValue) => tupleCV({ [name]: value }))
);

export function nestingArbitrary(minDepth: number, maxDepth: number) {
  return fc
    .tuple(
      fc.integer({ min: minDepth, max: maxDepth }),
      fc.array(wrapperArbitrary, { minLength: maxDepth, maxLength: maxDepth })
    )
    .map(
      ([depth, wrappers]): ClarityWrapper =>
        value =>
          wrappers.slice(0, depth).reduce((nested, wrap) => wrap(nested), value)
    );
}

const maxGeneratedDepth = 6;

export function clarityValueArbitrary(addresses: string[], maxDepth = maxGeneratedDepth) {
  const address = fc.constantFrom(...addresses);
  return fc.letrec<{ value: ClarityValue; leaf: ClarityValue; nested: ClarityValue }>(tie => ({
    value: fc.oneof({ maxDepth }, tie('leaf'), tie('nested')),
    leaf: fc.oneof(
      fc.constant(noneCV()),
      fc.boolean().map(boolCV),
      fc.bigInt({ min: minInt128, max: maxInt128 }).map(intCV),
      fc.bigInt({ min: 0n, max: maxUint128 }).map(uintCV),
      fc.uint8Array({ maxLength: 40 }).map(bufferCV),
      address.map(standardPrincipalCV),
      fc
        .tuple(address, contractNameArbitrary)
        .map(([principal, name]) => contractPrincipalCV(principal, name)),
      fc.string({ unit: asciiCharacter, maxLength: 30 }).map(stringAsciiCV),
      fc.string({ unit: unicodeCharacter, maxLength: 12 }).map(stringUtf8CV)
    ),
    nested: fc.oneof(
      fc.tuple(wrapperArbitrary, tie('value')).map(([wrap, value]) => wrap(value)),
      fc.array(tie('value'), { maxLength: 3 }).map(listCV),
      fc
        .dictionary(clarityNameArbitrary, tie('value'), {
          minKeys: 1,
          maxKeys: 3,
          noNullPrototype: true,
        })
        .map(tupleCV)
    ),
  })).value;
}

interface GeneratedBadValue {
  value: ClarityValue;
  problem: 'invalid-name' | 'invalid-clarity-value';
}

const maxBadValueDepth = 12;
const [someAddress = ''] = accountAddresses.testnet;

const undottedBadContractNameArbitrary = badContractNameArbitrary.filter(
  name => !name.includes('.')
);

const badStringOrPrincipalArbitrary: fc.Arbitrary<GeneratedBadValue> = fc.oneof(
  fc
    .tuple(
      fc.string({ unit: asciiCharacter, maxLength: 8 }),
      fc.constantFrom('\u{0}', '\u{1}', '\u{b}', '\u{7f}')
    )
    .map(([text, bad]): GeneratedBadValue => {
      return { value: stringAsciiCV(`${text}${bad}`), problem: 'invalid-clarity-value' };
    }),
  undottedBadContractNameArbitrary.map((name): GeneratedBadValue => {
    return { value: contractPrincipalCV(someAddress, name), problem: 'invalid-name' };
  })
);

const badTupleKeyArbitrary = badClarityNameArbitrary.map((name): GeneratedBadValue => {
  return {
    value: { type: ClarityType.Tuple, value: { [name]: uintCV(1) } },
    problem: 'invalid-name',
  };
});

function nestedBadValueArbitrary(bad: fc.Arbitrary<GeneratedBadValue>) {
  return fc
    .tuple(bad, nestingArbitrary(0, maxBadValueDepth))
    .map(([{ value, problem }, nest]): GeneratedBadValue => ({ value: nest(value), problem }));
}

export const badClarityValueArbitrary = nestedBadValueArbitrary(
  fc.oneof(
    { arbitrary: badStringOrPrincipalArbitrary, weight: 2 },
    { arbitrary: badTupleKeyArbitrary, weight: 1 }
  )
);
const decodableBadValueArbitrary = nestedBadValueArbitrary(badStringOrPrincipalArbitrary);

interface Cursor {
  text: string;
  index: number;
}

function peek(cursor: Cursor, token: string) {
  return cursor.text.startsWith(token, cursor.index);
}

function take(cursor: Cursor, token: string) {
  if (!peek(cursor, token)) throw new Error(`Expected ${token} at ${cursor.index}`);
  cursor.index += token.length;
}

function takeWhile(cursor: Cursor, pattern: RegExp) {
  const start = cursor.index;
  while (cursor.index < cursor.text.length && pattern.test(cursor.text.charAt(cursor.index)))
    cursor.index += 1;
  return cursor.text.slice(start, cursor.index);
}

const wordCharacter = /[^ ()]/;
const hexCharacter = /[0-9a-f]/;
const uintWord = /^u\d+$/;
const intWord = /^-?\d+$/;

function parseDisplayString(cursor: Cursor) {
  take(cursor, '"');
  const characters: string[] = [];
  while (!peek(cursor, '"')) {
    if (cursor.index >= cursor.text.length) throw new Error('Unterminated string');
    if (peek(cursor, '\\u{')) {
      take(cursor, '\\u{');
      characters.push(String.fromCodePoint(parseInt(takeWhile(cursor, hexCharacter), 16)));
      take(cursor, '}');
    } else {
      if (peek(cursor, '\\')) take(cursor, '\\');
      characters.push(cursor.text.charAt(cursor.index));
      cursor.index += 1;
    }
  }
  take(cursor, '"');
  return characters.join('');
}

function parseDisplayList(cursor: Cursor) {
  const items: ClarityValue[] = [];
  while (peek(cursor, ' ')) {
    take(cursor, ' ');
    items.push(parseDisplayValue(cursor));
  }
  return listCV(items);
}

function parseDisplayTuple(cursor: Cursor) {
  const fields: Record<string, ClarityValue> = {};
  while (peek(cursor, ' ')) {
    take(cursor, ' (');
    const key = takeWhile(cursor, wordCharacter);
    take(cursor, ' ');
    fields[key] = parseDisplayValue(cursor);
    take(cursor, ')');
  }
  return tupleCV(fields);
}

function parseDisplayWrapped(cursor: Cursor, wrap: (value: ClarityValue) => ClarityValue) {
  take(cursor, ' ');
  return wrap(parseDisplayValue(cursor));
}

function parseDisplayGroup(cursor: Cursor): ClarityValue {
  const name = takeWhile(cursor, wordCharacter);
  switch (name) {
    case 'ok':
      return parseDisplayWrapped(cursor, responseOkCV);
    case 'err':
      return parseDisplayWrapped(cursor, responseErrorCV);
    case 'some':
      return parseDisplayWrapped(cursor, someCV);
    case 'list':
      return parseDisplayList(cursor);
    case 'tuple':
      return parseDisplayTuple(cursor);
    default:
      throw new Error(`Unknown group ${name}`);
  }
}

function parseDisplayWord(word: string): ClarityValue {
  if (word === 'true') return trueCV();
  if (word === 'false') return falseCV();
  if (word === 'none') return noneCV();
  if (uintWord.test(word)) return uintCV(BigInt(word.slice(1)));
  if (intWord.test(word)) return intCV(BigInt(word));
  throw new Error(`Unknown word ${word}`);
}

function parseDisplayValue(cursor: Cursor): ClarityValue {
  if (peek(cursor, 'u"')) {
    take(cursor, 'u');
    return stringUtf8CV(parseDisplayString(cursor));
  }
  if (peek(cursor, '"')) return stringAsciiCV(parseDisplayString(cursor));
  if (peek(cursor, '0x')) {
    take(cursor, '0x');
    return bufferCV(hexToBytes(takeWhile(cursor, hexCharacter)));
  }
  if (peek(cursor, "'")) {
    take(cursor, "'");
    const principal = takeWhile(cursor, wordCharacter);
    const [address = '', contractName] = principal.split('.');
    return contractName === undefined
      ? standardPrincipalCV(address)
      : contractPrincipalCV(address, contractName);
  }
  if (peek(cursor, '(')) {
    take(cursor, '(');
    const value = parseDisplayGroup(cursor);
    take(cursor, ')');
    return value;
  }
  return parseDisplayWord(takeWhile(cursor, wordCharacter));
}

export function parseClarityDisplay(display: string) {
  const cursor: Cursor = { text: display, index: 0 };
  const value = parseDisplayValue(cursor);
  if (cursor.index !== display.length) throw new Error(`Unread display from ${cursor.index}`);
  return value;
}

interface GeneratedPoxAddress {
  version: number;
  hashbytes: string;
}

const maxPoxAddressVersion = 6;
const maxTwentyByteVersion = 4;
const shortHashLength = 20;
const longHashLength = 32;
const maxByte = 255;

function getPoxHashLength(version: number) {
  return version <= maxTwentyByteVersion ? shortHashLength : longHashLength;
}

const poxAddressArbitrary: fc.Arbitrary<GeneratedPoxAddress> = fc
  .tuple(
    fc.integer({ min: 0, max: maxPoxAddressVersion }),
    fc.uint8Array({ minLength: longHashLength, maxLength: longHashLength })
  )
  .map(([version, hash]) => ({
    version,
    hashbytes: bytesToHex(hash.slice(0, getPoxHashLength(version))),
  }));

export function toPoxAddressValue({ version, hashbytes }: GeneratedPoxAddress) {
  return tupleCV({
    version: bufferCV(Uint8Array.of(version)),
    hashbytes: bufferCV(hexToBytes(hashbytes)),
  });
}

export const unreadablePoxAddressArbitrary: fc.Arbitrary<ClarityValue> = fc.oneof(
  fc
    .tuple(fc.integer({ min: maxPoxAddressVersion + 1, max: maxByte }), poxAddressArbitrary)
    .map(([version, address]) => toPoxAddressValue({ ...address, version })),
  fc
    .tuple(poxAddressArbitrary, fc.uint8Array({ maxLength: 40 }))
    .filter(([{ version }, hash]) => hash.length !== getPoxHashLength(version))
    .map(([{ version }, hash]) => toPoxAddressValue({ version, hashbytes: bytesToHex(hash) })),
  fc
    .tuple(poxAddressArbitrary, fc.constantFrom('', '0000', '0001'))
    .map(([{ hashbytes }, version]) =>
      tupleCV({
        version: bufferCV(hexToBytes(version)),
        hashbytes: bufferCV(hexToBytes(hashbytes)),
      })
    ),
  fc.tuple(poxAddressArbitrary, clarityNameArbitrary).map(([{ version, hashbytes }, extra]) =>
    tupleCV({
      version: bufferCV(Uint8Array.of(version)),
      hashbytes: bufferCV(hexToBytes(hashbytes)),
      [`x${extra}`.slice(0, maxBuiltNameLength)]: uintCV(1),
    })
  ),
  poxAddressArbitrary.map(({ version, hashbytes }) =>
    tupleCV({ version: uintCV(version), hashbytes: bufferCV(hexToBytes(hashbytes)) })
  )
);

interface GeneratedPayoutSettings extends GeneratedPoxAddress {
  maxFee: bigint | null;
  minClaim: bigint | null;
}

export const payoutSettingsArbitrary: fc.Arbitrary<GeneratedPayoutSettings> = fc
  .record({
    address: poxAddressArbitrary,
    maxFee: fc.option(amountArbitrary),
    minClaim: fc.option(amountArbitrary),
  })
  .map(({ address, maxFee, minClaim }) => ({
    ...address,
    maxFee,
    minClaim: maxFee === null ? null : minClaim,
  }));

function toCalldata(value: ClarityValue) {
  return someCV(bufferCV(hexToBytes(serializeCV(value))));
}

function toSettingsValue(settings: GeneratedPayoutSettings) {
  const fields: Record<string, ClarityValue> = { 'pox-addr': toPoxAddressValue(settings) };
  if (settings.maxFee !== null) fields['max-fee'] = uintCV(settings.maxFee);
  if (settings.minClaim !== null) fields['min-claim'] = uintCV(settings.minClaim);
  return tupleCV(fields);
}

export function toPayoutCalldata(settings: GeneratedPayoutSettings) {
  return toCalldata(toSettingsValue(settings));
}

export const unreadableCalldataArbitrary: fc.Arbitrary<ClarityValue> = fc.oneof(
  unreadablePoxAddressArbitrary.map(address => toCalldata(tupleCV({ 'pox-addr': address }))),
  fc.tuple(poxAddressArbitrary, clarityNameArbitrary).map(([address, extra]) =>
    toCalldata(
      tupleCV({
        'pox-addr': toPoxAddressValue(address),
        [`x${extra}`.slice(0, maxBuiltNameLength)]: uintCV(1),
      })
    )
  ),
  amountArbitrary.map(fee => toCalldata(tupleCV({ 'max-fee': uintCV(fee) }))),
  fc
    .tuple(poxAddressArbitrary, amountArbitrary)
    .map(([address, claim]) =>
      toCalldata(tupleCV({ 'pox-addr': toPoxAddressValue(address), 'min-claim': uintCV(claim) }))
    ),
  fc
    .tuple(poxAddressArbitrary, amountArbitrary, fc.constantFrom('max-fee', 'min-claim'))
    .map(([address, fee, key]) =>
      toCalldata(
        tupleCV({
          'pox-addr': toPoxAddressValue(address),
          'max-fee': key === 'max-fee' ? intCV(fee) : uintCV(fee),
          'min-claim': key === 'min-claim' ? bufferCV(Uint8Array.of(1)) : uintCV(fee),
        })
      )
    ),
  poxAddressArbitrary.map(address => toCalldata(toPoxAddressValue(address))),
  fc
    .tuple(payoutSettingsArbitrary, fc.uint8Array({ minLength: 1, maxLength: 3 }))
    .map(([settings, extra]) =>
      someCV(bufferCV(hexToBytes(`${serializeCV(toSettingsValue(settings))}${bytesToHex(extra)}`)))
    ),
  fc.uint8Array({ maxLength: 60 }).map(bytes => someCV(bufferCV(bytes))),
  payoutSettingsArbitrary.map(settings =>
    bufferCV(hexToBytes(serializeCV(toSettingsValue(settings))))
  ),
  payoutSettingsArbitrary.map(settings => someCV(toPayoutCalldata(settings))),
  amountArbitrary.map(uintCV)
);

export const payoutFunctionNames = [
  'stake',
  'stake-update',
  'register-for-bond',
  'update-bond-registration',
] as const;

export function toPayoutFunctionArgs(
  functionName: (typeof payoutFunctionNames)[number],
  signerManager: ClarityValue,
  last: ClarityValue
) {
  switch (functionName) {
    case 'stake':
      return [signerManager, uintCV(1000), uintCV(1), uintCV(100), last];
    case 'stake-update':
      return [signerManager, signerManager, uintCV(1), uintCV(0), last];
    case 'register-for-bond':
      return [uintCV(0), signerManager, uintCV(1), uintCV(2), last];
    case 'update-bond-registration':
      return [signerManager, signerManager, last];
    default:
      throw new Error('Unknown payout function');
  }
}

const memoWords = ['rent', '104829', 'a', '~', 'may', 'x1'];
const memoPieces = [...memoWords, ' ', '  ', '\n', '\u{0}', '\u{e9}', '\u{202e}'];
const maxMemoPieces = 5;

const memoTextArbitrary = fc.oneof(
  fc
    .array(fc.constantFrom(...memoWords), { maxLength: maxMemoPieces })
    .map(words => words.join(' ')),
  fc
    .array(fc.constantFrom(...memoPieces), { maxLength: maxMemoPieces })
    .map(pieces => pieces.join(''))
    .filter(memo => !memo.endsWith('\u{0}'))
);

interface GeneratedRecipient {
  intent: 'plain' | 'self' | 'other-network';
  recipient: string;
}

interface GeneratedTransfer extends GeneratedRecipient {
  kind: 'token-transfer';
  amount: bigint;
  memo: string;
}

type GeneratedPayout = GeneratedPayoutSettings | 'none' | 'unreadable' | null;

interface GeneratedCall {
  kind: 'contract-call';
  contractAddress: string;
  contractName: string;
  functionName: string;
  functionArgs: ClarityValue[];
  hasOtherNetworkPrincipal: boolean;
  payout: GeneratedPayout;
  poxAddresses: ((GeneratedPoxAddress & { kind: 'address' }) | { kind: 'unreadable' })[];
}

interface GeneratedDeploy {
  kind: 'contract-deploy';
  contractName: string;
  codeBody: string;
  clarityVersion: number;
}

interface GeneratedPostCondition {
  postCondition: PostCondition;
  shown: StacksApprovalPostCondition;
}

interface GeneratedVault {
  publicKeys: string[];
  threshold: number;
  isSequential: boolean;
  signedIndexes: number[];
  outsiderSignatureCount: number;
  carriesKeys: boolean;
  hasRepeatedKey: boolean;
}

type GeneratedDefect = 'contract-address-version' | 'transfer-post-condition';

interface GeneratedBody {
  payload: GeneratedTransfer | GeneratedCall | GeneratedDeploy;
  postConditionLevel: StacksPostConditionLevel;
  postConditions: GeneratedPostCondition[];
  defect: GeneratedDefect | null;
  failure: StacksTransactionApprovalFailure | null;
}

interface GeneratedTransaction extends GeneratedBody {
  mode: NetworkModes;
  chainId: number;
  sender: string;
  senderPublicKey: string;
  isSigned: boolean;
  fee: bigint;
  nonce: bigint;
  sponsorFee: bigint | null;
  sponsorNonce: bigint;
  anchorMode: StacksApprovalAnchorMode;
  vault: GeneratedVault | null;
}

type ShownComparison<TInput, TKind extends StacksApprovalPostCondition['kind']> = [
  TInput,
  Pick<Extract<StacksApprovalPostCondition, { kind: TKind }>, 'condition' | 'bound'>,
];

const amountComparisons: ShownComparison<FungibleComparator, 'stx'>[] = [
  ['eq', { condition: 'equal', bound: 'exact' }],
  ['lt', { condition: 'less', bound: 'at-most' }],
  ['lte', { condition: 'less-or-equal', bound: 'at-most' }],
  ['gt', { condition: 'greater', bound: 'unbounded' }],
  ['gte', { condition: 'greater-or-equal', bound: 'unbounded' }],
];

const nonFungibleComparisons: ShownComparison<NonFungibleComparator, 'non-fungible'>[] = [
  ['sent', { condition: 'sends', bound: 'exact' }],
  ['not-sent', { condition: 'does-not-send', bound: 'at-most' }],
  ['maybe-sent', { condition: 'may-send', bound: 'unbounded' }],
];

const poxComparisons: ShownComparison<PoxComparator, 'pox'>[] = [
  ['will-perform', { condition: 'will-perform', bound: 'exact' }],
  ['will-not-perform', { condition: 'will-not-perform', bound: 'at-most' }],
  ['may-perform', { condition: 'may-perform', bound: 'unbounded' }],
];

interface GeneratedPrincipal extends Pick<StacksApprovalPostCondition, 'party' | 'principal'> {
  address: string;
}

function postConditionArbitraries(mode: NetworkModes, sender: string) {
  const others = [
    ...accountAddresses[mode].filter(address => address !== sender),
    ...accountAddresses[otherMode(mode)],
  ];
  const onSender = fc.constantFrom<GeneratedPrincipal>(
    { address: 'origin', party: 'sender', principal: { kind: 'origin' } },
    { address: sender, party: 'sender', principal: { kind: 'standard', address: sender } }
  );
  const principal = fc.oneof(
    onSender,
    fc.constantFrom(...others).map((address): GeneratedPrincipal => {
      return { address, party: 'other', principal: { kind: 'standard', address } };
    }),
    fc
      .tuple(fc.constantFrom(sender, ...others), contractNameArbitrary)
      .map(([address, contractName]): GeneratedPrincipal => {
        return {
          address: `${address}.${contractName}`,
          party: 'other',
          principal: { kind: 'contract', address, contractName },
        };
      })
  );
  const asset = fc.record({
    contractAddress: fc.constantFrom(...accountAddresses[mode]),
    contractName: contractNameArbitrary,
    assetName: clarityNameArbitrary,
  });

  function stakingArbitrary(
    on: fc.Arbitrary<GeneratedPrincipal>,
    comparisons: ShownComparison<FungibleComparator, 'stx'>[]
  ) {
    return fc
      .tuple(on, fc.constantFrom(...comparisons), amountArbitrary)
      .map(([{ address, ...party }, [condition, shown], amount]): GeneratedPostCondition => {
        return {
          postCondition: { type: 'staking-postcondition', address, condition, amount },
          shown: { kind: 'staking', ...party, ...shown, amount },
        };
      });
  }

  function poxArbitrary(
    on: fc.Arbitrary<GeneratedPrincipal>,
    comparisons: ShownComparison<PoxComparator, 'pox'>[]
  ) {
    return fc
      .tuple(on, fc.constantFrom(...comparisons))
      .map(([{ address, ...party }, [condition, shown]]): GeneratedPostCondition => {
        return {
          postCondition: { type: 'pox-postcondition', address, condition },
          shown: { kind: 'pox', ...party, ...shown },
        };
      });
  }

  const any = fc.oneof(
    fc
      .tuple(principal, fc.constantFrom(...amountComparisons), amountArbitrary)
      .map(([{ address, ...party }, [condition, shown], amount]): GeneratedPostCondition => {
        return {
          postCondition: { type: 'stx-postcondition', address, condition, amount },
          shown: { kind: 'stx', ...party, ...shown, amount },
        };
      }),
    fc
      .tuple(principal, fc.constantFrom(...amountComparisons), amountArbitrary, asset)
      .map(([{ address, ...party }, [condition, shown], amount, held]): GeneratedPostCondition => {
        return {
          postCondition: {
            type: 'ft-postcondition',
            address,
            condition,
            amount,
            asset: `${held.contractAddress}.${held.contractName}::${held.assetName}`,
          },
          shown: { kind: 'fungible', ...party, ...shown, amount, asset: held },
        };
      }),
    fc
      .tuple(principal, fc.constantFrom(...nonFungibleComparisons), amountArbitrary, asset)
      .map(([{ address, ...party }, [condition, shown], id, held]): GeneratedPostCondition => {
        return {
          postCondition: {
            type: 'nft-postcondition',
            address,
            condition,
            asset: `${held.contractAddress}.${held.contractName}::${held.assetName}`,
            assetId: uintCV(id),
          },
          shown: {
            kind: 'non-fungible',
            ...party,
            ...shown,
            asset: held,
            assetId: { type: ClarityType.UInt, display: `u${id}` },
          },
        };
      }),
    stakingArbitrary(principal, amountComparisons),
    poxArbitrary(principal, poxComparisons)
  );
  const protectedStaking = fc.tuple(
    stakingArbitrary(onSender, amountComparisons.slice(0, 3)),
    poxArbitrary(onSender, poxComparisons.slice(1, 2))
  );
  const onSenderOrOther = fc.oneof(onSender, principal);
  const stakingPair = fc.tuple(
    stakingArbitrary(onSenderOrOther, amountComparisons),
    poxArbitrary(onSenderOrOther, poxComparisons.slice(1, 2))
  );
  function withPoxAction(on: fc.Arbitrary<GeneratedPrincipal>) {
    return fc
      .tuple(poxArbitrary(on, poxComparisons.slice(0, 1)), fc.array(any, { maxLength: 1 }))
      .map(([pox, rest]) => [pox, ...rest]);
  }

  return {
    any,
    senderPoxAction: withPoxAction(onSender),
    stakingPair: fc
      .tuple(stakingPair, fc.array(any, { maxLength: 1 }))
      .map(([pair, rest]) => [...pair, ...rest]),
    list: fc.oneof(
      { arbitrary: withPoxAction(onSender), weight: 1 },
      { arbitrary: fc.array(any, { maxLength: 3 }), weight: 4 },
      {
        arbitrary: fc
          .tuple(protectedStaking, fc.array(any, { maxLength: 1 }))
          .map(([pair, rest]) => [...pair, ...rest]),
        weight: 1,
      },
      { arbitrary: withPoxAction(principal), weight: 1 }
    ),
  };
}

export function postConditionArbitrary(mode: NetworkModes, sender: string) {
  return postConditionArbitraries(mode, sender).any;
}

const postConditionLevels: StacksPostConditionLevel[] = ['strict', 'account-only', 'unrestricted'];

const postConditionModes: Record<StacksPostConditionLevel, PostConditionMode> = {
  strict: PostConditionMode.Deny,
  'account-only': PostConditionMode.Originator,
  unrestricted: PostConditionMode.Allow,
};

const anchorModes: Record<StacksApprovalAnchorMode, AnchorMode> = {
  'on-chain-only': AnchorMode.OnChainOnly,
  'off-chain-only': AnchorMode.OffChainOnly,
  any: AnchorMode.Any,
};

const clarityVersions = [
  ClarityVersion.Clarity1,
  ClarityVersion.Clarity2,
  ClarityVersion.Clarity3,
  ClarityVersion.Clarity4,
];

const maxPlantedDepth = 3;
const outsideCodeBody = ['\r', '\f', '\u{0}', '\u{7f}', '\u{e9}', '\u{202e}'];

function bodyArbitraries(mode: NetworkModes, sender: string) {
  const addresses = accountAddresses[mode];
  const others = addresses.filter(address => address !== sender);
  const otherNetworkAddress = fc.constantFrom(...accountAddresses[otherMode(mode)]);
  const address = fc.constantFrom(...addresses);
  const postConditions = postConditionArbitraries(mode, sender);
  const level = fc.constantFrom(...postConditionLevels);
  const badFunctionName = badClarityNameArbitrary.filter(
    name => new TextEncoder().encode(name).length <= maxBuiltNameLength
  );
  const recipient = fc.oneof(
    fc
      .constantFrom(...others)
      .map((to): GeneratedRecipient => ({ intent: 'plain', recipient: to })),
    fc
      .tuple(fc.constantFrom(...others), contractNameArbitrary)
      .map(([to, name]): GeneratedRecipient => ({ intent: 'plain', recipient: `${to}.${name}` })),
    fc.constant<GeneratedRecipient>({ intent: 'self', recipient: sender }),
    otherNetworkAddress.map(
      (to): GeneratedRecipient => ({ intent: 'other-network', recipient: to })
    )
  );
  const transfer = fc
    .record({ recipient, amount: amountArbitrary, memo: memoTextArbitrary })
    .map(({ recipient: to, ...rest }): GeneratedTransfer => {
      return { kind: 'token-transfer', ...to, ...rest };
    });
  const call = { contractAddress: address, contractName: contractNameArbitrary };
  const plainCall = fc
    .record({
      ...call,
      functionName: clarityNameArbitrary,
      functionArgs: fc.array(clarityValueArbitrary(addresses), { maxLength: 4 }),
      planted: fc.option(
        fc
          .tuple(
            fc.oneof(
              otherNetworkAddress.map(standardPrincipalCV),
              otherNetworkAddress.map(other => contractPrincipalCV(other, 'token'))
            ),
            nestingArbitrary(0, maxPlantedDepth)
          )
          .map(([principal, nest]) => nest(principal)),
        { freq: 2 }
      ),
    })
    .map(({ planted, functionArgs, ...rest }): GeneratedCall => {
      return {
        kind: 'contract-call',
        ...rest,
        functionArgs: planted ? [...functionArgs, planted] : functionArgs,
        hasOtherNetworkPrincipal: planted !== null,
        payout: null,
        poxAddresses: [],
      };
    });
  const payoutCall = fc
    .record({
      functionName: fc.constantFrom(...payoutFunctionNames),
      settings: fc.oneof(
        payoutSettingsArbitrary.map(settings => ({
          payout: settings,
          calldata: toPayoutCalldata(settings),
          extraArgs: 0,
        })),
        fc.constant({ payout: 'none' as const, calldata: noneCV(), extraArgs: 0 }),
        unreadableCalldataArbitrary.map(calldata => ({
          payout: 'unreadable' as const,
          calldata,
          extraArgs: 0,
        })),
        fc.tuple(payoutSettingsArbitrary, fc.constantFrom(1, 2)).map(([settings, extraArgs]) => ({
          payout: 'unreadable' as const,
          calldata: toPayoutCalldata(settings),
          extraArgs,
        }))
      ),
      signerManagerAddress: address,
    })
    .map(({ functionName, settings, signerManagerAddress }): GeneratedCall => {
      return {
        kind: 'contract-call',
        contractAddress: bootAddresses[mode],
        contractName: poxContractName,
        functionName,
        functionArgs: [
          ...Array.from({ length: settings.extraArgs }, () => uintCV(0)),
          ...toPayoutFunctionArgs(
            functionName,
            contractPrincipalCV(signerManagerAddress, 'signer-manager'),
            settings.calldata
          ),
        ],
        hasOtherNetworkPrincipal: false,
        payout: settings.payout,
        poxAddresses: [],
      };
    });
  const signerManager = address.map(manager => contractPrincipalCV(manager, 'signer-manager'));
  const poxContractCall = fc
    .oneof(
      fc.record({
        contractAddress: fc.constant(bootAddresses[mode]),
        contractName: fc.constant(poxContractName),
        functionName: fc.oneof(
          fc.constant('unstake'),
          clarityNameArbitrary.filter(name => !payoutFunctionNames.some(payout => payout === name))
        ),
      }),
      fc.record({
        contractAddress: fc.constantFrom(bootAddresses[mode], ...addresses),
        contractName: fc.constantFrom(...olderPoxContractNames),
        functionName: fc.constantFrom('unstake', ...payoutFunctionNames),
      }),
      fc.record({
        contractAddress: fc.oneof(address, fc.constant(bootAddresses[otherMode(mode)])),
        contractName: fc.constant(poxContractName),
        functionName: fc.constantFrom('unstake', ...payoutFunctionNames),
      })
    )
    .chain(target =>
      signerManager.map((manager): GeneratedCall => {
        return {
          kind: 'contract-call',
          ...target,
          functionArgs: [manager],
          hasOtherNetworkPrincipal: false,
          payout: null,
          poxAddresses: [],
        };
      })
    );
  const poxAddressCall = fc
    .record({
      ...call,
      functionName: clarityNameArbitrary,
      nestedAddresses: fc.array(
        fc.tuple(
          fc.oneof(
            {
              arbitrary: poxAddressArbitrary.map(poxAddress => ({
                value: toPoxAddressValue(poxAddress),
                listed: { kind: 'address' as const, ...poxAddress },
              })),
              weight: 3,
            },
            {
              arbitrary: unreadablePoxAddressArbitrary.map(value => ({
                value,
                listed: { kind: 'unreadable' as const },
              })),
              weight: 1,
            }
          ),
          nestingArbitrary(0, maxPlantedDepth)
        ),
        { minLength: 1, maxLength: 3 }
      ),
    })
    .map(({ nestedAddresses, ...rest }): GeneratedCall => {
      return {
        kind: 'contract-call',
        ...rest,
        functionArgs: nestedAddresses.map(([{ value }, nest]) => nest(value)),
        hasOtherNetworkPrincipal: false,
        payout: null,
        poxAddresses: nestedAddresses.map(([{ listed }]) => listed),
      };
    });
  const deploy = fc
    .record({
      contractName: contractNameArbitrary,
      codeBody: fc.string({ unit: codeCharacter, maxLength: 200 }),
      clarityVersion: fc.constantFrom(...clarityVersions),
    })
    .map((fields): GeneratedDeploy => ({ kind: 'contract-deploy', ...fields }));

  function toBody(
    payload: fc.Arbitrary<GeneratedBody['payload']>,
    conditions: fc.Arbitrary<GeneratedPostCondition[]>
  ) {
    return fc
      .record({ payload, postConditionLevel: level, postConditions: conditions })
      .map((body): GeneratedBody => ({ ...body, defect: null, failure: null }));
  }

  function toFailingBody(
    payload: fc.Arbitrary<GeneratedBody['payload']>,
    failure: StacksTransactionApprovalFailure,
    defect: GeneratedDefect | null = null
  ) {
    return payload.map((failing): GeneratedBody => {
      return {
        payload: failing,
        postConditionLevel: 'strict',
        postConditions: [],
        defect,
        failure,
      };
    });
  }

  return {
    valid: fc.oneof(
      { arbitrary: toBody(transfer, fc.constant([])), weight: 2 },
      {
        arbitrary: toBody(fc.oneof(plainCall, poxAddressCall, deploy), postConditions.list),
        weight: 4,
      },
      {
        arbitrary: toBody(
          payoutCall,
          fc.oneof(postConditions.list, postConditions.senderPoxAction)
        ),
        weight: 2,
      }
    ),
    'pox-call': toBody(
      poxContractCall,
      fc.oneof(
        { arbitrary: postConditions.senderPoxAction, weight: 3 },
        { arbitrary: postConditions.list, weight: 1 }
      )
    ),
    staking: toBody(fc.oneof(plainCall, deploy), postConditions.stakingPair).map(
      (body): GeneratedBody => ({ ...body, postConditionLevel: 'unrestricted' })
    ),
    failing: fc.oneof(
      toFailingBody(
        fc.tuple(plainCall, undottedBadContractNameArbitrary).map(([payload, contractName]) => {
          return { ...payload, contractName };
        }),
        'invalid-name'
      ),
      toFailingBody(
        fc.tuple(plainCall, badFunctionName).map(([payload, functionName]) => {
          return { ...payload, functionName };
        }),
        'invalid-name'
      ),
      fc
        .tuple(plainCall, decodableBadValueArbitrary)
        .chain(([payload, bad]) =>
          toFailingBody(
            fc.constant({ ...payload, functionArgs: [...payload.functionArgs, bad.value] }),
            bad.problem
          )
        ),
      toFailingBody(
        fc.tuple(deploy, undottedBadContractNameArbitrary).map(([payload, contractName]) => {
          return { ...payload, contractName };
        }),
        'invalid-name'
      ),
      toFailingBody(
        fc.tuple(deploy, fc.constantFrom(...outsideCodeBody)).map(([payload, bad]) => {
          return { ...payload, codeBody: `${payload.codeBody}${bad}` };
        }),
        'invalid-code-body'
      ),
      toFailingBody(
        fc.tuple(transfer, undottedBadContractNameArbitrary).map(([payload, name]) => {
          return { ...payload, recipient: `${others[0] ?? sender}.${name}` };
        }),
        'invalid-name'
      ),
      toFailingBody(plainCall, 'invalid-address', 'contract-address-version'),
      toFailingBody(transfer, 'token-transfer-with-post-conditions', 'transfer-post-condition')
    ),
  };
}

const maxVaultKeys = 4;

const vaultArbitrary: fc.Arbitrary<GeneratedVault> = fc
  .record({
    keys: fc.shuffledSubarray(memberPublicKeys, { minLength: 2, maxLength: maxVaultKeys }),
    threshold: fc.integer({ min: 1, max: maxVaultKeys }),
    isSequential: fc.boolean(),
    signed: fc.subarray(Array.from({ length: maxVaultKeys }, (_, index) => index)),
    hasRepeatedKey: oneIn(5),
    carriesKeys: oneIn(3),
    hasOutsiderSignature: oneIn(3),
  })
  .map(
    ({ keys, threshold, signed, hasRepeatedKey, carriesKeys, hasOutsiderSignature, ...rest }) => {
      const [firstKey = ''] = keys;
      const signedIndexes = hasRepeatedKey ? [] : signed.filter(index => index < keys.length);
      const hasRoomForOutsider =
        !carriesKeys && !hasRepeatedKey && signedIndexes.length < keys.length;
      return {
        ...rest,
        publicKeys: hasRepeatedKey
          ? keys.map((key, index) => (index === 1 ? firstKey : key))
          : keys,
        threshold: Math.min(threshold, keys.length),
        signedIndexes,
        outsiderSignatureCount: hasRoomForOutsider && hasOutsiderSignature ? 1 : 0,
        carriesKeys: carriesKeys && !hasRepeatedKey,
        hasRepeatedKey,
      };
    }
  );

function getVaultAddress(
  { publicKeys, threshold, isSequential }: GeneratedVault,
  mode: NetworkModes
) {
  return addressToString(
    addressFromPublicKeys(
      multiSigVersions[mode],
      isSequential ? AddressHashMode.P2SH : AddressHashMode.P2SHNonSequential,
      threshold,
      publicKeys.map(createStacksPublicKey)
    )
  );
}

function privateKeyOf(publicKey: string) {
  const key = memberKeys.find(member => member.publicKey === publicKey);
  if (!key) throw new Error('Expected the public key of a member');
  return key.privateKey;
}

function signVault(transaction: StacksTransactionWire, vault: GeneratedVault) {
  const signer = new TransactionSigner(transaction);
  signer.checkOversign = false;
  vault.publicKeys.forEach((publicKey, index) => {
    if (vault.signedIndexes.includes(index)) signer.signOrigin(privateKeyOf(publicKey));
    else if (vault.carriesKeys) signer.appendOrigin(createStacksPublicKey(publicKey));
  });
  Array.from({ length: vault.outsiderSignatureCount }).forEach(() => {
    signer.signOrigin(outsiderKey.privateKey);
  });
}

const addressVersionAboveStacksRange = 32;

function toByteHex(byte: number) {
  return byte.toString(16).padStart(2, '0');
}

export async function buildTransaction(generated: GeneratedTransaction) {
  const { vault, payload, sponsorFee } = generated;
  const auth = vault
    ? {
        publicKeys: vault.publicKeys,
        numSignatures: vault.threshold,
        useNonSequentialMultiSig: !vault.isSequential,
      }
    : { publicKey: generated.senderPublicKey };
  const common = {
    ...auth,
    fee: generated.fee,
    nonce: generated.nonce,
    network: generated.mode,
    sponsored: sponsorFee !== null,
  };
  const callOptions = {
    ...common,
    postConditions: generated.postConditions.map(({ postCondition }) => postCondition),
  };

  function makeUnsigned() {
    if (payload.kind === 'token-transfer')
      return makeUnsignedSTXTokenTransfer({ ...common, ...payload });
    if (payload.kind === 'contract-call')
      return makeUnsignedContractCall({ ...callOptions, ...payload });
    return makeUnsignedContractDeploy({ ...callOptions, ...payload });
  }

  const transaction = await makeUnsigned();
  transaction.postConditionMode = postConditionModes[generated.postConditionLevel];
  transaction.anchorMode = anchorModes[generated.anchorMode];
  if (generated.defect === 'transfer-post-condition')
    transaction.postConditions = createLPList([
      postConditionToWire({
        type: 'stx-postcondition',
        address: 'origin',
        condition: 'eq',
        amount: 1n,
      }),
    ]);
  if (vault) signVault(transaction, vault);
  else if (generated.isSigned)
    new TransactionSigner(transaction).signOrigin(privateKeyOf(generated.senderPublicKey));
  if (sponsorFee !== null)
    transaction.setSponsor(
      createSingleSigSpendingCondition(
        AddressHashMode.P2PKH,
        outsiderKey.publicKey,
        generated.sponsorNonce,
        sponsorFee
      )
    );
  const hex = transaction.serialize();
  if (generated.defect !== 'contract-address-version' || payload.kind !== 'contract-call')
    return { hex, txid: transaction.txid() };
  const { version, hash160 } = createAddress(payload.contractAddress);
  const rest = `${hash160}${toByteHex(payload.contractName.length)}`;
  return {
    hex: hex.replace(
      `${toByteHex(version)}${rest}`,
      `${toByteHex(addressVersionAboveStacksRange)}${rest}`
    ),
    txid: transaction.txid(),
  };
}

type GeneratedPolicy = 'not-applicable' | 'saved' | 'unsaved' | 'differs' | 'invalid';

interface GeneratedVaultAnalysis {
  membership: StacksSignerMembership;
  signatures: StacksVaultSignatures | null;
  findings: StacksVaultFinding[];
  hasRepeatedKey: boolean;
}

interface GeneratedContext {
  context: StacksTransactionReadingContext;
  matchesSender: boolean;
  matchesSenderKind: boolean;
  matchesNetwork: boolean;
  matchesChainId: boolean;
  policy: GeneratedPolicy;
  signerPublicKey: string;
  analysis: GeneratedVaultAnalysis;
}

interface GeneratedPolicyChoice {
  policy: GeneratedPolicy;
  savedPolicy: StacksVaultPolicy | null;
}

const savedPolicyWeight = 8;
const unsavedPolicyWeight = 5;
const skippedSignerWeight = 12;
const unsavedPolicy: GeneratedPolicyChoice = { policy: 'unsaved', savedPolicy: null };

function getPolicyChoices({ publicKeys, threshold }: GeneratedVault): GeneratedPolicyChoice[] {
  const [firstKey = '', secondKey = '', ...rest] = publicKeys;
  const saved: GeneratedPolicyChoice = { policy: 'saved', savedPolicy: { publicKeys, threshold } };
  const invalid: GeneratedPolicyChoice = {
    policy: 'invalid',
    savedPolicy: { publicKeys: [invalidPublicKey, ...rest], threshold },
  };
  const different = [
    { publicKeys, threshold: threshold + 1 },
    { publicKeys: [outsiderKey.publicKey, secondKey, ...rest], threshold },
    ...(firstKey === secondKey ? [] : [{ publicKeys: [secondKey, firstKey, ...rest], threshold }]),
  ];
  return [
    ...Array.from({ length: savedPolicyWeight }, () => saved),
    ...Array.from({ length: unsavedPolicyWeight }, () => unsavedPolicy),
    invalid,
    ...different.map((savedPolicy): GeneratedPolicyChoice => ({ policy: 'differs', savedPolicy })),
    invalid,
  ];
}

function getSignerChoices({ publicKeys, signedIndexes }: GeneratedVault) {
  const lastSigned = Math.max(-1, ...signedIndexes);
  const skippedKeys = publicKeys.filter(
    (_, index) => index < lastSigned && !signedIndexes.includes(index)
  );
  return [
    ...publicKeys,
    ...publicKeys,
    ...Array.from({ length: skippedSignerWeight }, () => skippedKeys).flat(),
    outsiderKey.publicKey,
    outsiderKey.publicKey,
    invalidPublicKey,
  ];
}

const noVaultAnalysis: GeneratedVaultAnalysis = {
  membership: 'not-applicable',
  signatures: null,
  findings: [],
  hasRepeatedKey: false,
};

interface ExpectVaultAnalysisArgs {
  vault: GeneratedVault | null;
  policy: GeneratedPolicy;
  signerPublicKey: string;
  matchesSender: boolean;
}

function expectVaultAnalysis({
  vault,
  policy,
  signerPublicKey,
  matchesSender,
}: ExpectVaultAnalysisArgs): GeneratedVaultAnalysis {
  if (!vault) return { ...noVaultAnalysis, membership: 'unverified' };
  const { publicKeys, signedIndexes, threshold } = vault;
  const unknown: StacksVaultSignatures = { status: 'unknown', required: threshold };
  if (signerPublicKey === invalidPublicKey)
    return {
      membership: 'invalid-key',
      signatures: unknown,
      findings: ['invalid-vault-key'],
      hasRepeatedKey: false,
    };
  const signerIndexes = publicKeys.flatMap((key, index) =>
    key === signerPublicKey ? [index] : []
  );
  const [signerIndex] = signerIndexes;
  const hasSigned =
    signerIndex !== undefined && signerIndexes.every(index => signedIndexes.includes(index));
  const hasOutsiderSignature = vault.outsiderSignatureCount > 0;
  const hasSignerSignature =
    hasSigned || (signerPublicKey === outsiderKey.publicKey && hasOutsiderSignature);
  const signed: StacksVaultFinding[] = hasSignerSignature ? ['signer-already-signed'] : [];
  if (policy === 'invalid')
    return {
      membership: 'invalid-key',
      signatures: unknown,
      findings: ['invalid-vault-key', ...signed],
      hasRepeatedKey: false,
    };
  if (policy === 'differs')
    return {
      membership: 'vault-keys-mismatch',
      signatures: unknown,
      findings: ['vault-keys-mismatch', ...signed],
      hasRepeatedKey: false,
    };
  const isComplete = vault.carriesKeys || signedIndexes.length === publicKeys.length;
  if (policy === 'unsaved' && !isComplete)
    return {
      membership: 'unverified',
      signatures: unknown,
      findings: signed,
      hasRepeatedKey: false,
    };
  const hasEnough = signedIndexes.length >= threshold;
  const isOutOfOrder =
    vault.isSequential &&
    signerIndex !== undefined &&
    !hasSigned &&
    !hasEnough &&
    signedIndexes.some(index => index > signerIndex);
  const verified = policy === 'saved' && matchesSender ? 'verified' : 'unverified';
  return {
    membership: signerIndex === undefined ? 'not-in-vault' : verified,
    signatures: {
      status: 'known',
      required: threshold,
      present: signedIndexes.length,
      signerHasSigned: hasSigned,
    },
    findings: [
      ...(signerIndex === undefined ? ['signer-not-in-vault' as const] : []),
      ...(hasOutsiderSignature ? ['signature-outside-vault' as const] : []),
      ...(hasSigned ? ['signer-already-signed' as const] : []),
      ...(hasEnough ? ['enough-signatures' as const] : []),
      ...(isOutOfOrder ? ['signer-out-of-order' as const] : []),
    ],
    hasRepeatedKey: vault.hasRepeatedKey,
  };
}

interface GeneratedSender {
  mode: NetworkModes;
  sender: string;
  vault: GeneratedVault | null;
}

const contextMismatchRarity = 8;
const vaultSenderMismatchRarity = 4;

function presentKey(key: string, isPrefixedUpperCase: boolean) {
  return isPrefixedUpperCase && key !== invalidPublicKey ? `0x${key.toUpperCase()}` : key;
}

function contextArbitrary(
  { mode, sender, vault }: GeneratedSender,
  isVaultOnly: boolean
): fc.Arbitrary<GeneratedContext> {
  const mismatch = isVaultOnly ? fc.constant(false) : oneIn(contextMismatchRarity);
  return fc
    .record({
      mismatchesSender: oneIn(isVaultOnly ? vaultSenderMismatchRarity : contextMismatchRarity),
      mismatchesSenderKind: mismatch,
      mismatchesNetwork: mismatch,
      mismatchesChainId: mismatch,
      otherAddress: fc.constantFrom(
        ...accountAddresses[mode].filter(address => address !== sender)
      ),
      otherChainId: fc.constantFrom(chainIds[otherMode(mode)], 0, 2),
      signingAddress: fc.constantFrom(...accountAddresses[mode]),
      signerPublicKey: fc.constantFrom(...(vault ? getSignerChoices(vault) : memberPublicKeys)),
      choice: fc.constantFrom(...(vault ? getPolicyChoices(vault) : [unsavedPolicy])),
      hasPrefixedUpperCaseKeys: fc.boolean(),
    })
    .map(({ signerPublicKey, choice: { policy, savedPolicy }, ...choices }) => {
      const address = choices.mismatchesSender ? choices.otherAddress : sender;
      const shared = {
        network: { mode: choices.mismatchesNetwork ? otherMode(mode) : mode },
        chainId: choices.mismatchesChainId ? choices.otherChainId : chainIds[mode],
      };
      const truth = {
        matchesSender: !choices.mismatchesSender,
        matchesSenderKind: !choices.mismatchesSenderKind,
        matchesNetwork: !choices.mismatchesNetwork,
        matchesChainId: !choices.mismatchesChainId,
        signerPublicKey,
      };
      if ((vault !== null) === choices.mismatchesSenderKind)
        return {
          context: {
            signingAccount: { address },
            expectedSender: { kind: 'single-sig' },
            ...shared,
          },
          ...truth,
          policy: 'not-applicable',
          analysis: noVaultAnalysis,
        };
      const shownKey = presentKey(signerPublicKey, choices.hasPrefixedUpperCaseKeys);
      const signer = savedPolicy
        ? {
            signerPublicKey: shownKey,
            savedPolicy: {
              ...savedPolicy,
              publicKeys: savedPolicy.publicKeys.map(key =>
                presentKey(key, choices.hasPrefixedUpperCaseKeys)
              ),
            },
          }
        : { signerPublicKey: shownKey };
      return {
        context: {
          signingAccount: { address: choices.signingAddress },
          expectedSender: { kind: 'vault', address, ...signer },
          ...shared,
        },
        ...truth,
        policy,
        analysis: expectVaultAnalysis({
          vault,
          policy,
          signerPublicKey,
          matchesSender: truth.matchesSender,
        }),
      };
    });
}

function expectRefusals(
  { payload }: GeneratedBody,
  generated: GeneratedContext
): StacksTransactionRefusal[] {
  const intent = payload.kind === 'token-transfer' ? payload.intent : 'plain';
  return [
    ...(generated.matchesSenderKind ? [] : ['sender-kind-mismatch' as const]),
    ...(generated.matchesSender ? [] : ['sender-mismatch' as const]),
    ...(generated.matchesNetwork ? [] : ['network-mismatch' as const]),
    ...(generated.matchesChainId ? [] : ['chain-id-mismatch' as const]),
    ...generated.analysis.findings,
    ...(intent === 'other-network' ? ['recipient-network-mismatch' as const] : []),
    ...(intent === 'self' ? ['self-transfer' as const] : []),
  ];
}

function expectCautions(
  { payload, postConditionLevel, postConditions }: GeneratedBody,
  { analysis }: GeneratedContext,
  mode: NetworkModes
): StacksTransactionCaution[] {
  const onSender = postConditions.flatMap(({ shown }) => (shown.party === 'sender' ? [shown] : []));
  const isUnrestricted = postConditionLevel === 'unrestricted' && payload.kind !== 'token-transfer';
  const isStakingProtected =
    onSender.some(shown => shown.kind === 'staking' && shown.bound !== 'unbounded') &&
    onSender.some(shown => shown.kind === 'pox' && shown.condition === 'will-not-perform');
  const allowsPoxAction = onSender.some(
    shown => shown.kind === 'pox' && shown.condition === 'will-perform'
  );
  const isCall = payload.kind === 'contract-call';
  const isPoxCall =
    isCall &&
    payload.contractAddress === bootAddresses[mode] &&
    payload.contractName === poxContractName;
  return [
    ...(isUnrestricted ? ['unrestricted-post-condition-mode' as const] : []),
    ...(isUnrestricted && !isStakingProtected ? ['unprotected-staking' as const] : []),
    ...(onSender.some(shown => shown.bound === 'unbounded')
      ? ['unbounded-sender-outflow' as const]
      : []),
    ...(allowsPoxAction && !isPoxCall ? ['unspecified-pox-action' as const] : []),
    ...(isCall && payload.hasOtherNetworkPrincipal ? ['argument-network-mismatch' as const] : []),
    ...(isCall && payload.payout === 'unreadable' ? ['unreadable-payout-settings' as const] : []),
    ...(isCall && payload.poxAddresses.some(({ kind }) => kind === 'unreadable')
      ? ['unreadable-pox-address' as const]
      : []),
    ...(analysis.hasRepeatedKey ? ['vault-repeated-key' as const] : []),
    ...(analysis.membership === 'unverified' ? ['vault-signer-unverified' as const] : []),
  ];
}

export interface GeneratedReading {
  transaction: GeneratedTransaction;
  generated: GeneratedContext;
  refusals: StacksTransactionRefusal[];
  cautions: StacksTransactionCaution[];
}

const vaultRarity = 4;
const sponsorRarity = 5;
const signedRarity = 10;

export type GeneratedReadingKind = 'valid' | 'failing' | 'vault' | 'pox-call' | 'staking';

export function readingArbitrary(
  kind: GeneratedReadingKind = 'valid'
): fc.Arbitrary<GeneratedReading> {
  return fc
    .record({
      mode: fc.constantFrom(...networkModes),
      senderKey: fc.constantFrom(...memberKeys),
      isVault: kind === 'vault' ? fc.constant(true) : oneIn(vaultRarity),
      generatedVault: vaultArbitrary,
    })
    .chain(({ mode, senderKey, isVault, generatedVault }) => {
      const vault = isVault ? generatedVault : null;
      const sender = vault
        ? getVaultAddress(vault, mode)
        : privateKeyToAddress(senderKey.privateKey, mode);
      const bodies = bodyArbitraries(mode, sender);
      return fc
        .record({
          body: bodies[kind === 'vault' ? 'valid' : kind],
          fee: amountArbitrary,
          nonce: amountArbitrary,
          isSponsored: oneIn(sponsorRarity),
          sponsorFee: amountArbitrary,
          sponsorNonce: amountArbitrary,
          isSigned: oneIn(signedRarity),
          anchorMode: fc.constantFrom<StacksApprovalAnchorMode>(
            'any',
            'on-chain-only',
            'off-chain-only'
          ),
          generated: contextArbitrary({ mode, sender, vault }, kind === 'vault'),
        })
        .map(({ body, isSponsored, sponsorFee, generated, ...rest }) => ({
          transaction: {
            mode,
            chainId: chainIds[mode],
            sender,
            senderPublicKey: senderKey.publicKey,
            vault,
            ...body,
            ...rest,
            sponsorFee: isSponsored ? sponsorFee : null,
          },
          generated,
          refusals: expectRefusals(body, generated),
          cautions: expectCautions(body, generated, mode),
        }));
    });
}
