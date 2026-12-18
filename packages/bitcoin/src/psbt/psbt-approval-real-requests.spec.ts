import { describe, expect, it } from 'vitest';

import { readPsbtForApproval } from './psbt-approval-reading';
import type { PsbtApprovalReading } from './psbt-approval-reading.types';
import {
  type MarketplaceSellerInput,
  type RealRequest,
  type SbtcReclaimLeaf,
  type ScriptPathKey,
  type WalletSendRecipient,
  babylonWithdraw,
  babylonWithdrawSigningInput,
  buildBabylonWithdrawRequest,
  buildDummyCoinSetupRequest,
  buildHtlcRefundRequest,
  buildInscriptionOfferRequest,
  buildMarketplaceBuyRequest,
  buildMarketplaceListingRequest,
  buildMultisigVaultSpendRequest,
  buildOrdinalSendRequest,
  buildSbtcReclaimRequest,
  buildWalletSendRequest,
  dummyCoinSetup,
  htlcRefund,
  inscriptionOffer,
  marketplaceBuy,
  marketplaceListing,
  ordinalSend,
  sbtcReclaim,
  sbtcReclaimSigningInput,
  walletSend,
} from './psbt-approval-real-requests.test-utils';

function read({ psbt, context }: RealRequest) {
  const result = readPsbtForApproval(psbt, context);
  if (!result.ok) throw new Error(`expected a reading, got ${result.reason}`);
  return result.reading;
}

function withPreviousTransactions(request: RealRequest): RealRequest {
  return {
    ...request,
    context: { ...request.context, previousTransactions: request.previousTransactions },
  };
}

function signedIndexes(reading: PsbtApprovalReading) {
  return reading.signable?.inputsToSign.map(input => input.index);
}

function withAndWithoutPreviousTransactions(request: RealRequest) {
  return [request, withPreviousTransactions(request)];
}

interface ExpectedAmounts {
  spent: bigint;
  returned: bigint;
}

function expectAccountFlow({ totals }: PsbtApprovalReading, { spent, returned }: ExpectedAmounts) {
  const net = spent - returned;
  expect(totals.accountSpend).toEqual({ status: 'known', sats: spent });
  expect(totals.accountReturn).toEqual({ status: 'known', sats: returned });
  expect(totals.accountOutflow).toEqual(
    net < 0n
      ? { status: 'known', direction: 'receives', sats: -net }
      : { status: 'known', direction: 'pays', sats: net }
  );
}

function expectFee({ totals }: PsbtApprovalReading, fee: bigint) {
  expect(totals.fee).toEqual({ status: 'known', sats: fee });
}

function expectReady(reading: PsbtApprovalReading, indexes: number[]) {
  expect(reading.refusals).toEqual([]);
  expect(reading.cautions).toEqual([]);
  expect(signedIndexes(reading)).toEqual(indexes);
}

describe('sBTC reclaim built like the sBTC bridge', () => {
  const reclaimLeaves: SbtcReclaimLeaf[] = ['native-segwit', 'taproot', 'asigna-multisig'];

  it.each(reclaimLeaves)(
    'is signable with warnings when the deposit transaction is supplied and the reclaim leaf is %s',
    reclaimLeaf => {
      const reading = read(withPreviousTransactions(buildSbtcReclaimRequest(reclaimLeaf)));
      expect(reading.refusals).toEqual([]);
      expect(reading.cautions).toEqual([
        'unverified-amount',
        'shared-input-signature',
        'taproot-script-path',
      ]);
      expect(reading.signable).toEqual({ inputsToSign: [sbtcReclaimSigningInput(reclaimLeaf)] });
      expect(reading.totals.fee).toEqual({ status: 'known', sats: sbtcReclaim.fee });
      expect(reading.totals.accountReturn).toEqual({ status: 'known', sats: sbtcReclaim.returned });
    }
  );

  it.each(reclaimLeaves)(
    'is refused only as an unproven input without the deposit transaction when the reclaim leaf is %s',
    reclaimLeaf => {
      const reading = read(buildSbtcReclaimRequest(reclaimLeaf));
      expect(reading.refusals).toEqual(['unproven-account-input']);
      expect(reading.signable).toBeNull();
    }
  );

  it.each(reclaimLeaves)('is refused on a Ledger when the reclaim leaf is %s', reclaimLeaf => {
    const request = withPreviousTransactions(buildSbtcReclaimRequest(reclaimLeaf));
    const { signingAccount } = request.context;
    const reading = read({
      ...request,
      context: { ...request.context, signingAccount: { ...signingAccount, signer: 'ledger' } },
    });
    expect(reading.refusals).toEqual(['ledger-unsupported-spend']);
  });

  function readForBroadcast(reclaimLeaf: SbtcReclaimLeaf) {
    const request = withPreviousTransactions(buildSbtcReclaimRequest(reclaimLeaf));
    return read({ ...request, context: { ...request.context, broadcast: true } });
  }

  it.each<SbtcReclaimLeaf>(['native-segwit', 'taproot'])(
    'is allowed for broadcast when the %s reclaim leaf holds only the account key',
    reclaimLeaf => {
      const reading = readForBroadcast(reclaimLeaf);
      expect(reading.refusals).toEqual([]);
      expect(reading.signable).toEqual({ inputsToSign: [sbtcReclaimSigningInput(reclaimLeaf)] });
    }
  );

  it('is refused for broadcast when the reclaim leaf also holds keys of other signers', () => {
    const reading = readForBroadcast('asigna-multisig');
    expect(reading.refusals).toEqual(['broadcast-incomplete']);
    expect(reading.signable).toBeNull();
  });
});

describe('ordinals marketplace buy built like msigner', () => {
  const sellerInputs: MarketplaceSellerInput[] = ['unsigned', 'signed', 'finalized'];

  function expectBuyerSigns(reading: PsbtApprovalReading) {
    expect(reading.refusals).toEqual([]);
    expect(signedIndexes(reading)).toEqual(marketplaceBuy.buyerInputIndexes);
  }

  function expectAccountAmounts({ totals }: PsbtApprovalReading) {
    expect(totals.accountSpend).toEqual({ status: 'known', sats: marketplaceBuy.spent });
    expect(totals.accountReturn).toEqual({ status: 'known', sats: marketplaceBuy.returned });
    expect(totals.accountOutflow).toEqual({
      status: 'known',
      direction: 'pays',
      sats: marketplaceBuy.paid,
    });
  }

  it.each(sellerInputs)(
    'shows every amount when inputs carry previous transactions and the seller input is %s',
    sellerInput => {
      const reading = read(
        buildMarketplaceBuyRequest({ utxoData: 'previous-transaction', sellerInput })
      );
      expectBuyerSigns(reading);
      expectAccountAmounts(reading);
      expect(reading.totals.fee).toEqual({ status: 'known', sats: marketplaceBuy.fee });
      expect(reading.cautions).toEqual([]);
    }
  );

  it.each(sellerInputs)(
    'lets the buyer sign without a fee when inputs carry only witness utxos and the seller input is %s',
    sellerInput => {
      const reading = read(buildMarketplaceBuyRequest({ utxoData: 'witness-utxo', sellerInput }));
      expectBuyerSigns(reading);
      expect(reading.totals.fee).toEqual({ status: 'unknown' });
    }
  );

  it.fails.each(sellerInputs)(
    'shows what the account pays when inputs carry only witness utxos and the seller input is %s',
    sellerInput => {
      const reading = read(buildMarketplaceBuyRequest({ utxoData: 'witness-utxo', sellerInput }));
      expectAccountAmounts(reading);
    }
  );

  it.each(sellerInputs)(
    'shows every amount when the wallet supplies the previous transactions and the seller input is %s',
    sellerInput => {
      const reading = read(
        withPreviousTransactions(
          buildMarketplaceBuyRequest({ utxoData: 'witness-utxo', sellerInput })
        )
      );
      expectBuyerSigns(reading);
      expectAccountAmounts(reading);
      expect(reading.totals.fee).toEqual({ status: 'known', sats: marketplaceBuy.fee });
      expect(reading.cautions).toEqual([]);
    }
  );
});

describe('transactions built by the wallet itself', () => {
  const recipients: WalletSendRecipient[] = ['payment-address', 'sbtc-deposit'];

  it.each(recipients)('shows every amount of a send to a %s', recipient => {
    withAndWithoutPreviousTransactions(buildWalletSendRequest(recipient)).forEach(request => {
      const reading = read(request);
      expectReady(reading, [0]);
      expectAccountFlow(reading, walletSend);
      expectFee(reading, walletSend.fee);
    });
  });

  it('shows every amount of an ordinal send', () => {
    withAndWithoutPreviousTransactions(buildOrdinalSendRequest()).forEach(request => {
      const reading = read(request);
      expectReady(reading, [0, 1]);
      expectAccountFlow(reading, ordinalSend);
      expectFee(reading, ordinalSend.fee);
    });
  });
});

describe('ordinals marketplace listing built like msigner', () => {
  it('is signable with warnings when the app allows the sighash', () => {
    withAndWithoutPreviousTransactions(
      buildMarketplaceListingRequest({ allowsSighash: true })
    ).forEach(request => {
      const reading = read(request);
      expect(reading.refusals).toEqual([]);
      expect(reading.cautions).toEqual(['sighash-single', 'sighash-anyone-can-pay']);
      expect(reading.signable?.inputsToSign).toMatchObject([
        { index: 0, key: 'taproot', sighashType: marketplaceListing.sighashType },
      ]);
    });
  });

  it('shows the coin given and the payout the signature commits to', () => {
    withAndWithoutPreviousTransactions(
      buildMarketplaceListingRequest({ allowsSighash: true })
    ).forEach(request => {
      const { totals } = read(request);
      expect(totals.signedSpend).toEqual({ status: 'known', sats: marketplaceListing.spent });
      expect(totals.guaranteedReturn).toEqual({
        status: 'known',
        sats: marketplaceListing.returned,
      });
      expect(totals.accountSpend).toEqual({ status: 'unknown' });
      expect(totals.accountReturn).toEqual({ status: 'unknown' });
    });
  });

  it('is refused when the app does not allow the sighash', () => {
    withAndWithoutPreviousTransactions(
      buildMarketplaceListingRequest({ allowsSighash: false })
    ).forEach(request => {
      const reading = read(request);
      expect(reading.refusals).toEqual(['disallowed-sighash']);
      expect(reading.signable).toBeNull();
    });
  });
});

describe('dummy coin setup built like msigner', () => {
  it('shows every amount', () => {
    withAndWithoutPreviousTransactions(buildDummyCoinSetupRequest()).forEach(request => {
      const reading = read(request);
      expectReady(reading, [0]);
      expectAccountFlow(reading, dummyCoinSetup);
      expectFee(reading, dummyCoinSetup.fee);
    });
  });
});

describe('inscription offer built like ord', () => {
  it('shows what the seller receives', () => {
    withAndWithoutPreviousTransactions(buildInscriptionOfferRequest()).forEach(request => {
      const reading = read(request);
      expectReady(reading, [0]);
      expectAccountFlow(reading, inscriptionOffer);
      expectFee(reading, inscriptionOffer.fee);
    });
  });
});

describe('multisig vault spend with a descriptor', () => {
  it('is refused on purpose', () => {
    withAndWithoutPreviousTransactions(buildMultisigVaultSpendRequest()).forEach(request => {
      const reading = read(request);
      expect(reading.refusals).toEqual(['descriptor-signing-unsupported', 'nothing-to-sign']);
      expect(reading.signable).toBeNull();
    });
  });
});

describe('staking withdrawal built like the Babylon staking library', () => {
  const stakerKeys: ScriptPathKey[] = ['native-segwit', 'taproot'];

  it.each(stakerKeys)(
    'is signable with warnings when the staking transaction is supplied and the staker key is %s',
    stakerKey => {
      const reading = read(withPreviousTransactions(buildBabylonWithdrawRequest(stakerKey)));
      expect(reading.refusals).toEqual([]);
      expect(reading.cautions).toEqual([
        'unverified-amount',
        'shared-input-signature',
        'taproot-script-path',
      ]);
      expect(reading.signable).toEqual({
        inputsToSign: [babylonWithdrawSigningInput(stakerKey)],
      });
      expectFee(reading, babylonWithdraw.fee);
      expect(reading.totals.accountReturn).toEqual({
        status: 'known',
        sats: babylonWithdraw.returned,
      });
    }
  );

  it.each(stakerKeys)(
    'is refused only as an unproven input without the staking transaction when the staker key is %s',
    stakerKey => {
      const reading = read(buildBabylonWithdrawRequest(stakerKey));
      expect(reading.refusals).toEqual(['unproven-account-input']);
    }
  );

  it.fails.each(stakerKeys)(
    'shows the stake as the account coin when the staker key is %s',
    stakerKey => {
      const reading = read(withPreviousTransactions(buildBabylonWithdrawRequest(stakerKey)));
      expect(reading.totals.accountSpend).toEqual({
        status: 'known',
        sats: babylonWithdraw.spent,
      });
    }
  );
});

describe('swap refund from a P2WSH hash time lock built like chainify', () => {
  const previousTransactionCases = [false, true];

  function readRefund(hasPreviousTransactions: boolean) {
    const request = buildHtlcRefundRequest();
    return read(hasPreviousTransactions ? withPreviousTransactions(request) : request);
  }

  it.each(previousTransactionCases)(
    'is refused as an input of another owner (previous transaction supplied: %s)',
    hasPreviousTransactions => {
      const reading = readRefund(hasPreviousTransactions);
      expect(reading.refusals).toEqual(['sign-index-not-owned', 'nothing-to-sign']);
      expect(reading.signable).toBeNull();
    }
  );

  it.fails.each(previousTransactionCases)(
    'is signable (previous transaction supplied: %s)',
    hasPreviousTransactions => {
      expect(readRefund(hasPreviousTransactions).refusals).toEqual([]);
    }
  );

  it.fails.each(previousTransactionCases)(
    'shows the locked coin as the account coin (previous transaction supplied: %s)',
    hasPreviousTransactions => {
      expect(readRefund(hasPreviousTransactions).totals.accountSpend).toEqual({
        status: 'known',
        sats: htlcRefund.spent,
      });
    }
  );
});
