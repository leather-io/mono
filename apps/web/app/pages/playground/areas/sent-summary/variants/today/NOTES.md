# Current flow (today): notes

Listed in the navigator as **Current flow**. It has the same Screens and Prototype views as variant F. The Prototype walks today's behaviour through F's router (`variants/f/f-flow.tsx`, `baseline: 'today'`): Review and the Sent summary are separate screens, a Ledger BTC send signs in the sheet over the fee choice before Review, a proposal adds no row to Activity, and an Activity row opens a stand-in for the block explorer.

Recreated from the extension source at `edefd20e5`. **No hosted captures exist** for these screens, so every today step reads "Not captured" and `?compare=1` has nothing to compare with. To fix that, capture each step at 390×600 in light and dark, host the images outside the repository (PR attachments work) and add their URLs to `hostedCaptures` in `sent-summary.config.ts`.

## Screens and how you get here

| Screen                      | Entry points                                                                           | Mirrors                                                          |
| --------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| BTC sent                    | Home → Transfer → Send → BTC → form → fee → Review → Confirm and send transaction      | `sent-summary/btc-sent-summary.tsx` L67-92                       |
| STX sent, with memo         | Home → Transfer → Send → STX → form → Review → Confirm and send transaction            | `sent-summary/stacks/stacks-chain-tx-summary.tsx` L36-65         |
| SIP-10 sent                 | Same, with a SIP-10 token                                                              | same file, L111-144                                              |
| sBTC sent, fee in sBTC      | Same, with sBTC and the fee paid in sBTC                                               | same file, L76-103                                               |
| Ledger · approve            | Review → Confirm with a Ledger account. BTC: over the fee choice, before Review        | `ledger/generic-steps/approve-ledger-operation/*`                |
| Ledger · rejected           | Ledger sheet → reject on the device. Close leaves the user where they were             | `ledger/generic-steps/operation-rejected/*`                      |
| STX confirmed, STX failed   | The Sent summary left open; the Status badge polls every 3s while pending              | `features/tx-status-badge/tx-status-badge.tsx`                   |
| BTC broadcast error         | Fee choice or Review → sign or broadcast fails → `/send/btc/error`                     | `pages/send/broadcast-error/*`                                   |
| Stacks broadcast error      | Review → Confirm → the node rejects the broadcast. Close lands on the form, not Review | `components/broadcast-error-dialog/broadcast-error-dialog.tsx`   |
| Status unknown              | Sponsored sBTC submit with an unknown outcome. Close lands on Home                     | same file, L28, L57-61                                           |
| Proposal submitted          | Vault account → Review → Propose transaction. Done and close land on Home              | `sent-summary/proposal-sent-summary.tsx` L55-86                  |
| Proposal submitted · queued | Same; the coordinator returned `queued` but the screen is identical                    | same                                                             |
| BTC proposal submitted      | Bitcoin vault account → Review → Propose transaction                                   | same; state from `btc-propose-confirmation.tsx`                  |
| Propose error               | Stacks vault: the error sheet with "propose" wording. BTC vault: the BTC error page    | `broadcast-error-dialog.tsx` L27, `broadcast-error.tsx` L30-33   |
| Home · Activity             | Home → Activity tab; close on any summary lands on Home                                | `features/activity-list/*`, `stacks-transaction-action-menu.tsx` |

Close, Done and "Home" all navigate to the `activity` screen here, the one Home screen this area draws. Today Home opens on its Tokens tab.

## What the source showed

- The three summaries share the header, the wax seal and the amount, then differ. BTC: To, Total spend, Sending, Fee, Arrives in. STX: Status, Total spend, Sending, Fee, Memo, Nonce. Regular SIP-10: Status, Fee, Memo, Nonce only, and no fiat. Sponsored sBTC: the STX rows with the fee in sBTC, no fiat, no sponsored marker.
- At 600px everything under "To" is below the fold, so the Status badge is not visible until the user scrolls. Confirmed and failed look the same as pending in the contact sheet for that reason.
- The BTC Fee row is the rate (`formFeeRowValue`, "12 sats/vB"), not an amount.
- Sponsored sBTC rows read "SBTC": the summary upper-cases the symbol before it builds the amounts (L82-84). Read from the source, not confirmed in a capture.
- The footer's two buttons are both solid. Neither returns Home.
- Dapp-initiated sends never reach these screens.
