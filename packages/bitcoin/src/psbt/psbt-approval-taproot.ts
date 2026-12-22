import { bytesToHex } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';
import { TAP_LEAF_VERSION, tapLeafHash } from '@scure/btc-signer/payment';
import { type TransactionInput } from '@scure/btc-signer/psbt';
import { equalBytes, tagSchnorr } from '@scure/btc-signer/utils';

import type { AccountScripts } from './psbt-approval-account-scripts';
import {
  type Checked,
  decodeOutScript,
  emptyBytes,
  fail,
  pass,
  tryOrNull,
} from './psbt-approval-decode';
import type {
  PsbtApprovalAccountMatch,
  PsbtApprovalLeaf,
  PsbtApprovalLeafControl,
  PsbtApprovalSigningKey,
  PsbtApprovalTaprootKeyPath,
} from './psbt-approval-reading.types';

function computeMerkleRoot(leafHash: Uint8Array, merklePath: Uint8Array[]) {
  return merklePath.reduce(
    (node, sibling) =>
      btc.utils.compareBytes(node, sibling) < 0
        ? tagSchnorr('TapBranch', node, sibling)
        : tagSchnorr('TapBranch', sibling, node),
    leafHash
  );
}

function tweakKey(xOnly: Uint8Array, merkleRoot: Uint8Array) {
  return tryOrNull(() => btc.utils.taprootTweakPubkey(xOnly, merkleRoot));
}

type DecodedScript = ReturnType<typeof btc.Script.decode>;

function hasKeyPush(decoded: DecodedScript, xOnly: Uint8Array) {
  return decoded.some(element => element instanceof Uint8Array && equalBytes(element, xOnly));
}

function getKeyControl(decoded: DecodedScript, xOnly: Uint8Array): PsbtApprovalLeafControl | null {
  if (!hasKeyPush(decoded, xOnly)) return null;
  const [first, second] = decoded;
  const isSole =
    decoded.length === 2 &&
    first instanceof Uint8Array &&
    equalBytes(first, xOnly) &&
    second === 'CHECKSIG';
  return isSole ? 'sole' : 'joint';
}

interface LeafKeys {
  taproot: Uint8Array | null;
  nativeSegwit: Uint8Array | null;
}

function getLeafKeys({ taproot, nativeSegwit }: AccountScripts): LeafKeys {
  const taprootKey = taproot?.xOnly ?? null;
  const nativeSegwitKey = nativeSegwit?.xOnly ?? null;
  const isSameKey =
    taprootKey !== null && nativeSegwitKey !== null && equalBytes(taprootKey, nativeSegwitKey);
  return { taproot: taprootKey, nativeSegwit: isSameKey ? null : nativeSegwitKey };
}

type LeafCheck =
  | { kind: 'skip' }
  | {
      kind: 'match';
      leaf: PsbtApprovalLeaf;
      signingKey: PsbtApprovalSigningKey;
      internalKey: Uint8Array;
    }
  | { kind: 'bad' };

type TapLeafScript = NonNullable<TransactionInput['tapLeafScript']>[number];

function checkLeaf(entry: TapLeafScript, keys: LeafKeys, outputKey: Uint8Array): LeafCheck {
  const [controlBlock, scriptWithVersion] = entry;
  const leafVersion = scriptWithVersion[scriptWithVersion.length - 1];
  if (leafVersion === undefined) return { kind: 'bad' };
  const script = scriptWithVersion.slice(0, -1);
  const decoded = tryOrNull(() => btc.Script.decode(script));
  if (!decoded) return { kind: 'skip' };
  const taprootControl = keys.taproot ? getKeyControl(decoded, keys.taproot) : null;
  const nativeSegwitControl = keys.nativeSegwit ? getKeyControl(decoded, keys.nativeSegwit) : null;
  if (taprootControl !== null && nativeSegwitControl !== null) return { kind: 'bad' };
  const control = taprootControl ?? nativeSegwitControl;
  if (control === null) return { kind: 'skip' };
  const leafHash = tapLeafHash(script, leafVersion);
  const merkleRoot = computeMerkleRoot(leafHash, controlBlock.merklePath);
  const tweaked = tweakKey(controlBlock.internalKey, merkleRoot);
  if (!tweaked) return { kind: 'bad' };
  const [tweakedKey, parity] = tweaked;
  if (!equalBytes(tweakedKey, outputKey) || (controlBlock.version & 1) !== parity)
    return { kind: 'bad' };
  return {
    kind: 'match',
    signingKey: taprootControl === null ? 'native-segwit' : 'taproot',
    internalKey: controlBlock.internalKey,
    leaf: {
      scriptHex: bytesToHex(script),
      leafVersion,
      leafHash: bytesToHex(leafHash),
      control: leafVersion === TAP_LEAF_VERSION ? control : 'joint',
      scriptBytes: script.length,
      controlBlockBytes: btc.TaprootControlBlock.encode(controlBlock).length,
    },
  };
}

interface MatchTaprootArgs {
  input: TransactionInput;
  prevoutScript: Uint8Array;
  accountScripts: AccountScripts;
  budget: { leaves: number };
}

function isKeyPathOf(input: TransactionInput, xOnly: Uint8Array, outputKey: Uint8Array) {
  const tweaked = tweakKey(xOnly, input.tapMerkleRoot ?? emptyBytes);
  return tweaked !== null && equalBytes(tweaked[0], outputKey);
}

function isNativeSegwitKeyPath(
  input: TransactionInput,
  nativeSegwit: NonNullable<AccountScripts['nativeSegwit']>,
  prevoutScript: Uint8Array,
  outputKey: Uint8Array
) {
  if (!input.tapMerkleRoot) return equalBytes(prevoutScript, nativeSegwit.keyPathScript);
  const isInternalKey =
    input.tapInternalKey !== undefined && equalBytes(input.tapInternalKey, nativeSegwit.xOnly);
  return isInternalKey && isKeyPathOf(input, nativeSegwit.xOnly, outputKey);
}

function getKeyPath(
  input: TransactionInput,
  xOnly: Uint8Array,
  outputKey: Uint8Array,
  isAccountScript: boolean,
  hasProvenLeaf: boolean
): PsbtApprovalTaprootKeyPath | null {
  const merkleRoot = input.tapMerkleRoot ?? emptyBytes;
  const hasInternalKey = input.tapInternalKey !== undefined;
  if (input.tapInternalKey && !equalBytes(input.tapInternalKey, xOnly))
    return isAccountScript ? null : 'none';
  if (!isKeyPathOf(input, xOnly, outputKey)) {
    const isRootOmitted = input.tapMerkleRoot === undefined && hasProvenLeaf;
    return hasInternalKey && !isRootOmitted ? null : 'none';
  }
  return merkleRoot.length === 0 ? 'standard' : 'tweaked';
}

interface MatchOutputKeyArgs {
  input: TransactionInput;
  prevoutScript: Uint8Array;
  accountScripts: AccountScripts;
  keys: LeafKeys;
  outputKey: Uint8Array;
}

function matchOutputKey({
  input,
  prevoutScript,
  accountScripts,
  keys,
  outputKey,
}: MatchOutputKeyArgs): PsbtApprovalAccountMatch {
  const { taproot } = accountScripts;
  const entries = input.tapLeafScript ?? [];
  const checks = entries.map(entry => checkLeaf(entry, keys, outputKey));
  if (checks.some(check => check.kind === 'bad')) return { kind: 'inconsistent' };
  const nativeSegwit = keys.nativeSegwit ? accountScripts.nativeSegwit : null;
  if (nativeSegwit && isNativeSegwitKeyPath(input, nativeSegwit, prevoutScript, outputKey))
    return { kind: 'inconsistent' };
  const isAccountScript = taproot !== null && equalBytes(prevoutScript, taproot.script);
  const matches = checks.flatMap(check => (check.kind === 'match' ? [check] : []));
  const hasProvenLeaf =
    taproot !== null &&
    matches.some(
      match => match.signingKey === 'taproot' && equalBytes(match.internalKey, taproot.xOnly)
    );
  const keyPath = taproot
    ? getKeyPath(input, taproot.xOnly, outputKey, isAccountScript, hasProvenLeaf)
    : 'none';
  if (keyPath === null) return { kind: 'inconsistent' };
  const leaves = matches.map(match => match.leaf);
  const hasInternalKey = input.tapInternalKey !== undefined;
  const hasNativeSegwitLeaf = matches.some(match => match.signingKey === 'native-segwit');
  if (hasNativeSegwitLeaf) {
    const isOnlySigningKey =
      keyPath === 'none' && matches.every(match => match.signingKey === 'native-segwit');
    return isOnlySigningKey
      ? { kind: 'taproot', keyPath, hasInternalKey, leaves, signingKey: 'native-segwit' }
      : { kind: 'inconsistent' };
  }
  if (!taproot) return { kind: 'none' };
  if (keyPath === 'none' && leaves.length === 0)
    return isAccountScript ? { kind: 'inconsistent' } : { kind: 'none' };
  return { kind: 'taproot', keyPath, hasInternalKey, leaves, signingKey: 'taproot' };
}

export function matchTaproot({
  input,
  prevoutScript,
  accountScripts,
  budget,
}: MatchTaprootArgs): Checked<PsbtApprovalAccountMatch> {
  const keys = getLeafKeys(accountScripts);
  if (!keys.taproot && !keys.nativeSegwit) return pass({ kind: 'none' });
  const decoded = decodeOutScript(prevoutScript);
  if (decoded?.type !== 'tr') return pass({ kind: 'none' });
  budget.leaves -= input.tapLeafScript?.length ?? 0;
  if (budget.leaves < 0) return fail('psbt-too-complex');
  return pass(
    matchOutputKey({ input, prevoutScript, accountScripts, keys, outputKey: decoded.pubkey })
  );
}
