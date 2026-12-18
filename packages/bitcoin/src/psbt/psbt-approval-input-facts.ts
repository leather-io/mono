import type {
  PsbtApprovalAccountMatch,
  PsbtApprovalBinding,
  PsbtApprovalFacts,
  PsbtApprovalInputAmount,
  PsbtApprovalInputOwner,
  PsbtApprovalInputReading,
} from './psbt-approval-reading.types';
import { type WalletUtxo, type WalletUtxos, toOutpointKey } from './psbt-approval-wallet-utxos';

type WalletMatch = { kind: 'none' } | { kind: 'match'; utxo: WalletUtxo } | { kind: 'mismatch' };

function getWalletMatch(input: PsbtApprovalInputReading, walletUtxos: WalletUtxos): WalletMatch {
  const utxo = walletUtxos.get(toOutpointKey(input.txid, input.vout));
  if (!utxo) return { kind: 'none' };
  if (!input.prevout) return { kind: 'match', utxo };
  const isSame = input.prevout.scriptHex === utxo.scriptHex && input.prevout.amount === utxo.sats;
  return isSame ? { kind: 'match', utxo } : { kind: 'mismatch' };
}

function getTaprootOwner(match: PsbtApprovalAccountMatch): PsbtApprovalInputOwner | null {
  if (match.kind !== 'taproot') return null;
  if (match.keyPath !== 'none') return 'account';
  return match.leaves.some(leaf => leaf.control === 'sole') ? 'account' : 'shared';
}

function getInputOwner(
  input: PsbtApprovalInputReading,
  walletMatch: WalletMatch,
  isScriptKnown: boolean,
  policyScriptHex: string | null
): PsbtApprovalInputOwner {
  if (!isScriptKnown) return 'unknown';
  const scriptHex =
    walletMatch.kind === 'match' ? walletMatch.utxo.scriptHex : input.prevout?.scriptHex;
  if (scriptHex === policyScriptHex) return 'policy';
  const isCoinWithoutData = walletMatch.kind === 'match' && input.prevout === null;
  if (input.prevout?.accountScript || isCoinWithoutData) return 'account';
  return getTaprootOwner(input.accountMatch) ?? 'other';
}

export interface InputFacts {
  reading: PsbtApprovalInputReading;
  walletMatch: WalletMatch;
  owner: PsbtApprovalInputOwner;
  amount: PsbtApprovalInputAmount;
  isScriptFinal: boolean;
  isProven: boolean;
  isPolicy: boolean;
}

function isProvenByData(input: PsbtApprovalInputReading, walletMatch: WalletMatch) {
  const isProvenTransaction =
    input.prevout?.source === 'previous-transaction' && input.prevout.matchesOutpoint;
  return isProvenTransaction || walletMatch.kind === 'match';
}

function getAmount(
  input: PsbtApprovalInputReading,
  walletMatch: WalletMatch,
  binding: PsbtApprovalBinding
): PsbtApprovalInputAmount {
  const { prevout } = input;
  if (walletMatch.kind === 'mismatch') return { status: 'unknown' };
  if (prevout && !prevout.matchesOutpoint) return { status: 'unknown' };
  if (prevout?.source === 'previous-transaction')
    return { status: 'known', sats: prevout.amount, source: 'previous-transaction' };
  if (walletMatch.kind === 'match')
    return { status: 'known', sats: walletMatch.utxo.sats, source: 'wallet-utxo' };
  if (!prevout) return { status: 'unknown' };
  if (binding.allBindEveryInput)
    return { status: 'known', sats: prevout.amount, source: 'taproot-commitment' };
  return { status: 'unknown' };
}

export function getInputFacts(
  reading: PsbtApprovalFacts,
  binding: PsbtApprovalBinding,
  walletUtxos: WalletUtxos,
  policyScriptHex: string | null
): InputFacts[] {
  return reading.inputs.map(input => {
    const walletMatch = getWalletMatch(input, walletUtxos);
    const amount = getAmount(input, walletMatch, binding);
    const isProven = isProvenByData(input, walletMatch);
    const isCommittedByTaproot = input.prevout !== null && binding.allBindEveryInput;
    const isScriptFinal = isProven || isCommittedByTaproot;
    return {
      reading: input,
      walletMatch,
      owner: getInputOwner(input, walletMatch, isScriptFinal, policyScriptHex),
      amount,
      isScriptFinal,
      isProven,
      isPolicy: policyScriptHex !== null && input.prevout?.scriptHex === policyScriptHex,
    };
  });
}
