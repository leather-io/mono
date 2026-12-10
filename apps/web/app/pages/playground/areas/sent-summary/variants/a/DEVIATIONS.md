# Variant a: deviations

Variant a keeps the Ledger step and Activity exactly as today. Shared parts are in `../../shared/DEVIATIONS.md`.

| Deviation                            | Where        | Why                                                                                                                                                                                   |
| ------------------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No wax seal                          | a-layout.tsx | At 600px the seal pushes every fact below "To" under the fold, including Status. The asset's token icon leads the amount instead (i-need-to.md "Show which asset a screen is about"). |
| `AmountDisplay inset="tight"`        | a-layout.tsx | The icon sits directly above the amount; the default inset would separate the icon from the amount it labels.                                                                         |
| Status first, on every asset         | a-layout.tsx | BTC has no Status row today and Stacks shows it after the separator. It is the fact that changes, so it leads.                                                                        |
| "Failed" badge, raw reason below     | a-layout.tsx | Today the badge is the raw API status ("Abort by response"). The label says what happened; the raw status stays as supporting text.                                                   |
| Sending, Fee, Total spend order      | a-layout.tsx | Today is Total spend, Sending, Fee. The parts now come before their sum, and SIP-10 gets the Sending and Total spend rows it lacks.                                                   |
| BTC Fee as an amount, rate below     | a-layout.tsx | Today the row is only the rate ("12 sats/vB"). The fee total leads and the rate is its caption (i-need-to.md "Fees and transaction status").                                          |
| Memo row only when there is a memo   | a-layout.tsx | Today an empty memo reads "—" (send) or "No memo" (proposal). A fact that is absent is left out.                                                                                      |
| Footer: View in explorer, solid Done | a-layout.tsx | Today is two solid buttons, View details and Copy ID. One solid Done returns Home (#3052); the explorer link is outline; copy moves to the Transaction ID row.                        |
| `customFooter` on Proposal submitted | a-layout.tsx | The hand-off row sits above Done so it never scrolls away; `PageActions` holds two actions, and this footer has three.                                                                |
| `HelperText` under Status            | a-layout.tsx | One visible line that signing, cancelling and broadcasting continue in Leather Multisig, next to the status it explains.                                                              |
| Status from the propose response     | a-layout.tsx | Today the row is a fixed "Awaiting co-signers". "Queued" and "Behind an active transaction" are the web app's words.                                                                  |
