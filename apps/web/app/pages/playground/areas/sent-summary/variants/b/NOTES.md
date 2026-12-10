# Variant b: land on transaction details

Axis: **no dedicated end screen.** After Confirm the user lands on a transaction details screen, the same one an Activity row opens.

## Navigation

| Screen                                         | Entry points                                                     | Change                                                                                                                                   |
| ---------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| BTC, STX, SIP-10, sBTC sent                    | Review → Confirm (toast, close, Done); Activity → the row (Back) | Replaces the Sent summary. `/sent/btc/:txId` and `/sent/:symbol/:txid` are gone or redirect to the new details route                     |
| Ledger · approve, Ledger · rejected            | as today                                                         | Kept                                                                                                                                     |
| STX confirmed, STX failed                      | Activity → the row; or the details screen left open              | New: reachable again after closing. Same layout, different status                                                                        |
| Home · Activity                                | Home → Activity tab; close or Done on details                    | Changed: a row opens details instead of the block explorer. The Options menu is gone; Increase fee and Cancel transaction are in details |
| BTC, Stacks and propose errors, Status unknown | as variant a                                                     | Variant a's                                                                                                                              |
| Proposal details (pending, queued, BTC)        | Vault account → Review → Propose transaction                     | Replaces Proposal submitted. Close returns Home. **Not reachable from Activity**                                                         |

Paths broken:

- Activity row → block explorer in one click. It is now row → details → View in explorer.
- Activity row → Options → Increase fee or Cancel transaction. Now row → details → the action.
- For a vault account nothing changes on Activity: proposals are not listed (#3000), so Proposal details cannot be opened again once closed. The hand-off link is the only way back to the proposal.

Paths added: Activity → transaction details; details → Increase fee, Cancel transaction, View in explorer.

In the click-through, pressing the pending row on Activity opens `stx` with Back and no toast; opening `stx` any other way shows it as it lands after Confirm.

## Decisions

- One layout for pending, confirmed and failed. Pending actions show only while pending; the sponsored send shows the shipped reason instead of the actions.
- Done stays on the just-confirmed entry so the flow has a clear end; from Activity the screen has Back only. See the open question on #3052's "Done returns Home".
- The toast copy is "Transaction sent". It is the only confirmation that the send worked, since the screen's title no longer says "Sent".
- Vault: the screen is a snapshot of the propose response, labelled "When submitted". The extension cannot read a proposal back, so nothing on it updates.

## Needs design

- **A transaction details pattern for the extension.** No recipe or i-need-to.md row covers a details screen with grouped facts and state-dependent actions. This variant is the proposal; if B wins it becomes a recipe.
- Seeding and persistence. The screen is drawn from the send flow's own data until the feed returns the transaction. BTC keeps that data only in location state today.
- Loading and not-found states when opened from Activity for a transaction the device did not send.
- Received transactions, swaps and contract calls opened from Activity. Only sends are drawn.
- Failed copy. Nothing here says what happened to funds or the fee; that needs a check against the Stacks docs per failure status. docs.stacks.co was not read for this exploration.
- The Increase fee and Cancel sheets ending back on details instead of Activity.
