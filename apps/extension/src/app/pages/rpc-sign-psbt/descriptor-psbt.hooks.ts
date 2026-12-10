import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';

import {
  compileWshDescriptor,
  compilesToP2wpkhScriptCode,
  findAccountDescriptorKey,
  getDescriptorMatchingInputIndexes,
  makeNativeSegwitAddressIndexDerivationPath,
  resolveLedgerSignableDescriptor,
} from '@leather.io/bitcoin';

import { useWalletType } from '@app/common/use-wallet-type';
import { useLedgerFlow } from '@app/features/ledger/flow/ledger-flow.context';
import { unwrapLedgerSigningOutcome } from '@app/features/ledger/flow/unwrap-ledger-signing-outcome';
import { assertLedgerBitcoinInputLimit } from '@app/features/ledger/utils/ledger-bitcoin-input-limit';
import { usePsbtSigner } from '@app/features/psbt-signer/hooks/use-psbt-signer';
import { useCurrentNetwork } from '@app/store/networks/networks.selectors';

import { useCurrentAccountId } from '../../store/accounts/account';
import { useCurrentNativeSegwitAccount } from '../../store/accounts/blockchain/bitcoin/native-segwit-account.hooks';

// Prepares a PSBT for signing against a `wsh(...)` miniscript descriptor. The
// descriptor is the source of truth: we compile it to a witness script and
// scriptPubKey, confirm the current account's native segwit xpub is one of its
// keys, attach the witness script to every input the descriptor locks, and build
// a signing config targeting those inputs at address index 0. The plan is
// wallet-agnostic — software signs it directly, Ledger signs it on-device.
function useGetDescriptorSigningPlan() {
  const network = useCurrentNetwork();
  const accountId = useCurrentAccountId();
  const nativeSegwitAccount = useCurrentNativeSegwitAccount();

  return (psbtHex: string, descriptor: string) => {
    if (!nativeSegwitAccount) throw new Error('No native segwit account available');

    if (compilesToP2wpkhScriptCode(descriptor))
      throw new Error('Descriptor is not supported for signing');

    const compiled = compileWshDescriptor(descriptor);
    const { scriptPubKey, witnessScript } = compiled;

    const accountDescriptorKey = findAccountDescriptorKey(compiled, nativeSegwitAccount.keychain);
    if (!accountDescriptorKey) throw new Error('Current account is not part of this descriptor');

    const tx = btc.Transaction.fromPSBT(hexToBytes(psbtHex));
    const inputIndexes = getDescriptorMatchingInputIndexes(tx, scriptPubKey);
    if (!inputIndexes.length) throw new Error('No PSBT input is locked by the provided descriptor');

    const derivationPath = makeNativeSegwitAddressIndexDerivationPath({
      network: network.chain.bitcoin.mode,
      accountIndex: accountId.accountIndex,
      changeIndex: accountDescriptorKey.changeIndex,
      addressIndex: accountDescriptorKey.addressIndex,
    });

    inputIndexes.forEach(index => tx.updateInput(index, { witnessScript }));
    const signingConfig = inputIndexes.map(index => ({ index, derivationPath }));

    return { tx, signingConfig, inputIndexes, accountKey: accountDescriptorKey.key };
  };
}

// Signs a descriptor-locked PSBT with the current account, dispatching on wallet
// type: software signs through the shared `signPsbt` pipeline, Ledger routes
// through the multi-step device flow (the descriptor is threaded via nav state).
// The shared signer skips inputs it can't sign, so we treat any matched input
// left unsigned as a hard error rather than returning a falsely-signed PSBT.
export function useSignDescriptorPsbt() {
  const getDescriptorSigningPlan = useGetDescriptorSigningPlan();
  const { signPsbt } = usePsbtSigner();
  const { whenWallet } = useWalletType();
  const ledgerFlow = useLedgerFlow();

  return async (psbtHex: string, descriptor: string) => {
    const { tx, signingConfig, inputIndexes, accountKey } = getDescriptorSigningPlan(
      psbtHex,
      descriptor
    );

    const signedTx = await whenWallet({
      software: () => signPsbt({ tx, signingConfig }),
      async ledger() {
        assertLedgerBitcoinInputLimit(tx.inputsLength);
        const ledgerDescriptor = resolveLedgerSignableDescriptor({
          descriptor,
          psbt: tx.toPSBT(),
          inputIndexes,
          accountKey,
        });
        if (!ledgerDescriptor)
          throw new Error(
            'Ledger cannot sign this descriptor: a co-signer raw public key could not be resolved to an xpub from PSBT_GLOBAL_XPUB and PSBT_IN_BIP32_DERIVATION.'
          );

        const outcome = await ledgerFlow.sign({
          kind: 'sign-bitcoin-tx',
          psbt: tx.toPSBT(),
          inputsToSign: signingConfig,
          descriptor: ledgerDescriptor,
          settleOnRejection: false,
        });
        return unwrapLedgerSigningOutcome(outcome);
      },
    })();
    if (!signedTx) return null;

    const accountPubkeyHex = bytesToHex(accountKey.pubkey);
    if (
      inputIndexes.some(
        index =>
          !signedTx
            .getInput(index)
            .partialSig?.some(([pubkey]) => bytesToHex(pubkey) === accountPubkeyHex)
      )
    )
      throw new Error('Failed to add signature to descriptor input');

    return signedTx;
  };
}
