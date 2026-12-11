# Variant c: land on the activity details screen from PR #2775

Axis: **no dedicated end screen, and no new details screen.** After Confirm the user lands on the activity details screen built in open PR [leather-io/mono #2775](https://github.com/leather-io/mono/pull/2775) ("feat(extension): activity details", branch `feat/activity-list-details-screen`, head `b8a6ad789`, base `dev`, last updated 21 Sep 2026). The screen is drawn as the PR renders it. What this variant adds on top is listed under "Not in the PR".

Read with `git show origin/pr-2775:<path>`. Paths below are relative to `apps/extension/src/app/` unless they start with `packages/`.

## What mirrors what

| Part here (`c-layout.tsx`)            | PR file                                                                                                                      |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `DetailsScreen`                       | `components/details/details-screen.tsx` L14-33                                                                               |
| `DetailsHeader`, title "Transaction"  | `components/details/details-header.tsx` L16-36, `features/activity-details/activity-details-header.tsx` L9-17                |
| `DetailsSection`                      | `components/details/details-section.tsx` L11-26                                                                              |
| `DetailsRow`                          | `components/details/details-row.tsx` L11-30                                                                                  |
| `DetailsCopyValue`                    | `components/details/details-copy-value.tsx` L14-45                                                                           |
| `DetailsLinkValue`                    | `components/details/details-link-value.tsx` L10-29                                                                           |
| `DetailsPillButton`                   | `components/details/details-pill-button.tsx` L10-34                                                                          |
| `Hero`                                | `features/activity-details/activity-details.layout.tsx` L122-170                                                             |
| Hero title and subtitle               | `packages/features/src/activity/blockchain-activity-copy.ts` L161-187 (`Send {asset}`; else the row title over its subtitle) |
| Avatar indicator                      | `packages/features/src/activity/blockchain-activity-view.ts` L344-351                                                        |
| `PendingActions`                      | `features/activity-details/activity-details-actions.tsx` L21-88                                                              |
| Section order, row order, row labels  | `features/activity-details/activity-details.layout.tsx` L195-237                                                             |
| `BalanceChangeRow`                    | `features/activity-details/activity-details.layout.tsx` L72-115                                                              |
| Activity row opens details            | `features/activity-list/components/activity-row.tsx` L57-61, L94                                                             |
| Which facts a pending Stacks item has | `packages/services/src/activity/stacks-activity.utils.ts` L185-243                                                           |
| Which facts a Bitcoin item has        | `packages/services/src/activity/bitcoin-activity.utils.ts` L28-66                                                            |

Copy taken verbatim from the PR: "Transaction", "Send {asset}", "Increase fee", "Cancel", "View in explorer", "Transaction details", "Date", "To", "Contract", "Function", "Fee", "Nonce", "Block", "Transaction ID", "Balance changes", "Sent".

## What the PR renders for each of our screens

The PR's three screenshots show confirmed transactions only (Send STX, Receive BTC, Swap via Bitflow). Every other state below is read from the code.

| Screen          | What the PR shows                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| STX pending     | Pending indicator on the avatar, "SEND STX", pills Increase fee and Cancel, View in explorer. Rows: Date, To, Fee with fiat in brackets, Nonce, Transaction ID. Balance changes: STX, Sent, − 250.00, $187.50. **No Memo row**: the memo "Invoice 2041" is not shown anywhere.                                                                                                                                                                                                         |
| STX confirmed   | Sent indicator, no pills, plus a Block row.                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| STX failed      | Failed indicator (a red cross on the avatar) and nothing else: the title still reads "SEND STX", there is no status word and no reason. No Balance changes section, since a failed transfer moved nothing (`stacks-activity.utils.ts` L353-358). Fee, Nonce and Block stay.                                                                                                                                                                                                            |
| BTC pending     | "SEND BTC", one pill (Increase fee), shown once the esplora pending transaction is found. Rows: Date, To (the largest output that is not ours), Fee, Transaction ID. No Nonce, no Block. Balance changes: BTC, Sent.                                                                                                                                                                                                                                                                   |
| SIP-10 pending  | A pending contract call has no balance changes yet, so it is not reclassified as a send (`stacks-activity.utils.ts` L122-137, L225-238). It renders as an unmapped contract call: note icon, "TRANSFER" over the contract name, rows Date, Contract (link), Function, Fee, Nonce, Transaction ID. **No amount, no recipient, no Balance changes** until it confirms.                                                                                                                   |
| sBTC sponsored  | Same contract-call shape with the function "transfer-many" (`common/transactions/stacks/use-build-sbtc-sponsored-transfer.ts` L70 on dev), so it will not read as a send after confirming either. No Fee row: the sender did not pay it (L190-199). Both pills still show (`activity-details-actions.tsx` L62-67 has no sponsored check); Increase fee then fails with the shipped toast (`features/dialogs/transaction-action-dialog/hooks/use-stacks-transaction-action.ts` L76-80). |
| Home · Activity | Every row opens details (`activity-row.tsx` L57-61, L94). The row action is unchanged (L85-90), so the pending row keeps its Options menu. Unmapped contract call rows gain a second amount or "+N more" under the first (L63-83); not visible on a plain send.                                                                                                                                                                                                                        |

The SIP-10 and sponsored rows are the weakest read here: they depend on what Hiro returns for a mempool transaction's balance changes. Worth one real pending SIP-10 send on the PR branch before anyone relies on these two stills.

## Not in the PR

- **Landing here after Confirm.** Nothing in the PR navigates from the send flow to `/activity/:chain/:txid`. The only callers are the Activity row (`activity-row.tsx` L59) and the BTC fee bump (`features/dialogs/transaction-action-dialog/hooks/use-btc-increase-fee.ts` L139-145). The send still ends on `/sent/btc/:txId` and `/sent/:symbol/:txid`; the PR's diff touches no file under `pages/send`.
- **The "Transaction sent" toast.** Variant b's arrival mark, reused.
- **The three Proposal screens.** `ResolvedActivityDetails` asks `useBlockchainActivityByTxId(account, chain, txid)` (`features/activity-details/activity-details.tsx` L42-55), which reads the cached feed and then `getActivityByTxId` (`query/activity/blockchain-activity.query.ts` L79-101, `packages/services/src/activity/blockchain-activity.service.ts` L155-168). Both are on-chain lookups keyed by txid. A proposal has no txid until co-signers broadcast it and is not in the feed (#3000), so the route cannot show it. Drawn here with the PR's components and the propose response; see DEVIATIONS.md.
- Ledger, broadcast errors, Status unknown and Propose error: untouched by the PR. C draws the shared screens variant b uses.

## Can it be the landing screen? What the PR does today

| Question                               | Answer                                                                                                                                                                                                                                                                                                                                                                   | Source                                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data right after broadcast             | Seeded from the cached Activity feed if the transaction is there; right after a send it is not. Then a by-txid fetch: a spinner while it loads, and if the API returns nothing, "Transaction not found" with a View in explorer pill. It keeps refetching every 15s until four fetches have returned (about 45s), then stops for good. No optimistic data from the send. | `activity-details.tsx` L49-55; `blockchain-activity.query.ts` L32, L93-99; `activity-details-loading.tsx` L14-28; `activity-details-not-found.tsx` L18-43 |
| While pending                          | Refetches every 15s and stops once the item is confirmed or failed, so an open screen updates by itself.                                                                                                                                                                                                                                                                 | `blockchain-activity.query.ts` L95-97                                                                                                                     |
| Reload                                 | Works: chain and txid are in the URL and nothing is read from location state. Today's BTC summary fails on reload.                                                                                                                                                                                                                                                       | `routes/app-routes.tsx` L193-200; `activity-details.tsx` L73-80                                                                                           |
| Back                                   | History back. Only when there is no history (a reload or a direct open) does it go to Activity. After a send, history back is the send flow unless the send navigates with replace.                                                                                                                                                                                      | `activity-details.tsx` L24-34                                                                                                                             |
| Fee and cancel sheets: close or cancel | Open with `replace` and `returnTo` set to the details path, and return there.                                                                                                                                                                                                                                                                                            | `common/hooks/use-stacks-transaction-action-navigate.ts` L23-31; `features/dialogs/transaction-action-dialog/hooks/use-return-to-caller.ts` L8-16         |
| BTC fee increase: success              | Toast "Fee increased successfully", then details for the new txid.                                                                                                                                                                                                                                                                                                       | `use-btc-increase-fee.ts` L137-145                                                                                                                        |
| Stacks fee increase or cancel: success | Still Activity with a toast, not details.                                                                                                                                                                                                                                                                                                                                | `common/transactions/stacks/use-stacks-broadcast-transaction.tsx` L75-79                                                                                  |

## Navigation

| Screen                                         | Entry points                                              | Change from today                                                                                  |
| ---------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| BTC, STX, SIP-10, sBTC sent                    | Review → Confirm (toast, Back); Activity → the row (Back) | Replaces the Sent summary. The `/sent/...` routes are gone or redirect to `/activity/:chain/:txid` |
| Ledger · approve, Ledger · rejected            | as today                                                  | Kept                                                                                               |
| STX confirmed, STX failed                      | Activity → the row; or the details screen left open       | New: reachable again after closing                                                                 |
| Home · Activity                                | Home → Activity tab; Back on details                      | Changed: a row opens details instead of the block explorer. The Options menu stays                 |
| BTC, Stacks and propose errors, Status unknown | as variant a                                              | Variant a's                                                                                        |
| Proposal (pending, queued, BTC)                | Vault account → Review → Propose transaction              | Replaces Proposal submitted. Back returns Home. **Not reachable from Activity**                    |

Paths broken:

- Activity row → block explorer in one click. Now row → details → View in explorer.
- Close and Done on the Sent summary. The PR's screen has Back only, so #3052's "Done returns Home" is not met as built.
- Copy ID in the footer. Now the Transaction ID row's copy value.

Paths added: Activity → details; details → Increase fee, Cancel, View in explorer, copy To, copy Transaction ID.

In the click-through, pressing the pending row on Activity opens `stx` without the toast; opening `stx` any other way shows it as it lands after Confirm.

## Merge state of #2775

Checked read-only with `git merge-base` and `git merge-tree --write-tree edefd20e5 origin/pr-2775`. Merge base `977b83f2c` (21 Sep 2026). The PR is 12 commits ahead and **148 commits behind** `dev` at `edefd20e5`; GitHub reports it as conflicting. 19 files conflict:

- Extension: `common/hooks/use-stacks-explorer-link.ts`, `components/details/details-screen.tsx`, `features/dialogs/transaction-action-dialog/hooks/use-btc-increase-fee.ts`, `increase-btc-fee-dialog.tsx`, `stacks-transaction-action-sheet.tsx`, `features/token/components/token-details-actions.tsx`, `token-details-header.tsx`, `features/token/token-details-loading.tsx`, `token-details.layout.tsx`, `routes/app-routes.tsx`, `shared/route-urls.ts`, `tests/selectors/activity.selectors.ts`
- Web: `pages/multisig/activity/activity-detail.page.tsx`, `pages/multisig/tx/tx.page.tsx`, `queries/activity/blockchain-activity.query.ts`
- Packages: `features/src/activity/blockchain-activity-view.ts`, `queries/src/activity/blockchain-activity.query-config.ts`, `services/src/activity/blockchain-activity.service.ts` and its spec

## Needs design

- **What the send hand-off needs that the PR lacks**: a word that it worked, the amount in the hero, a status word, the memo, a failure reason, and a Done or close.
- Pending SIP-10 and sponsored sBTC reading as contract calls.
- The pills on a sponsored send.
- Loading and "Transaction not found" as the first thing seen after Confirm. Neither is drawn here.
- Whether proposals belong on this screen at all.
- Received transactions and contract calls are in the PR and not drawn here. A confirmed swap is drawn (`swap`, added in round 2), mirrored from the PR's fourth screenshot with fixture values.
- docs.stacks.co was not read for this variant. Nothing here states protocol behaviour beyond what the PR's code does.
