# Variant a: one Sent summary (#3052, #2998)

Axis: **a dedicated end screen stays.** One layout and one row order for `/sent/btc/:txId`, `/sent/:symbol/:txid` and `/sent/proposal`.

## Navigation

| Screen                                    | Entry points                           | Change                                                                                                                              |
| ----------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| BTC, STX, SIP-10, sBTC sent               | Review → Confirm, as today             | Same route, new layout. Done and close return Home. View in explorer opens the block explorer in a new tab, as View details does.   |
| Ledger · approve, Ledger · rejected       | as today                               | Kept                                                                                                                                |
| STX confirmed, STX failed                 | The summary left open                  | Same screen; the Status row updates. Once closed there is no way back to it                                                         |
| BTC, Stacks and propose errors            | as today                               | Changed: a page with a header instead of a headerless page (BTC) or a sheet (Stacks). Back to review and Close replace a lone Close |
| Status unknown                            | as today                               | Changed: a page; View activity instead of Close                                                                                     |
| Proposal submitted (pending, queued, BTC) | Review → Propose transaction, as today | Same route, new layout. Added: View in Leather Multisig (new tab) and Copy link. Done and close return Home                         |
| Home · Activity                           | as today                               | Kept: rows open the block explorer; pending actions stay in the row menu                                                            |

Paths broken: none. Paths moved: Copy ID leaves the footer for the Transaction ID row. On a Stacks error, Close used to land on the send form; it now returns Home and Back to review is the way back into the flow. Paths added: Proposal submitted → Leather Multisig.

## Decisions

- Footer per i-need-to.md "Place the screen's actions": one solid finisher (Done) and one outline secondary. View in explorer and Done do not compete; Copy ID was never a finisher and becomes a row action.
- Link target: the #2999 shape `/multisig?tx=<id>&network=<network>` on `LEATHER_APP_URL` (`https://leather.io`). Until #2999 ships the web app ignores `tx` and lands on `/multisig`.
- Status words: "Awaiting co-signers" kept for `pending` (shipped extension copy), "Queued" from the web app.
- Signature count: `signatures.length` from the propose response over the policy threshold. Shown as 0 of 2; unconfirmed until someone checks a real response.
- Fiat shows wherever a rate exists, so SIP-10 and sponsored sBTC gain a fiat line they do not have today.

## Needs design

- A success mark. The wax seal is gone to get Status above the fold; a smaller mark, or motion on landing, is not drawn.
- The summary while it refetches after a reload (today a spinner card). BTC cannot refetch at all today.
- "Back to review" for BTC: whether the signed transaction is reused or rebuilt decides the copy.
