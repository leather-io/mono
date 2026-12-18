import type { Page } from '@playwright/test';
import { TEST_ACCOUNT_2_STX_ADDRESS } from '@tests/mocks/constants';
import {
  exampleMultisigTransactionId,
  makeMultisigTransaction,
  mockFundedStacksAddress,
  mockProposeMultisigTransaction,
} from '@tests/mocks/mock-multisig';
import {
  exampleStacksMultisigPublicKeys,
  makeStacksPolicy,
  policyStateOverrides,
} from '@tests/mocks/mock-policies';
import { SendCryptoAssetSelectors } from '@tests/selectors/send.selectors';
import { z } from 'zod';

import { deriveStxMultisigAddress } from '@leather.io/stacks';

import { test } from '../../fixtures/fixtures';

const proposeRequestBodySchema = z.record(z.string(), z.unknown());

const leatherMultisigUrl = 'https://leather.io/multisig';
const popupViewport = { width: 390, height: 600 };
const uuidProposalId = '3f2b8c1e-9a47-4d2e-b6f0-1c5e7a9d4b23';
const proposalIdHoverPadding = 4;
const unknownProposalStatus = 'awaiting-quorum';

const mainnetChainId = 1;
// The propose flow re-derives + asserts the multisig sender, so the policy's
// address must be the real derivation of its public keys (not the shared
// fixture's static placeholder address).
const stacksPolicy = makeStacksPolicy({
  address: deriveStxMultisigAddress({
    publicKeys: exampleStacksMultisigPublicKeys,
    threshold: 2,
    chainId: mainnetChainId,
  }),
});

function getHeight(element: Element) {
  return element.getBoundingClientRect().height;
}

function getRect(element: Element) {
  const { top, right, bottom, left } = element.getBoundingClientRect();
  return { top, right, bottom, left };
}

async function expectProposalIdAlignedWithValues(page: Page, statusLabel: string) {
  const statusRect = await page.getByText(statusLabel, { exact: true }).evaluate(getRect);
  const memoRect = await page.getByText('No memo', { exact: true }).evaluate(getRect);
  const proposalIdButton = page.getByRole('button', { name: 'Copy proposal ID' });
  const { buttonRect, padding, iconRight, lineEndRights } = await proposalIdButton.evaluate(
    button => {
      const icon = button.querySelector('svg');
      if (!icon) throw new Error('Copy icon not found');
      const { top, right, bottom, left } = button.getBoundingClientRect();
      const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(button);
      return {
        buttonRect: { top, right, bottom, left },
        padding: [paddingTop, paddingRight, paddingBottom, paddingLeft].map(parseFloat),
        iconRight: icon.getBoundingClientRect().right,
        lineEndRights: Array.from(button.children)
          .map(part => part.getBoundingClientRect())
          .filter((rect, index, rects) => rects[index + 1]?.top !== rect.top)
          .map(rect => rect.right),
      };
    }
  );

  test.expect(padding).toEqual(Array(4).fill(proposalIdHoverPadding));
  test.expect(iconRight).toBeCloseTo(statusRect.right, 0);
  lineEndRights.forEach(lineEndRight => test.expect(lineEndRight).toBeCloseTo(statusRect.right, 0));
  test.expect(buttonRect.right).toBeCloseTo(statusRect.right + proposalIdHoverPadding, 0);
  test.expect(buttonRect.top).toBeGreaterThan(memoRect.bottom);
  test.expect(buttonRect.bottom).toBeLessThan(statusRect.top);
}

test.describe('send stx from a policy (multisig) account', () => {
  test.beforeEach(
    async ({ extensionId, globalPage, homePage, onboardingPage, sendPage, context }) => {
      await globalPage.setupAndUseApiCalls(extensionId);
      await mockProposeMultisigTransaction(context);
      await mockFundedStacksAddress(context, stacksPolicy.address);
      await onboardingPage.signInWithTestAccount(
        extensionId,
        policyStateOverrides({
          policies: [stacksPolicy],
          activePolicyId: stacksPolicy.id,
        })
      );
      await homePage.sendButton.click();
      await sendPage.selectStxAndGoToSendForm();
    }
  );

  test('hides the edit nonce link on the form', async ({ sendPage }) => {
    await test.expect(sendPage.page.getByText('Edit nonce')).toHaveCount(0);
  });

  test('proposes the transfer to the coordinator and shows the proposal summary', async ({
    sendPage,
    page,
    context,
  }) => {
    test.slow();
    await page.setViewportSize(popupViewport);

    await sendPage.amountInput.fill('0.5');
    await sendPage.amountInput.blur();
    await sendPage.recipientInput.fill(TEST_ACCOUNT_2_STX_ADDRESS);
    await sendPage.recipientInput.blur();
    await sendPage.previewSendTxButton.click();

    const confirmButton = page.getByTestId(SendCryptoAssetSelectors.ConfirmSendTxBtn);
    await test.expect(confirmButton).toHaveText('Propose transaction');

    const [proposeRequest] = await Promise.all([
      page.waitForRequest('**/v1/multisig-ext/propose'),
      confirmButton.click(),
    ]);

    const body = proposeRequestBodySchema.parse(proposeRequest.postDataJSON());
    test.expect(body.multisigAddress).toEqual(stacksPolicy.address);
    test.expect(typeof body.rawPayload).toEqual('string');
    test.expect(typeof body.proposalSignature).toEqual('string');
    test.expect(typeof body.proposalTimestamp).toEqual('number');

    await test.expect(page.getByText('Proposed STX send')).toBeVisible({ timeout: 20_000 });
    await test.expect(page.getByText(exampleMultisigTransactionId)).toBeVisible();
    await test.expect(page.getByText('Awaiting co-signers')).toBeVisible();
    await test.expect(page.getByRole('button', { name: 'Done' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Copy proposal ID' }).click();
    await test.expect(page.getByText('ID copied!', { exact: true })).toBeVisible();
    await test.expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toEqual(exampleMultisigTransactionId);
    await expectProposalIdAlignedWithValues(page, 'Awaiting co-signers');

    const viewInMultisigButton = page.getByRole('button', { name: 'View in Multisig' });
    const { buttonRight, footerContentRight } = await viewInMultisigButton.evaluate(button => {
      const footer = button.parentElement?.parentElement;
      if (!footer) throw new Error('Footer not found');
      const footerRect = footer.getBoundingClientRect();
      return {
        buttonRight: button.getBoundingClientRect().right,
        footerContentRight: footerRect.right - parseFloat(getComputedStyle(footer).paddingRight),
      };
    });
    test.expect(buttonRight).toBeLessThanOrEqual(footerContentRight);

    await page.getByRole('button', { name: 'Copy link' }).click();
    await test.expect(page.getByText('Link copied!', { exact: true })).toBeVisible();
    await test.expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toEqual(leatherMultisigUrl);

    await context.route(`${leatherMultisigUrl}**`, route => route.fulfill({ body: '' }));
    const [leatherMultisigPage] = await Promise.all([
      context.waitForEvent('page'),
      viewInMultisigButton.click(),
    ]);
    test.expect(leatherMultisigPage.url()).toEqual(leatherMultisigUrl);
  });

  test('shows a queued proposal as queued', async ({ sendPage, page, context }) => {
    test.slow();
    await page.setViewportSize(popupViewport);

    await mockProposeMultisigTransaction(
      context,
      makeMultisigTransaction({ status: 'queued', id: uuidProposalId })
    );

    await sendPage.amountInput.fill('0.5');
    await sendPage.amountInput.blur();
    await sendPage.recipientInput.fill(TEST_ACCOUNT_2_STX_ADDRESS);
    await sendPage.recipientInput.blur();
    await sendPage.previewSendTxButton.click();
    await page.getByTestId(SendCryptoAssetSelectors.ConfirmSendTxBtn).click();

    await test.expect(page.getByText('Proposed STX send')).toBeVisible({ timeout: 20_000 });
    await test.expect(page.getByText('Queued')).toBeVisible();
    await test.expect(page.getByText('Awaiting co-signers')).toHaveCount(0);

    const statusLabelHeight = await page.getByText('Status', { exact: true }).evaluate(getHeight);
    const proposalIdLabelHeight = await page
      .getByText('Proposal ID', { exact: true })
      .evaluate(getHeight);
    test.expect(proposalIdLabelHeight).toEqual(statusLabelHeight);

    const statusValueHeight = await page.getByText('Queued', { exact: true }).evaluate(getHeight);
    const proposalIdButton = page.getByRole('button', { name: 'Copy proposal ID' });
    const proposalIdHeight = await proposalIdButton.evaluate(getHeight);
    test.expect(proposalIdHeight).toBeGreaterThan(statusValueHeight * 1.5);
    test.expect(proposalIdHeight).toBeLessThan(statusValueHeight * 2.5);
    const proposalIdLines = await proposalIdButton.evaluate(button =>
      Array.from(button.children, line => line.textContent)
    );
    await expectProposalIdAlignedWithValues(page, 'Queued');
    test.expect(proposalIdLines).toEqual(['3f2b8c1e-9a47-4d2e-', 'b6f0-1c5e7a9d4b23']);
  });

  test('shows a proposal with an unknown status as awaiting co-signers', async ({
    sendPage,
    page,
    context,
  }) => {
    test.slow();

    await mockProposeMultisigTransaction(
      context,
      makeMultisigTransaction({ status: unknownProposalStatus })
    );

    await sendPage.amountInput.fill('0.5');
    await sendPage.amountInput.blur();
    await sendPage.recipientInput.fill(TEST_ACCOUNT_2_STX_ADDRESS);
    await sendPage.recipientInput.blur();
    await sendPage.previewSendTxButton.click();
    await page.getByTestId(SendCryptoAssetSelectors.ConfirmSendTxBtn).click();

    await test.expect(page.getByText('Proposed STX send')).toBeVisible({ timeout: 20_000 });
    await test.expect(page.getByText(exampleMultisigTransactionId)).toBeVisible();
    await test.expect(page.getByText('Awaiting co-signers')).toBeVisible();
    await test.expect(page.getByRole('button', { name: 'View in Multisig' })).toBeVisible();
  });
});
