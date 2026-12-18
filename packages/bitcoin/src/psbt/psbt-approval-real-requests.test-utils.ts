import ecc from '@bitcoinerlab/secp256k1';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import { HDKey } from '@scure/bip32';
import { mnemonicToSeedSync } from '@scure/bip39';
import * as btc from '@scure/btc-signer';
import { tapLeafHash } from '@scure/btc-signer/payment';
import * as bitcoin from 'bitcoinjs-lib';

import { compileWshDescriptor } from '../descriptors/wsh-descriptor';
import type {
  PsbtApprovalReadingContext,
  PsbtApprovalSigningInput,
  PsbtApprovalWalletUtxo,
} from './psbt-approval-reading.types';

bitcoin.initEccLib(ecc);

const testMnemonic =
  'token spatial butter drill city debate pipe shoot target pencil tonight gallery dog globe copy hybrid convince spell load maximum impose crazy engage way';
const root = HDKey.fromMasterSeed(mnemonicToSeedSync(testMnemonic));
const network = bitcoin.networks.bitcoin;

interface TestKey {
  privateKey: Uint8Array;
  publicKey: Uint8Array;
  xOnly: Uint8Array;
}

function deriveKey(path: string): TestKey {
  const { privateKey, publicKey } = root.derive(path);
  if (!privateKey || !publicKey) throw new Error(`no key at ${path}`);
  return { privateKey, publicKey, xOnly: publicKey.slice(1) };
}

const walletNativeSegwit = deriveKey("m/84'/0'/0'/0/0");
const walletTaproot = deriveKey("m/86'/0'/0'/0/0");
const sbtcSigners = deriveKey("m/86'/0'/7'/0/0");
const seller = deriveKey("m/86'/0'/8'/0/0");
const sellerPayout = deriveKey("m/84'/0'/8'/0/0");
const marketplace = deriveKey("m/84'/0'/9'/0/0");
const buyer = deriveKey("m/86'/0'/10'/0/0");
const firstCosigner = deriveKey("m/84'/0'/11'/0/0");
const secondCosigner = deriveKey("m/84'/0'/12'/0/0");
const finalityProvider = deriveKey("m/86'/0'/13'/0/0");
const covenantMembers = [14, 15, 16].map(account => deriveKey(`m/86'/0'/${account}'/0/0`));
const swapCounterparty = deriveKey("m/84'/0'/17'/0/0");

interface Destination {
  script: Uint8Array;
  address: string;
}

function toDestination({ output, address }: bitcoin.Payment): Destination {
  if (!output || !address) throw new Error('payment has no output script');
  return { script: output, address };
}

function nativeSegwitOf(key: TestKey) {
  return toDestination(bitcoin.payments.p2wpkh({ pubkey: key.publicKey, network }));
}

function taprootOf(key: TestKey) {
  return toDestination(bitcoin.payments.p2tr({ internalPubkey: key.xOnly, network }));
}

const walletPayment = nativeSegwitOf(walletNativeSegwit);
const walletOrdinals = taprootOf(walletTaproot);
const sellerOrdinals = taprootOf(seller);
const sellerReceive = nativeSegwitOf(sellerPayout);
const marketplaceFees = nativeSegwitOf(marketplace);
const buyerOrdinals = taprootOf(buyer);

interface FundingOutput {
  script: Uint8Array;
  value: bigint;
}

interface Funding {
  txid: string;
  raw: Uint8Array;
  outputs: FundingOutput[];
}

function fundingTransaction(salt: number, outputs: FundingOutput[]): Funding {
  const transaction = new bitcoin.Transaction();
  transaction.version = 2;
  transaction.addInput(new Uint8Array(32).fill(salt), 0);
  outputs.forEach(output => transaction.addOutput(output.script, output.value));
  return { txid: transaction.getId(), raw: transaction.toBuffer(), outputs };
}

function fundingOutput(funding: Funding, vout: number) {
  const output = funding.outputs[vout];
  if (!output) throw new Error(`funding has no output ${vout}`);
  return output;
}

function toWalletUtxo(funding: Funding, vout: number): PsbtApprovalWalletUtxo {
  const { script, value } = fundingOutput(funding, vout);
  return { txid: funding.txid, vout, sats: value, scriptHex: bytesToHex(script) };
}

const walletContext: PsbtApprovalReadingContext = {
  signingAccount: { address: walletPayment.address, index: 0, signer: 'software' },
  network: { id: 'mainnet', mode: 'mainnet' },
  bitcoinNetwork: 'mainnet',
  accountKeys: { nativeSegwit: walletNativeSegwit.publicKey, taproot: walletTaproot.publicKey },
  walletUtxos: [],
  signAtIndex: null,
  allowedSighash: [],
  broadcast: false,
  requestedDescriptor: null,
  requestedNetwork: null,
  requestedAccount: null,
};

export interface RealRequest {
  psbt: Uint8Array;
  context: PsbtApprovalReadingContext;
  previousTransactions: Uint8Array[];
}

const numsXCoordinate = hexToBytes(
  '50929b74c1a04954b78b4b6035e97a5e078a5a0f28ec96d547bfee9ace803ac0'
);
const sbtcDepositMaxFee = 80_000;
const sbtcReclaimLockTime = 144;
const sbtcReclaimFee = 5_000n;
const sbtcDepositAmount = 100_000n;
const sbtcDepositChange = 250_000n;
const tapscriptLeafVersion = 0xc0;
const stacksPrincipalPrefix = [0x05, 0x16];

function createSbtcDepositScript(signersKey: Uint8Array) {
  const maxFee = new Uint8Array(8);
  new DataView(maxFee.buffer).setBigUint64(0, BigInt(sbtcDepositMaxFee));
  const recipient = [...stacksPrincipalPrefix, ...new Uint8Array(20).fill(0x11)];
  return bitcoin.script.compile([
    Uint8Array.from([...maxFee, ...recipient]),
    bitcoin.opcodes.OP_DROP,
    signersKey,
    bitcoin.opcodes.OP_CHECKSIG,
  ]);
}

function createSbtcReclaimScript(lockTime: number, reclaimKeys: Uint8Array[], threshold: number) {
  const [firstKey, ...otherKeys] = reclaimKeys;
  if (!firstKey) throw new Error('a reclaim script needs a key');
  const multiKeyTail =
    otherKeys.length > 0
      ? [
          ...otherKeys.flatMap(key => [key, bitcoin.opcodes.OP_CHECKSIGADD]),
          bitcoin.script.number.encode(threshold),
          bitcoin.opcodes.OP_NUMEQUAL,
        ]
      : [];
  return bitcoin.script.compile([
    bitcoin.script.number.encode(lockTime),
    bitcoin.opcodes.OP_CHECKSEQUENCEVERIFY,
    bitcoin.opcodes.OP_DROP,
    firstKey,
    bitcoin.opcodes.OP_CHECKSIG,
    ...multiKeyTail,
  ]);
}

export type ScriptPathKey = 'native-segwit' | 'taproot';
export type SbtcReclaimLeaf = ScriptPathKey | 'asigna-multisig';

const asignaThreshold = 2;

function scriptPathKeyOf(key: ScriptPathKey) {
  return key === 'taproot' ? walletTaproot : walletNativeSegwit;
}

function sbtcReclaimScript(leaf: SbtcReclaimLeaf) {
  if (leaf === 'asigna-multisig')
    return createSbtcReclaimScript(
      sbtcReclaimLockTime,
      [firstCosigner.xOnly, walletNativeSegwit.xOnly, secondCosigner.xOnly],
      asignaThreshold
    );
  return createSbtcReclaimScript(sbtcReclaimLockTime, [scriptPathKeyOf(leaf).xOnly], 1);
}

function sbtcDepositPayment(leaf: SbtcReclaimLeaf) {
  const reclaimScript = sbtcReclaimScript(leaf);
  const deposit = bitcoin.payments.p2tr({
    internalPubkey: numsXCoordinate,
    scriptTree: [{ output: createSbtcDepositScript(sbtcSigners.xOnly) }, { output: reclaimScript }],
    redeem: { output: reclaimScript, redeemVersion: tapscriptLeafVersion },
    network,
  });
  const controlBlock = deposit.witness?.at(-1);
  if (!deposit.output || !controlBlock) throw new Error('failed to construct the deposit output');
  return { script: deposit.output, reclaimScript, controlBlock };
}

export const sbtcReclaim = {
  fee: sbtcReclaimFee,
  returned: sbtcDepositAmount - sbtcReclaimFee,
};

function leafSigningInput(key: ScriptPathKey, leafScript: Uint8Array): PsbtApprovalSigningInput {
  const { xOnly, publicKey } = scriptPathKeyOf(key);
  return {
    index: 0,
    key,
    publicKey: bytesToHex(key === 'taproot' ? xOnly : publicKey),
    supplyInternalKey: false,
    sighashType: 0x00,
    taprootKeyPath: false,
    leafHashes: [bytesToHex(tapLeafHash(leafScript, tapscriptLeafVersion))],
  };
}

export function sbtcReclaimSigningInput(leaf: SbtcReclaimLeaf) {
  return leafSigningInput(
    leaf === 'taproot' ? 'taproot' : 'native-segwit',
    sbtcReclaimScript(leaf)
  );
}

export function buildSbtcReclaimRequest(leaf: SbtcReclaimLeaf): RealRequest {
  const deposit = sbtcDepositPayment(leaf);
  const depositTransaction = fundingTransaction(0x51, [
    { script: deposit.script, value: sbtcDepositAmount },
    { script: walletPayment.script, value: sbtcDepositChange },
  ]);

  const psbt = new bitcoin.Psbt({ network });
  psbt.addInput({
    hash: depositTransaction.txid,
    index: 0,
    sequence: sbtcReclaimLockTime,
    witnessUtxo: { script: deposit.script, value: sbtcDepositAmount },
    tapLeafScript: [
      {
        leafVersion: tapscriptLeafVersion,
        script: deposit.reclaimScript,
        controlBlock: deposit.controlBlock,
      },
    ],
  });
  psbt.addOutput({ address: walletPayment.address, value: sbtcDepositAmount - sbtcReclaimFee });

  return {
    psbt: psbt.toBuffer(),
    context: {
      ...walletContext,
      walletUtxos: [toWalletUtxo(depositTransaction, 1)],
      requestedNetwork: 'mainnet',
    },
    previousTransactions: [depositTransaction.raw],
  };
}

const sighashSingleAnyoneCanPay = 0x83;
const dummyUtxoValue = 600n;
const ordinalsPostageValue = 10_000n;
const listingPrice = 1_000_000n;
const takerFeeBasisPoints = 200n;
const basisPoints = 10_000n;
const paymentUtxoValue = 1_500_000n;
const networkFee = 4_200n;
const witnessStackOfOneSchnorrSignature = [0x01, 0x41];

type MarketplaceUtxoData = 'previous-transaction' | 'witness-utxo';
export type MarketplaceSellerInput = 'unsigned' | 'signed' | 'finalized';

interface MarketplaceBuyOptions {
  utxoData: MarketplaceUtxoData;
  sellerInput: MarketplaceSellerInput;
}

const platformFee = (listingPrice * takerFeeBasisPoints) / basisPoints;
const sellerPayoutValue = listingPrice + ordinalsPostageValue;
const buyerOutputsBeforeChange = dummyUtxoValue * 2n + ordinalsPostageValue + dummyUtxoValue * 2n;
const buyerInputTotal = dummyUtxoValue * 2n + paymentUtxoValue;
const changeValue =
  buyerInputTotal +
  ordinalsPostageValue -
  buyerOutputsBeforeChange -
  sellerPayoutValue -
  platformFee -
  networkFee;

const buyerInputIndexes = [0, 1, 3];

export const marketplaceBuy = {
  buyerInputIndexes,
  spent: buyerInputTotal,
  returned: buyerOutputsBeforeChange + changeValue,
  paid: buyerInputTotal - buyerOutputsBeforeChange - changeValue,
  fee: networkFee,
};

function signListing(ordinal: Funding) {
  const { script, value } = fundingOutput(ordinal, 0);
  const listing = new bitcoin.Psbt({ network });
  listing.addInput({
    hash: ordinal.txid,
    index: 0,
    nonWitnessUtxo: ordinal.raw,
    witnessUtxo: { script, value },
    sighashType: sighashSingleAnyoneCanPay,
    tapInternalKey: seller.xOnly,
  });
  listing.addOutput({ address: sellerReceive.address, value: sellerPayoutValue });
  const transaction = btc.Transaction.fromPSBT(listing.toBuffer());
  transaction.signIdx(seller.privateKey, 0, [sighashSingleAnyoneCanPay]);
  const signature = transaction.getInput(0).tapKeySig;
  if (!signature) throw new Error('the listing was not signed');
  return signature;
}

function sellerSignatureFields(ordinal: Funding, sellerInput: MarketplaceSellerInput) {
  if (sellerInput === 'unsigned') return {};
  const signature = signListing(ordinal);
  if (sellerInput === 'signed')
    return { sighashType: sighashSingleAnyoneCanPay, tapKeySig: signature };
  return {
    sighashType: sighashSingleAnyoneCanPay,
    finalScriptWitness: Uint8Array.from([...witnessStackOfOneSchnorrSignature, ...signature]),
  };
}

function buyerInput(funding: Funding, utxoData: MarketplaceUtxoData) {
  const { script, value } = fundingOutput(funding, 0);
  if (utxoData === 'witness-utxo')
    return { hash: funding.txid, index: 0, witnessUtxo: { script, value } };
  return { hash: funding.txid, index: 0, nonWitnessUtxo: funding.raw };
}

export function buildMarketplaceBuyRequest({
  utxoData,
  sellerInput,
}: MarketplaceBuyOptions): RealRequest {
  const firstDummy = fundingTransaction(0x61, [
    { script: walletPayment.script, value: dummyUtxoValue },
  ]);
  const secondDummy = fundingTransaction(0x62, [
    { script: walletPayment.script, value: dummyUtxoValue },
  ]);
  const paymentCoin = fundingTransaction(0x63, [
    { script: walletPayment.script, value: paymentUtxoValue },
  ]);
  const ordinal = fundingTransaction(0x64, [
    { script: sellerOrdinals.script, value: ordinalsPostageValue },
  ]);
  const ordinalOutput = fundingOutput(ordinal, 0);

  const psbt = new bitcoin.Psbt({ network });
  psbt.addInput(buyerInput(firstDummy, utxoData));
  psbt.addInput(buyerInput(secondDummy, utxoData));
  psbt.addOutput({ address: walletPayment.address, value: dummyUtxoValue * 2n });
  psbt.addOutput({ address: walletOrdinals.address, value: ordinalsPostageValue });
  psbt.addInput({
    hash: ordinal.txid,
    index: 0,
    ...(utxoData === 'previous-transaction' ? { nonWitnessUtxo: ordinal.raw } : {}),
    witnessUtxo: { script: ordinalOutput.script, value: ordinalOutput.value },
    tapInternalKey: seller.xOnly,
    ...sellerSignatureFields(ordinal, sellerInput),
  });
  psbt.addOutput({ address: sellerReceive.address, value: sellerPayoutValue });
  psbt.addInput(buyerInput(paymentCoin, utxoData));
  psbt.addOutput({ address: marketplaceFees.address, value: platformFee });
  psbt.addOutput({ address: walletPayment.address, value: dummyUtxoValue });
  psbt.addOutput({ address: walletPayment.address, value: dummyUtxoValue });
  psbt.addOutput({ address: walletPayment.address, value: changeValue });

  return {
    psbt: psbt.toBuffer(),
    context: {
      ...walletContext,
      walletUtxos: [firstDummy, secondDummy, paymentCoin].map(funding => toWalletUtxo(funding, 0)),
      signAtIndex: buyerInputIndexes,
    },
    previousTransactions: [firstDummy, secondDummy, paymentCoin, ordinal].map(
      funding => funding.raw
    ),
  };
}

export type WalletSendRecipient = 'payment-address' | 'sbtc-deposit';

const sendCoinValue = 400_000n;
const sendAmount = 100_000n;
const sendFee = 1_500n;

export const walletSend = {
  spent: sendCoinValue,
  returned: sendCoinValue - sendAmount - sendFee,
  fee: sendFee,
};

export function buildWalletSendRequest(recipient: WalletSendRecipient): RealRequest {
  const coin = fundingTransaction(0x71, [{ script: walletPayment.script, value: sendCoinValue }]);
  const recipientScript =
    recipient === 'sbtc-deposit'
      ? sbtcDepositPayment('native-segwit').script
      : sellerReceive.script;
  const transaction = new btc.Transaction();
  transaction.addInput({
    txid: coin.txid,
    index: 0,
    sequence: 0,
    witnessUtxo: { script: walletPayment.script, amount: sendCoinValue },
  });
  transaction.addOutput({ script: recipientScript, amount: sendAmount });
  transaction.addOutput({ script: walletPayment.script, amount: walletSend.returned });
  return {
    psbt: transaction.toPSBT(),
    context: { ...walletContext, walletUtxos: [toWalletUtxo(coin, 0)], broadcast: true },
    previousTransactions: [coin.raw],
  };
}

const inscriptionSendFeeCoinValue = 50_000n;
const inscriptionSendFee = 2_000n;

export const ordinalSend = {
  spent: ordinalsPostageValue + inscriptionSendFeeCoinValue,
  returned: inscriptionSendFeeCoinValue - inscriptionSendFee,
  fee: inscriptionSendFee,
};

export function buildOrdinalSendRequest(): RealRequest {
  const inscription = fundingTransaction(0x72, [
    { script: walletOrdinals.script, value: ordinalsPostageValue },
  ]);
  const feeCoin = fundingTransaction(0x73, [
    { script: walletPayment.script, value: inscriptionSendFeeCoinValue },
  ]);
  const transaction = new btc.Transaction();
  transaction.addInput({
    txid: inscription.txid,
    index: 0,
    tapInternalKey: walletTaproot.xOnly,
    sequence: 0,
    witnessUtxo: { script: walletOrdinals.script, amount: ordinalsPostageValue },
  });
  transaction.addInput({
    txid: feeCoin.txid,
    index: 0,
    sequence: 0,
    witnessUtxo: { script: walletPayment.script, amount: inscriptionSendFeeCoinValue },
  });
  transaction.addOutput({ script: buyerOrdinals.script, amount: ordinalsPostageValue });
  transaction.addOutput({ script: walletPayment.script, amount: ordinalSend.returned });
  return {
    psbt: transaction.toPSBT(),
    context: {
      ...walletContext,
      walletUtxos: [toWalletUtxo(inscription, 0), toWalletUtxo(feeCoin, 0)],
      broadcast: true,
    },
    previousTransactions: [inscription.raw, feeCoin.raw],
  };
}

export const marketplaceListing = {
  sighashType: sighashSingleAnyoneCanPay,
  spent: ordinalsPostageValue,
  returned: sellerPayoutValue,
};

interface MarketplaceListingOptions {
  allowsSighash: boolean;
}

export function buildMarketplaceListingRequest({
  allowsSighash,
}: MarketplaceListingOptions): RealRequest {
  const ordinal = fundingTransaction(0x74, [
    { script: walletOrdinals.script, value: ordinalsPostageValue },
  ]);
  const psbt = new bitcoin.Psbt({ network });
  psbt.addInput({
    hash: ordinal.txid,
    index: 0,
    nonWitnessUtxo: ordinal.raw,
    witnessUtxo: { script: walletOrdinals.script, value: ordinalsPostageValue },
    sighashType: sighashSingleAnyoneCanPay,
    tapInternalKey: walletTaproot.xOnly,
  });
  psbt.addOutput({ address: walletPayment.address, value: sellerPayoutValue });
  return {
    psbt: psbt.toBuffer(),
    context: {
      ...walletContext,
      walletUtxos: [toWalletUtxo(ordinal, 0)],
      signAtIndex: [0],
      allowedSighash: allowsSighash ? [sighashSingleAnyoneCanPay] : [],
    },
    previousTransactions: [ordinal.raw],
  };
}

const dummySetupCoinValue = 80_000n;
const dummySetupFee = 900n;

export const dummyCoinSetup = {
  spent: dummySetupCoinValue,
  returned: dummySetupCoinValue - dummySetupFee,
  fee: dummySetupFee,
};

export function buildDummyCoinSetupRequest(): RealRequest {
  const coin = fundingTransaction(0x75, [
    { script: walletPayment.script, value: dummySetupCoinValue },
  ]);
  const psbt = new bitcoin.Psbt({ network });
  psbt.addInput({ hash: coin.txid, index: 0, nonWitnessUtxo: coin.raw });
  psbt.addOutput({ address: walletPayment.address, value: dummyUtxoValue });
  psbt.addOutput({ address: walletPayment.address, value: dummyUtxoValue });
  psbt.addOutput({
    address: walletPayment.address,
    value: dummySetupCoinValue - dummyUtxoValue * 2n - dummySetupFee,
  });
  return {
    psbt: psbt.toBuffer(),
    context: { ...walletContext, walletUtxos: [toWalletUtxo(coin, 0)], signAtIndex: [0] },
    previousTransactions: [coin.raw],
  };
}

const offerAmount = 250_000n;
const offerBuyerCoinValue = 300_000n;
const offerFee = 1_800n;
const witnessStackOfOneDefaultSchnorrSignature = [0x01, 0x40];

export const inscriptionOffer = {
  spent: ordinalsPostageValue,
  returned: offerAmount + ordinalsPostageValue,
  fee: offerFee,
};

export function buildInscriptionOfferRequest(): RealRequest {
  const inscription = fundingTransaction(0x76, [
    { script: walletOrdinals.script, value: ordinalsPostageValue },
  ]);
  const buyerCoin = fundingTransaction(0x77, [
    { script: buyerOrdinals.script, value: offerBuyerCoinValue },
  ]);
  const psbt = new bitcoin.Psbt({ network });
  psbt.addInput({
    hash: inscription.txid,
    index: 0,
    sequence: 0xfffffffd,
    witnessUtxo: { script: walletOrdinals.script, value: ordinalsPostageValue },
  });
  psbt.addInput({
    hash: buyerCoin.txid,
    index: 0,
    sequence: 0xfffffffd,
    nonWitnessUtxo: buyerCoin.raw,
    witnessUtxo: { script: buyerOrdinals.script, value: offerBuyerCoinValue },
  });
  psbt.addOutput({ address: buyerOrdinals.address, value: ordinalsPostageValue });
  psbt.addOutput({ address: walletOrdinals.address, value: offerAmount + ordinalsPostageValue });
  psbt.addOutput({
    address: buyerOrdinals.address,
    value: offerBuyerCoinValue - offerAmount - ordinalsPostageValue - offerFee,
  });
  psbt.updateInput(1, {
    finalScriptWitness: Uint8Array.from([
      ...witnessStackOfOneDefaultSchnorrSignature,
      ...new Uint8Array(64).fill(0x07),
    ]),
  });
  return {
    psbt: psbt.toBuffer(),
    context: { ...walletContext, walletUtxos: [toWalletUtxo(inscription, 0)], signAtIndex: [0] },
    previousTransactions: [inscription.raw, buyerCoin.raw],
  };
}

const vaultCoinValue = 600_000n;
const vaultSpendAmount = 150_000n;
const vaultFee = 2_500n;

function accountExtendedPublicKey(account: number) {
  return root.derive(`m/48'/0'/${account}'/2'`).publicExtendedKey;
}

export function buildMultisigVaultSpendRequest(): RealRequest {
  const cosigners = [0, 1, 2].map(account => `${accountExtendedPublicKey(account)}/0/0`);
  const descriptor = `wsh(sortedmulti(2,${cosigners.join(',')}))`;
  const vault = compileWshDescriptor(descriptor);
  const coin = fundingTransaction(0x78, [{ script: vault.scriptPubKey, value: vaultCoinValue }]);
  const psbt = new bitcoin.Psbt({ network });
  psbt.addInput({
    hash: coin.txid,
    index: 0,
    witnessUtxo: { script: vault.scriptPubKey, value: vaultCoinValue },
    witnessScript: vault.witnessScript,
  });
  psbt.addOutput({ address: sellerReceive.address, value: vaultSpendAmount });
  psbt.addOutput({
    script: vault.scriptPubKey,
    value: vaultCoinValue - vaultSpendAmount - vaultFee,
  });
  return {
    psbt: psbt.toBuffer(),
    context: {
      ...walletContext,
      requestedDescriptor: descriptor,
      accountExtendedKey: root.derive("m/84'/0'/0'").publicExtendedKey,
    },
    previousTransactions: [coin.raw],
  };
}

const babylonStakingTimeLock = 64_000;
const babylonCovenantThreshold = 2;
const babylonStakeValue = 500_000n;
const babylonWithdrawFee = 3_000n;

function concatScripts(scripts: Uint8Array[]) {
  return Uint8Array.from(scripts.flatMap(script => [...script]));
}

function babylonSingleKeyScript(key: Uint8Array, withVerify: boolean) {
  return bitcoin.script.compile([
    key,
    withVerify ? bitcoin.opcodes.OP_CHECKSIGVERIFY : bitcoin.opcodes.OP_CHECKSIG,
  ]);
}

function babylonCovenantScript() {
  const [firstKey, ...otherKeys] = covenantMembers
    .map(member => member.xOnly)
    .sort((left, right) => bytesToHex(left).localeCompare(bytesToHex(right)));
  if (!firstKey) throw new Error('a covenant needs a key');
  return bitcoin.script.compile([
    firstKey,
    bitcoin.opcodes.OP_CHECKSIG,
    ...otherKeys.flatMap(key => [key, bitcoin.opcodes.OP_CHECKSIGADD]),
    bitcoin.script.number.encode(babylonCovenantThreshold),
    bitcoin.opcodes.OP_NUMEQUAL,
  ]);
}

function babylonTimelockScript(stakerKey: Uint8Array) {
  return bitcoin.script.compile([
    stakerKey,
    bitcoin.opcodes.OP_CHECKSIGVERIFY,
    bitcoin.script.number.encode(babylonStakingTimeLock),
    bitcoin.opcodes.OP_CHECKSEQUENCEVERIFY,
  ]);
}

export const babylonWithdraw = {
  spent: babylonStakeValue,
  fee: babylonWithdrawFee,
  returned: babylonStakeValue - babylonWithdrawFee,
};

export function babylonWithdrawSigningInput(stakerKey: ScriptPathKey) {
  return leafSigningInput(stakerKey, babylonTimelockScript(scriptPathKeyOf(stakerKey).xOnly));
}

export function buildBabylonWithdrawRequest(stakerKey: ScriptPathKey): RealRequest {
  const staker = scriptPathKeyOf(stakerKey).xOnly;
  const withdrawal = stakerKey === 'taproot' ? walletOrdinals : walletPayment;
  const timelockScript = babylonTimelockScript(staker);
  const unbondingScript = concatScripts([
    babylonSingleKeyScript(staker, true),
    babylonCovenantScript(),
  ]);
  const slashingScript = concatScripts([
    babylonSingleKeyScript(staker, true),
    babylonSingleKeyScript(finalityProvider.xOnly, true),
    babylonCovenantScript(),
  ]);
  const staking = bitcoin.payments.p2tr({
    internalPubkey: numsXCoordinate,
    scriptTree: [
      { output: slashingScript },
      [{ output: unbondingScript }, { output: timelockScript }],
    ],
    redeem: { output: timelockScript, redeemVersion: tapscriptLeafVersion },
    network,
  });
  const controlBlock = staking.witness?.at(-1);
  if (!staking.output || !controlBlock) throw new Error('failed to construct the staking output');
  const stakingTransaction = fundingTransaction(0x79, [
    { script: staking.output, value: babylonStakeValue },
  ]);

  const psbt = new bitcoin.Psbt({ network });
  psbt.setVersion(2);
  psbt.addInput({
    hash: stakingTransaction.txid,
    index: 0,
    tapInternalKey: numsXCoordinate,
    witnessUtxo: { script: staking.output, value: babylonStakeValue },
    tapLeafScript: [{ leafVersion: tapscriptLeafVersion, script: timelockScript, controlBlock }],
    sequence: babylonStakingTimeLock,
  });
  psbt.addOutput({ address: withdrawal.address, value: babylonStakeValue - babylonWithdrawFee });
  psbt.setLocktime(0);

  return {
    psbt: psbt.toBuffer(),
    context: { ...walletContext, signAtIndex: [0] },
    previousTransactions: [stakingTransaction.raw],
  };
}

const swapSecretLength = 32;
const swapExpiration = 1_750_000_000;
const swapValue = 200_000n;
const swapRefundFee = 1_200n;

export const htlcRefund = {
  spent: swapValue,
  fee: swapRefundFee,
  returned: swapValue - swapRefundFee,
};

export function buildHtlcRefundRequest(): RealRequest {
  const swapScript = bitcoin.script.compile([
    bitcoin.opcodes.OP_IF,
    bitcoin.opcodes.OP_SIZE,
    bitcoin.script.number.encode(swapSecretLength),
    bitcoin.opcodes.OP_EQUALVERIFY,
    bitcoin.opcodes.OP_SHA256,
    new Uint8Array(swapSecretLength).fill(0x5e),
    bitcoin.opcodes.OP_EQUALVERIFY,
    bitcoin.opcodes.OP_DUP,
    bitcoin.opcodes.OP_HASH160,
    bitcoin.crypto.hash160(swapCounterparty.publicKey),
    bitcoin.opcodes.OP_ELSE,
    bitcoin.script.number.encode(swapExpiration),
    bitcoin.opcodes.OP_CHECKLOCKTIMEVERIFY,
    bitcoin.opcodes.OP_DROP,
    bitcoin.opcodes.OP_DUP,
    bitcoin.opcodes.OP_HASH160,
    bitcoin.crypto.hash160(walletNativeSegwit.publicKey),
    bitcoin.opcodes.OP_ENDIF,
    bitcoin.opcodes.OP_EQUALVERIFY,
    bitcoin.opcodes.OP_CHECKSIG,
  ]);
  const swap = bitcoin.payments.p2wsh({ redeem: { output: swapScript, network }, network });
  if (!swap.output) throw new Error('failed to construct the swap output');
  const initiation = fundingTransaction(0x7a, [{ script: swap.output, value: swapValue }]);

  const psbt = new bitcoin.Psbt({ network });
  psbt.setLocktime(swapExpiration);
  psbt.addInput({
    hash: initiation.txid,
    index: 0,
    sequence: 0,
    witnessUtxo: { script: swap.output, value: swapValue },
    witnessScript: swapScript,
  });
  psbt.addOutput({ address: walletPayment.address, value: swapValue - swapRefundFee });

  return {
    psbt: psbt.toBuffer(),
    context: { ...walletContext, signAtIndex: [0] },
    previousTransactions: [initiation.raw],
  };
}
