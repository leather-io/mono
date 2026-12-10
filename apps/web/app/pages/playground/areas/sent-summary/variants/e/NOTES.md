# Variant e: transaction details, actions under the status

**Not chosen.** In round 5 the designer picked D (actions in the footer). E is kept for comparison and still follows every change to the shared layout.

Axis: **where the pending actions sit.** Everything else is variant d; read `../d/NOTES.md` first.

E puts Increase fee and Cancel transaction as a compact pair directly under the Status row (the first details row), right-aligned on the value side, and the page has no footer. Round 3 moved them there from under the hero, when the status left the hero. As the row's trailing actions they do not fit at 390px: a label, the badge and two buttons need more than the 342px rail.

## What differs from d

| Screen                   | d                                                   | e                                                      |
| ------------------------ | --------------------------------------------------- | ------------------------------------------------------ |
| STX, SIP-10 pending      | Footer: Cancel transaction, Increase fee            | Under the Status row: Cancel transaction, Increase fee |
| BTC pending              | Footer: Increase fee                                | Under the Status row: Increase fee                     |
| sBTC sponsored pending   | No actions; the shipped reason under the Status row | Same                                                   |
| Confirmed, failed, swap  | No footer                                           | Same                                                   |
| Proposal screens         | Footer: Copy link, View in Leather Multisig         | Same (settled)                                         |
| Review (STX, BTC, vault) | Redrawn on the details layout                       | Same                                                   |
| Ledger, errors, Activity | Same                                                | Same                                                   |

## The trade-off

- **Under the Status row (e):** the actions sit next to the state they act on, as MetaMask, Zerion and BlueWallet place Speed up and Cancel, and as #2775's own pills do. Nothing appears or disappears at the bottom of the page when the transaction confirms.
- **Cost:** they push the details down by one row while pending, they scroll away with the Status row, and a small outline button is a smaller target than a footer button. With no footer in any state there is no place for #3052's Done.

## Navigation

Identical to variant d.

Round 7 (shared layout): the neutral exchange callout on Review, tighter second lines, the stacked Transaction ID and the footer by entry apply here too. In e the pending actions stay under the Status row; a transaction that settles while the user is still on the screen after sending gets the Done footer, as in d.
