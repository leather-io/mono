# Variant f: details with a status banner (the chosen direction)

Axis: **how much weight the status gets.** F is variant d (actions in the footer) with one change: the Status row is replaced by a status banner. It is built from d's layout (`../d/d-layout.tsx`) with `status="banner"`; read `../d/NOTES.md` for everything else. The designer chose F (round 8): it is the area's default and leads the navigator, D stays as its plain-row sibling, and the other variants fold under "Other explorations".

F is also the only variant with a **walkable flow**: a send from Home to Done, for STX and BTC, with no typing. See "Walkable flow" below for the flow map, the entry and back table, what is inert and the shipped facts it was recreated from.

Source: the designer's sketch of 4 Dec 2026, four banners (pending, confirmed, pending and taking long, failed), each a tinted band with a thick strip along its top edge and one line of text whose first word is coloured.

## What the banner replaces

| In d                                                                                     | In f                                                                |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Status row: "Status" label, an indicator and the status word, a second line of meta text | The banner. No "Status" label: the coloured first word is the label |
| "View in explorer" in the Status row's second line                                       | "Explorer" at the right of the banner's first line                  |
| Date row (and "Submitted" on a proposal)                                                 | Dropped: the banner's line states the date                          |
| The sponsored-fee reason as helper text under the row                                    | The banner's second line                                            |
| The status indicator on the hero icon                                                    | Kept (open question: the status is then said twice)                 |

Placement: directly under the hero, where d's Status row is, edge to edge in the frame, as a `Callout` sits edge to edge at the top of its region. Its text is on the page gutter, so it left-aligns with the row labels below. The rows follow as in d.

## States

| State                | Screens                                       | Band   | Strip                          | First line                                           | Second line                                                                                                                                  |
| -------------------- | --------------------------------------------- | ------ | ------------------------------ | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Pending              | `stx`, `sip10`                                | yellow | orange stripes, moving         | **Pending** since Dec 3, 2026, 14:02                 | none                                                                                                                                         |
| Pending, BTC         | `btc`                                         | yellow | orange stripes, moving         | **Pending** since …                                  | Arrives in ~10 – 20min                                                                                                                       |
| Pending, sponsored   | `sbtc-sponsored`                              | yellow | orange stripes, moving         | **Pending** since …                                  | The fee of a sponsored transaction is paid by its sponsor and cannot be increased.                                                           |
| Pending, taking long | `stx-stuck`                                   | yellow | red and orange stripes, moving | **Pending** (in red) since …                         | "Your transaction is taking a while. Increase fee for faster confirmation", with "Increase fee" a link that does what the footer button does |
| Confirmed            | `confirmed`, `swap`                           | green  | solid green                    | **Confirmed** on …                                   | none                                                                                                                                         |
| Failed               | `failed`                                      | red    | solid red                      | **Failed** on …                                      | Abort by response                                                                                                                            |
| Proposal             | `proposal`, `proposal-queued`, `proposal-btc` | yellow | solid orange, still            | **Awaiting co-signers** since … / **Queued** since … | 0 of 2 signed when submitted                                                                                                                 |

- **Proposals get slow stripes and carry their hint.** The strip uses the pending stripes at a third of the speed, so it reads as waiting on others and not as processing. The hand-off sentence ("Co-signers sign in Leather Multisig…", with "Queued behind an active transaction." in front when queued) sits inside the band under the status lines. The extension still cannot read a proposal back, so nothing on the screen updates by itself; the earlier solid, still strip made that point and was dropped on the owner's call (15 Dec).
- **Dates** use the format the screens already use for the Date row ("Dec 3, 2026, 14:02"), not the sketch's sample.
- **"Pending", not "In mempool".** The sketch says "Pending"; the shipped badge says "In mempool" (`apps/extension/src/app/features/tx-status-badge/tx-status-badge.tsx` L24). "Pending since" reads as a sentence; "In mempool since" is the alternative (open question). D keeps "In mempool".

## Round 7

- **The strip is 4px** (`space.01`), down from 8px: it was far too thick. The stripes were re-tuned to read at that height: a 12px period (6px of each colour) in place of 24px, the same 35° skew, travelling one period every 0.8s (15px per second; it was 20).
- **Lines are tight.** The banner's second line and the taking-long paragraph sit directly under the first line, as a row's two lines do (the From row: no gap between the line boxes). Before, the first line was 28px tall with a 4px gap under it.
- The neutral exchange callout on Review, the stacked Transaction ID and the footer by entry are the shared layout's; see `../d/NOTES.md` "Round 7 changes". With `?live=1` the banner shows pending turning into confirmed in place: the stripes stop and the band and strip cross-fade to green.

## Colour

Tokens only, from `@leather.io/tokens`.

| Part                       | Token                                                                                                                                               |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Band                       | `yellow.background-primary`, `green.background-primary`, `red.background-primary`                                                                   |
| Strip, solid               | `green.action-primary-default`, `red.action-primary-default`; proposals `orange.action-primary-default`                                             |
| Strip, stripes             | pending: `orange.action-primary-default` and `orange.background-primary`. Taking long: `red.action-primary-default` and `orange.background-primary` |
| First word                 | see the table below                                                                                                                                 |
| Rest of the line           | `ink.text-primary`                                                                                                                                  |
| Second line, Explorer link | `ink.text-secondary`                                                                                                                                |

**The band is `*.background-primary`, not `*.background-secondary`.** `Callout` uses the secondary step, but in light mode those are mid-tones (`green.background-secondary` is `#5DD9A5`, `red.background-secondary` is `#FF7A70`), nothing like the sketch's pale bands, and no green or red text token short of `text-primary` reaches 4.5:1 on them. The primary step is the pale one (`#FEF9E6`, `#E7F8F1`, `#FFE9E8`). Open question: which a status banner should use.

**The coloured word**, measured on its band from the rendered colours (WCAG contrast ratio; 4.5:1 needed for text this size):

| Word                                          | Light                                                                      | Dark                                                                       |
| --------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Pending, Awaiting co-signers, Queued          | `orange.text-primary` 5.69 (`orange.action-primary-default` would be 2.18) | `orange.action-primary-default` 5.08                                       |
| Confirmed                                     | `green.text-secondary` 5.30 (`green.action-primary-default` would be 2.28) | `green.action-primary-default` 5.22 (`green.text-secondary` would be 2.25) |
| Failed                                        | `red.text-primary` 13.59 (`red.action-primary-default` would be 3.64)      | `red.text-primary` 13.59 (`red.action-primary-default` would be 3.73)      |
| Pending, taking long (red on the yellow band) | `red.text-primary` 14.97 (`red.action-primary-default` would be 4.01)      | `red.text-primary` 10.04                                                   |

Each is the most saturated token of its hue that passes in that theme. Red has no mid-strength text token (green has `green.text-secondary`), so "Failed" falls back to `red.text-primary`, which is a dark maroon in light mode and near white in dark: the strip carries the red, the word barely does. A `red.text-secondary` token would fix it (open question).

## Motion

| What                | Spec                                                                                                                                                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose             | State indication for an ongoing process                                                                                                                                                                                                                             |
| What moves          | The pending strip's stripes only. The band and the text never move. Confirmed, failed and proposal strips are solid and still                                                                                                                                       |
| How                 | One CSS animation with keyframes: an oversized layer of skewed bars inside the `overflow: hidden` strip slides by `transform: translateX(12px)`, exactly one stripe period (6px of each colour), so the loop has no seam. Compositor only; no `background-position` |
| Timing              | `linear`, infinite, one period every 0.8s (15px per second): calm, readable as movement, not busy                                                                                                                                                                   |
| Reduced motion      | `prefers-reduced-motion: reduce`: the stripes are static                                                                                                                                                                                                            |
| Pending → confirmed | The band and strip `background-color` cross-fade over 200ms on the tokens' curve; no layout change                                                                                                                                                                  |
| Review → details    | The banner enters as d's Status row does: the reveal expands it in under the hero over 240ms while the rows are pushed down. The stripes are already travelling when it arrives                                                                                     |

Checked: two screenshots 300ms apart show the stripes displaced (the layer's `translateX` went from 10.3px to 20.7px); with reduced motion emulated the animation name computes to `none` and two screenshots are identical.

The pending → confirmed cross-fade plays in the walkable flow: a sent transaction confirms about 2.4s after the change to details has settled (`?live=0` holds it on pending). On the stills it plays with `?live=1` on a Review's URL.

The keyframes are declared in a `<style>` element beside the banner, because the Panda keyframes live in the tokens package and the web app's config, outside this area. In the product they would be a keyframe in `@leather.io/tokens`.

## Explorer link fit

"Explorer" with the external mark woven in, at the right of the first line, when it fits on that line at 390px. Measured in the popup (342px between the gutters; the link is 68px wide):

| State                                                          | First line width | Space left before the link   | Fits |
| -------------------------------------------------------------- | ---------------- | ---------------------------- | ---- |
| Pending (`stx`, `sip10`, `btc`, `sbtc-sponsored`, `stx-stuck`) | 223px            | 49px                         | yes  |
| Confirmed (`confirmed`)                                        | 220px            | 52px                         | yes  |
| Confirmed (`swap`)                                             | 229px            | 43px                         | yes  |
| Failed (`failed`)                                              | 190px            | 82px                         | yes  |
| Proposal                                                       | 221px to 302px   | no link: nothing is on chain | n/a  |

No state needed the fallback. It would be needed for a longer date string (a locale that spells the month out, as the sketch's "March 22, 2024 at 12:32pm" does): then the link moves to the right of the second line, or under the text.

## Height

Measured in the popup, round 7 (4px strip, tight lines). d's Status row is its two lines; f's banner is the strip, 16px of padding above and below, and its lines.

|                                  | d's Status row                        | f's banner                         |
| -------------------------------- | ------------------------------------- | ---------------------------------- |
| One line of status               | 40px (status, then the explorer line) | 57px                               |
| With a second line (BTC, failed) | 40px                                  | 77px                               |
| Sponsored                        | 40px plus two lines of helper text    | 97px                               |
| Taking long                      | not drawn                             | 97px                               |
| Proposal                         | 40px plus two lines of helper text    | 76px plus two lines of helper text |

## "Taking long" does not exist today

Searched `apps/extension/src/app`, `packages/features/src/activity` and `packages/services/src/activity` for a taking-long, stuck or stale signal on a pending transaction: none. A pending transaction looks the same however long it has been pending; the only time-based behaviour is polling (the status badge refetches every 3s while pending, `tx-status-badge.tsx` L15-18). So `stx-stuck` is a hypothetical state. It needs a definition (time since broadcast, blocks passed, or the fee against the current estimate) before it can ship; open question.

On that screen "Increase fee" is in two places: the banner's link and the footer's button. Open question.

## Needs design

- **A `StatusBanner` component for `@leather.io/ui`.** `Callout` (`packages/ui/src/components/callout/callout.web.tsx`) cannot carry this: it has no strip, its body is a fixed `caption.01` span with a title above it (no line with a coloured first word), and it reserves an icon column. So the banner is composed in `d-layout.tsx` (`StatusBanner`). Proposed as a ui component with these states: `pending` (striped, moving), `stuck` (striped red and orange, moving), `waiting` (pending colours, solid and still), `confirmed`, `failed`; slots for the coloured word, the rest of the line, a second line, a trailing link and free content (the taking-long guidance).
- The stripes keyframe as a token.
- A mid-strength red text token.
- The banner or d's row.

## Walkable flow

### How it is built

The exploration template's transitions are `from`, `to`, `trigger`, `target`: one destination per trigger. "Back" on the details screen has three destinations depending on how the screen was entered, so the template cannot express it. The flow is therefore **one stateful router inside the device frame** (`f-flow.tsx`, `SendFlow`): a history stack of routes, plus the list of what was sent during the walk. Back pops the stack, as the extension's header Back does (`navigate(-1)`, `features/container/headers/page.header.tsx` L34). Walking never reloads the canvas or changes its URL.

- The `flow` screen is the prototype from Home. It is what the **Prototype** view shows; the flow list on the left and the controls over the frame replace the earlier row of start shortcuts (see "Screens and Prototype" below).
- `home`, `transfer`, `choose-asset`, `form-stx`, `form-btc`, `fee-btc`, `activity`, `token-stx` and `token-btc` are the same router opened on one screen. They are the Context stills of the Screens view's Full flow, and each can be walked on from.
- `review`, `stx`, `btc`, `confirmed-after-send`, `btc-confirmed-after-send`, `confirmed`, `btc-confirmed` and the "Other states" are the template-wired stills they were before. On them Back and Done go to the `activity` screen.
- The shipped screens are in `f-shipped-screens.tsx`; they take their navigation as callbacks. Review and details are d's `SendScreen`, which gained four optional props for this: `live`, `onReviewBack`, `onConfirm` and, for the Ledger flows, `onRequestSignature` (pressing Confirm asks for the signature instead of starting the change).

### Flow map

| Screen                        | Action                       | Next                                                                                                                    |
| ----------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Home (Tokens or Activity tab) | Tokens / Activity tab        | Home on that tab (replaces Home, as a tab change does)                                                                  |
| Home, popup                   | Transfer                     | Transfer sheet over Home                                                                                                |
| Home, tab frame               | Send                         | Choose asset (a tab has Send and Receive on Home, no Transfer)                                                          |
| Transfer sheet                | Send                         | Choose asset (the sheet closes: Back from there is Home)                                                                |
| Transfer sheet                | overlay                      | Home                                                                                                                    |
| Choose asset                  | Bitcoin / Stacks             | BTC / STX send form                                                                                                     |
| STX send form                 | Continue                     | Review ("Send STX")                                                                                                     |
| BTC send form                 | Continue                     | BTC fee choice                                                                                                          |
| BTC fee choice                | High                         | Review ("Send BTC"). Shipped signs here; in the Ledger flows nothing is signed until Confirm (see "Ledger in the walk") |
| Review                        | Confirm and send transaction | details, in place: "Sending …", pending banner; back arrow → close X, footer Options + Done                             |
| details, just sent, pending   | (about 2.4s later)           | the same screen confirms in place: "Sent …", green banner, **Done** alone                                               |
| details, just sent            | Done                         | Home · Tokens, as shipped. The new row is on the Activity tab                                                           |
| details, just sent            | the close X                  | Home · Tokens, never Review                                                                                             |
| Home · Activity               | any row                      | details for that transaction, from-Activity form                                                                        |
| Home · Tokens                 | Bitcoin / Stacks row         | token details                                                                                                           |
| Token details                 | Send                         | that token's send form, no asset choice                                                                                 |
| Token details                 | an activity row              | details for that transaction, from-Activity form                                                                        |

### Entry and Back

| Screen         | Entered from                                     | Back goes to                                                                                                        | Footer                                                                                                                  |
| -------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Choose asset   | Transfer sheet → Send (popup), Home → Send (tab) | Home                                                                                                                | none                                                                                                                    |
| Send form      | Choose asset                                     | Choose asset                                                                                                        | Continue, available balance                                                                                             |
| Send form      | Token details → Send                             | Token details                                                                                                       | Continue, available balance                                                                                             |
| BTC fee choice | BTC send form                                    | BTC send form                                                                                                       | available balance                                                                                                       |
| Review         | STX form or BTC fee choice                       | the screen before it                                                                                                | Confirm and send transaction                                                                                            |
| Details        | Review → Confirm (send flow)                     | no Back: the close X → Home · Tokens                                                                                | pending: Options + Done (STX, SIP-10), Increase fee + Done (BTC), Done alone (sponsored); settled: Done → Home · Tokens |
| Details        | Home · Activity row                              | Home · Activity                                                                                                     | pending: Options alone (STX, SIP-10) or Increase fee alone (BTC); settled: none                                         |
| Details        | Token details row                                | Token details                                                                                                       | pending: Options alone (STX, SIP-10) or Increase fee alone (BTC); settled: none                                         |
| Token details  | Home · Tokens row                                | Home · Tokens (shipped Back goes Home, not one step back: `features/token/components/token-details-header.tsx` L26) | none                                                                                                                    |

Activity before the walk holds one pending and one confirmed transaction per chain (`earlierTransactions` in `../../shared/fixtures.ts`), so both footers can be opened on both chains. The token details lists show the two of their chain, plus whatever was sent during the walk.

**Done and the close X after a send land on Home's Tokens tab**, as shipped: the summary's Close goes to Home (`RouteUrls.Home`), which opens on Tokens. The new row is on the Activity tab, so opening the transaction again starts by selecting that tab. The close X on a proposal still lands on the vault's Activity tab, where its row is first.

### Ledger in the walk

Added 17 Dec 2026. Three flows of the Prototype view start with a Ledger wallet (`start: 'ledger'` and `'vault-ledger'` in `f-flow.tsx`, the same mechanism as the queued-proposal start): **Send STX with Ledger**, **Send BTC with Ledger** and **Propose STX with Ledger**. All three sign in the same place, as the last step:

| Screen                  | Action                                             | Next                                                                                                                                                                                  |
| ----------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BTC fee choice (Ledger) | High                                               | Review ("Send BTC"). No sheet: nothing is signed yet                                                                                                                                  |
| Review (Ledger)         | Confirm and send transaction / Propose transaction | the Ledger sheet over Review, "Waiting for your approval". Full height in the popup, a dialog over the page in a tab                                                                  |
| Simulated device        | **Approve** (under the frame, prototype only)      | "Approved" for 1.2s, then the sheet closes and the screen under it is already "Sending STX" / "Sending BTC" / "Proposed … send". A send then confirms by itself as in the other flows |
| Simulated device        | **Reject** (under the frame, prototype only)       | the rejected sheet, "The operation on device was rejected", Close in the footer                                                                                                       |
| Rejected sheet          | Close, or the sheet's X                            | Review, unchanged. Confirm opens the sheet again                                                                                                                                      |
| Ledger sheet, waiting   | the sheet's X                                      | Review, unchanged                                                                                                                                                                     |

- **Choosing the device's answer.** The prototype cannot press the device's buttons, so the Prototype view draws a small simulated Ledger on the canvas under the frame (`LedgerDevice` in `f-ledger.tsx`, through the template's `PrototypeAside`): a screen reading "Approve?" between **Reject** and **Approve**, captioned "Simulated device, not part of the design". It is outside the extension frame on purpose, so the sheet in the frame is the shipped sheet with nothing added. It is there for the whole of a Ledger flow, dimmed with its buttons disabled until the sheet is waiting, so the frame does not move when the sheet opens. The stills in Screens do not have it.
- **Play takes the approve path.** The script presses Confirm, waits 3s on the sheet, presses Approve on the simulated device, then waits for the transaction to confirm and presses Done. Rejecting by hand reads "Off script", as any press outside the script does.
- **BTC signing moves to Confirm. Proposed, not shipped.** Shipped, picking a fee signs the transaction (`form/btc/use-btc-choose-fee.tsx` L109-113), so with a Ledger the sheet opens over the fee choice, the user approves on the device, and Review then asks them to confirm again. Here the fee choice signs nothing and the device is asked on Confirm, as for STX, so that the result screen is what shows when the sheet closes (requested by engineering). **Engineering needs to confirm this is feasible**: the shipped Review receives an already signed transaction and only broadcasts it.
- **What the change to details does under the sheet.** On Approve the Review starts turning into details at once, behind the sheet, so it has finished when the sheet closes 1.2s later. Shipped holds "Approved" for 1.2s before it moves on (`features/ledger/flows/bitcoin-tx-signing/ledger-bitcoin-sign-tx-container.tsx` L83-84). In the tab frame the change is visible behind the dialog.
- **Device details.** STX: the six lines the existing still has. BTC: one line per input and output in sats, as `features/ledger/flows/bitcoin-tx-signing/steps/approve-bitcoin-sign-ledger-tx.tsx` lists them, with made-up values that add up (one 1310000 sats input; outputs 1250000 and 58308 sats; fee 1692 sats). STX proposal: "Sign structured data on your Ledger" with Chain ID, Name, Version and the message hash in two parts, as `features/ledger/flows/stacks-message-signing/steps/sign-stacks-ledger-message.tsx` lists them for a structured message; the hash is made up. **BTC proposal: not verified.** The commitment is a BIP-322 signature made through the Bitcoin transaction signer (`features/multisig/use-sign-proposal-commitment.ts`), so the sheet is drawn as the Bitcoin sheet with one 0 sats input and one 0 sats output. Nobody has checked what a device shows there, or whether a Ledger can sign it for a vault at all.
- **Not in the walk:** a rejected or failed broadcast after approval (the error screens stay stills), and the Ledger steps listed under "Inert, and not drawn".

### Inert, and not drawn

- Home: Buy & Sell, Swap, the Collectibles tab, the account switcher, Settings, the manage-tokens button; the sBTC and USDCx rows (drawn, inert). Trending tokens and the Learn block under the token list are not drawn.
- Transfer sheet: Receive.
- Choose asset: sBTC and USDCx (drawn, inert).
- Send forms: every field is prefilled and read-only. Send max, Select account, the Address / BNS Name dropdown, the fee select and Edit nonce do nothing. Continue never validates.
- BTC fee choice: Standard and Low (drawn, inert: the Review fixture was signed at High's rate), the Custom tab.
- Token details: Receive, Buy, Swap; the Balances and Info tabs. The sBTC and USDCx token details are not drawn.
- Details: Increase fee, Cancel transaction and the Explorer link stay on the page, as before. Copy actions work.
- Balances do not change after a send, and a second send of the same token replaces the first one's row.
- Ledger: the sheet is part of the walk in the three Ledger flows (see "Ledger in the walk" below). Not drawn: the steps before the device is asked (connect, checking the app version, Connected), the outdated-app warning, a locked or disconnected device, and SIP-10 or sBTC device details.

### Shipped facts verified

Read at `edefd20e5`. Paths are relative to `apps/extension/src/app/`.

| Fact                                                                                                                                                                                   | Source                                                                                                                                                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| In the popup, Home's Transfer opens a sheet with Send ("Send tokens to another wallet") and Receive ("Receive tokens or NFTs from others")                                             | `pages/home/components/account-actions-current/transfer-buttons.tsx` L67-84, `transfer-sheet.tsx` L15-29                                                                                                                     |
| From `md` up there is no Transfer: Home has Send and Receive buttons                                                                                                                   | `transfer-buttons.tsx` L46-65                                                                                                                                                                                                |
| Send goes to the choose-asset route (a Ledger wallet in the popup opens it in a new tab)                                                                                               | `transfer-buttons.tsx` L29-38                                                                                                                                                                                                |
| A choose-asset step exists between Send and the form: "choose asset to send" over the interactive, enabled-only token list                                                             | `pages/send/choose-crypto-asset/choose-crypto-asset.tsx` L14-34                                                                                                                                                              |
| Choosing an asset opens its send form                                                                                                                                                  | `choose-crypto-asset.tsx` L30, `common/hooks/use-navigate-to-send-form.ts` L22-28                                                                                                                                            |
| STX form fields, in order: amount with fiat and Send max, selected asset, recipient, memo, fee row, Edit nonce (hidden for a Stacks vault); footer: Continue and the available balance | `pages/send/send-crypto-asset-form/form/stx/stx-send-form.tsx` L28-40, `form/stacks/stacks-common-send-form.tsx` L74-110                                                                                                     |
| The STX form shows no nonce: Edit nonce opens a dialog                                                                                                                                 | `stacks-common-send-form.tsx` L102-110                                                                                                                                                                                       |
| BTC form fields: amount with fiat and Send max, selected asset, recipient (and a testnet callout off mainnet). No memo, fee or nonce; Continue goes to the fee choice                  | `form/btc/btc-send-form.tsx` L55, L68-109                                                                                                                                                                                    |
| Recipient field: "Address" dropdown as its label (Address, BNS Name), "Select account" at the right, placeholder "Recipient"                                                           | `components/recipient-fields/recipient-field.tsx` L45-52, `recipient-fields/hooks/use-recipient-select-fields.tsx` L11, `recipient-accounts-dialog/select-account-button.tsx` L33                                            |
| BTC fee choice: the amount, "Fees are deducted from your balance and will not affect your sending amount", tabs Recommended and Custom, the available balance in the footer            | `form/btc/btc-choose-fee.tsx` L43-68, `features/bitcoin-choose-fee/bitcoin-choose-fee.tsx` L66-103, `components/choose-fee-subtitle.tsx` L4-10, `components/choose-fee-tabs.tsx` L31-39                                      |
| Tiers, in order: High "~10 – 20min", Standard "~30 min", Low "~1 hour+"                                                                                                                | `components/bitcoin-fees-list/use-bitcoin-fees-list.ts` L63-72, `packages/models/src/fees/bitcoin-fees.model.ts` L9-19                                                                                                       |
| Tier copy: label and time, then "{fiat} \| {rate} sats/vB \| {amount}"                                                                                                                 | `components/bitcoin-fees-list/components/fees-list-item.tsx` L36-49                                                                                                                                                          |
| Pressing a tier signs the transaction and opens Review; there is no button                                                                                                             | `components/bitcoin-fees-list/bitcoin-fees-list.tsx` L43-49, `form/btc/use-btc-choose-fee.tsx` L109-121                                                                                                                      |
| A Tokens row opens token details                                                                                                                                                       | `pages/home/components/tokens.tsx` L27-29, L37                                                                                                                                                                               |
| Token details: header with Back and the token name; icon, balance, fiat; pills Receive, Send, Buy (mainnet only), Swap; tabs Activity, Balances, Info, Activity by default             | `features/token/token-details.layout.tsx` L95-136, `components/token-overview.tsx` L18-42, `components/token-details-actions.tsx` L99-129, `components/token-details-tabs.tsx` L20-24, `store/settings/settings.slice.ts` L7 |
| Token details' Send opens that token's send form directly, skipping choose asset (PR #2781)                                                                                            | `features/token/components/token-details-actions.tsx` L104-108, `common/hooks/use-navigate-to-send-form.ts` L27                                                                                                              |
| Token details' Back goes Home                                                                                                                                                          | `features/token/components/token-details-header.tsx` L26                                                                                                                                                                     |
| Today the activity rows on token details are the Home rows, and pressing one opens the block explorer in a new tab. F opens details instead                                            | `features/token/components/token-details-tabs.tsx` L73, `features/activity-list/components/activity-row.tsx` L54-62, L73                                                                                                     |
| Page header Back is `navigate(-1)`                                                                                                                                                     | `features/container/headers/page.header.tsx` L34                                                                                                                                                                             |

## Vault accounts in the walkable flow

Added in round 9. The worktree is 11 commits behind `origin/dev`; the vault account screens were recreated from `origin/dev` at `255b7b324` (PR #3096, "fix(extension): distinguish vault accounts", merged 9 Dec 2026), read with `git show`, and compared with the PR's screenshots. Paths below are relative to `apps/extension/src/app/`.

A vault (policy) account holds **one chain**: the extension lists only that chain's token for it. So the fixture wallet has two vaults that Account 1 signs for, **Treasury** (Stacks, the existing fixture) and **Treasury BTC** (Bitcoin).

### Flow map, vault paths

| Screen                                          | Action                         | Next                                                                                           |
| ----------------------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------- |
| Home (any account)                              | the account name in the header | Select account sheet over Home                                                                 |
| Select account                                  | an account or vault row        | that account's Home, Tokens tab (the history resets, as a switch does)                         |
| Select account                                  | close                          | Home                                                                                           |
| Vault Home                                      | Transfer → Send                | Choose asset, listing the vault's one token                                                    |
| Choose asset (Treasury)                         | Stacks                         | vault STX send form (no Edit nonce)                                                            |
| Vault STX form                                  | Continue                       | `review-vault`: "Propose STX send"                                                             |
| Choose asset (Treasury BTC)                     | Bitcoin                        | BTC send form → Continue → fee choice                                                          |
| Fee choice (Treasury BTC)                       | High                           | `review-vault-btc`: "Propose BTC send" (builds the unsigned PSBT; nothing is signed yet)       |
| Propose Review                                  | Propose transaction            | proposal details in place: "Proposed … send", the still banner, Copy link and View in Multisig |
| Proposal details                                | the close X                    | vault Home · Activity, **the proposal as the first row** (round 9)                             |
| Vault Home · Activity                           | the proposal row               | the same proposal details, opened later: Back in the header, the same two hand-off buttons     |
| Propose Review, second STX proposal in one walk | Propose transaction            | the same, with the **Queued** banner                                                           |

Back targets: Select account closes to Home; the forms, fee choice and Review go one step back. Proposal details has no Back: its close X goes to vault Home (never back to Review). Nothing on a proposal changes while it is open, so there is no live update and no Done.

**The proposal row in Activity (round 9, not shipped).** After proposing, the vault's Activity lists the proposal as its first row: the token as the title, "Proposed" and the day it was submitted as the caption ("Proposed Dec 3", the same for a queued proposal), the amount and its fiat value, drawn as a pending row (subdued title and amount, the pending badge on the token icon). Pressing it opens the proposal details again. It is there to start the conversation with the team, not because the extension can do it today.

- **Today:** the extension is propose-only. It keeps the proposal id, cannot read a proposal back, and shows nothing in Activity until the transaction is broadcast.
- **What the row assumes:** the extension remembers each proposal it made, locally: amount, recipient, time, proposal id, and the status the propose response gave (pending or queued). Nothing else.
- **What it does not have:** live signature status. So the row shows no signature count and never changes on its own; nothing says how it would leave the list once the transaction is broadcast, rejected or replaced. Open question for the build.
- **Copy that changed with it:** the banner's hand-off sentence in F now ends "It stays in Activity until broadcast." (was "It shows in Activity once broadcast."). Variant d keeps the old sentence: it has no walkable flow and no row.

**Queued.** The second STX proposal from Treasury in one walk comes back queued, and the start "Propose STX (queued)" opens the walk as if one were already open. Basis: the web app's copy "Queued behind an active transaction" (`apps/web/app/pages/multisig/tx/components/signer-rollcall.tsx` L105). The coordinator's exact rule was not verified. BTC proposals always come back pending here.

**Hand-off.** In F, Copy link copies the URL and shows it as its tooltip ("Copied!" once pressed); View in Multisig does not leave the Playground and shows "Opens <url>" as its tooltip. The URL is the area's assumed shape, `https://leather.io/multisig?tx=<proposal id>&network=stx:mainnet` (or `btc:mainnet`).

**Starts above the frame:** Restart, Send STX, Send BTC, Propose STX (vault), Propose STX (queued), Propose BTC (vault).

### What #3096 changed, and how it is recreated

| #3096                                                                                                                                                                                | Source at `origin/dev` 255b7b324                                                                                                         | Here                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| A vault icon: the ui `VaultIcon` in a square `Avatar` on `ink.component-background-default`, 48px, or 32px `compact`                                                                 | `components/account/vault-account-avatar.tsx` L9-33                                                                                      | `VaultAccountAvatar` in `../../shared/extension-parts.tsx`, the same component and props      |
| Home header: the compact vault icon in front of the account name                                                                                                                     | `components/layout/headers/header-account-selector.tsx` L26-43                                                                           | `HomeHeader` when the account is a vault                                                      |
| Account switcher: each vault sits under its signer account, indented, joined by an elbow line (and a stem on to the next vault)                                                      | `features/dialogs/switch-account-sheet/switch-account-sheet.tsx` L47-73, L284-299, L322                                                  | `SelectAccountSheet`, same offsets (the line 24px in from the gutter, 12px elbow, 8px radius) |
| Vault row: the vault icon, name with an info icon whose tooltip reads "{signer} is a signer for this vault.", truncated address, balance; the whole indented row is one press target | `features/dialogs/switch-account-sheet/components/policy-list-item.tsx` L52-93, `components/account/account-list-item.layout.tsx` L71-99 | the same row; tooltip "Account 1 is a signer for this vault."                                 |
| Current-account row (connect and approval screens) shows the vault icon                                                                                                              | `features/current-account/current-account-displayer.tsx` L29-48                                                                          | not drawn: outside the in-wallet send                                                         |

No theme is inherited: the icon uses ink tokens, so it follows light and dark by itself.

### Shipped facts verified for vault accounts

| Fact                                                                                                                                                                                              | Source                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| A vault lists only its chain's token: BTC for a Bitcoin vault, STX for a Stacks vault                                                                                                             | `features/asset-list/policy-token-list.tsx` L33-50 (worktree)                                                              |
| Vault Home has no Buy or Sell                                                                                                                                                                     | `pages/home/components/account-actions-current/fund-buttons.tsx` L26-27                                                    |
| Vault Home's Swap is disabled; its tooltip is "Swaps are not available for this account."                                                                                                         | `pages/home/components/account-actions-current/account-actions.tsx` L33-36, L61-79                                         |
| A Bitcoin vault has no Collectibles tab                                                                                                                                                           | `pages/home/home.tsx` L66                                                                                                  |
| Sheet title "Select account" ("Manage wallets" in manage mode); footer Add wallet and Manage                                                                                                      | `switch-account-sheet.tsx` L210, L375-382 at origin/dev                                                                    |
| A vault's STX form has no Edit nonce                                                                                                                                                              | `pages/send/send-crypto-asset-form/form/stacks/stacks-common-send-form.tsx` L56, L102                                      |
| For a Bitcoin vault the fee choice builds an unsigned multisig PSBT and opens the propose Review; it signs nothing                                                                                | `form/btc/use-btc-choose-fee.tsx` L49-82                                                                                   |
| Shipped BTC propose Review: title "Review", the amount, rows To, Total spend, Sending, Fee, Estimated confirmation time, button "Propose transaction"                                             | `form/btc/btc-propose-confirmation.tsx` L70-114                                                                            |
| Proposing signs a commitment to the proposal, not the transaction. A software wallet signs with no visible step (the button is busy while it runs); a Ledger wallet goes through the Ledger sheet | `features/multisig/use-propose-multisig-transaction.ts` L16-23, `features/multisig/use-sign-proposal-commitment.ts` L59-64 |
| After proposing, both chains navigate to the Proposal submitted summary; an error goes to the error page                                                                                          | `form/btc/use-propose-btc-send-transaction.ts` L28-42, `form/stacks/use-propose-stacks-send-transaction.ts` L62-79         |

### #2998 on dev

Checked 10 Dec 2026: nothing has landed. `git log origin/dev -- apps/extension/src/app/pages/send/sent-summary` has no commit for it, the shipped `proposal-sent-summary.tsx` at `origin/dev` has no link, URL or "Multisig" copy, and no origin branch name mentions #2998 (the three that match "proposal" or "vault" are `feat/crypto-proposal-hash-verification`, `feat/multisig-vault-routes` and `proposal/multisig-auth-shape`; their contents were not read). So F's footer, its labels and its URL stay this area's proposal, with nothing shipped to compare against.

### Proposed, shipped, inert, not drawn

- **Shipped, recreated:** Select account, the vault icon, vault Home, the vault forms and fee choice.
- **F's design (not shipped):** the propose Reviews on the details layout with the titles "Propose STX send" and "Propose BTC send", the proposal details with the banner, Copy link and View in Multisig.
- **Inert:** Add account, Add wallet, Manage; Account 2 opens an empty Home; vault token rows and vault Activity rows; Swap (disabled, as shipped).
- **Not drawn:** Manage mode and its action menus, including the "open in Leather Multisig" entry #2998 lists (not on dev); sBTC and SIP-10 from a vault; the vault BTC form and fee choice as stills (they are the standard screens with the vault's balance and a larger fee); a second wallet or a Ledger wallet in the switcher. A Ledger signing a commitment is drawn in the walk for a Stacks vault (`Propose STX with Ledger`); for a Bitcoin vault the sheet is reachable by switching to Treasury BTC inside a Ledger flow, and its device details are a guess (see "Ledger in the walk").

## Address layout options

A comparison, not a decision: should the counterparty's address get the Transaction ID's treatment (label on its own line, the full value under it, left-aligned)? Four screens, `address-layout-a` to `-d`, draw the details screen with `identifiers` set on d's `SendScreen` (default `a`, so no real screen changes). Pick a case with the buttons over the frame or with `?case=stx|btc-taproot|received|contract|review`. The decision is made (the address stays in the two-column row, the ID stays stacked), so the four screens are in neither the Screens grid nor Full flow: each opens by its URL only (`?v=f&screen=address-layout-a` to `-d`), one at a time.

| Option                      | Counterparty address                   | Own account                                                     | Transaction ID                              |
| --------------------------- | -------------------------------------- | --------------------------------------------------------------- | ------------------------------------------- |
| A · Today's F               | two-column row, grouped, right-aligned | name + short address                                            | stacked, full                               |
| B · Counterparty stacked    | stacked, grouped, first row            | name + short address                                            | stacked, full                               |
| C · Parties block           | stacked, grouped                       | stacked: name, then the full address; a hairline under the pair | stacked, full                               |
| D · Everything in the table | as A                                   | as A                                                            | two-column row, middle-truncated, copy icon |

Measured in the popup (390×600, light; dark is the same): height from the banner's bottom edge to the end of the rows (on Review, from the first row), rows fully visible above the footer out of all rows, and lines per address.

| Case                    | A                      | B                  | C                         | D                             |
| ----------------------- | ---------------------- | ------------------ | ------------------------- | ----------------------------- |
| STX send, confirmed     | 368px, 7/8, To 2 lines | 388px, 7/8, To 2   | 449px, 5/8, To 2 + From 2 | 324px, 7/8, To 2              |
| BTC to taproot, pending | 316px, 3/5, To 3       | 336px, 3/5, To 3   | 397px, 1/5, To 3 + From 2 | 272px, 3/5, To 3              |
| Received STX            | 336px, 6/7, From 2     | 356px, 6/7, From 2 | 417px, 5/7, From 2 + To 2 | 292px, 7/7, From 2            |
| SIP-10 to a contract    | 392px, 7/8, To 3       | 412px, 6/8, To 3   | 473px, 4/8, To 3 + From 2 | 348px, 7/8, To 3              |
| STX Review              | 240px, 3/6, To 2       | 260px, 2/6, To 2   | 321px, 1/6, To 2 + From 2 | same as A (no Transaction ID) |

What the numbers say: stacking does not save a line. A grouped address fits seven groups per line in the two-column row and seven at full width, so B is always A plus the label's own line (+20px), and C adds a further 61px for the own account's full address and the hairline. D is 44px shorter than A. Nothing overflows the 390px frame in any option.

The received case adds an optional `sender` to the scenario: the title reads "Received STX", From is the counterparty, To is the own account and there is no Total spend row.

## Navigation

Per screen, against today:

- **Home, Transfer sheet, choose asset, send forms, BTC fee choice, token details**: kept as shipped; every entry point is the shipped one.
- **Review**: entered as today (form → Continue, fee choice → a tier). Redrawn on the details layout (d's change).
- **Details after a send**: replaces the Sent summary. Done and the close X go Home; today's Close goes Home too.
- **Details from Home · Activity**: moved. The row opened the block explorer in a new tab; it opens details, and the banner's Explorer link is the way to the explorer.
- **Details from token details**: moved, the same way. Back returns to token details.
- **Activity row's Options menu** (Increase fee, Cancel transaction): gone from the row, as in d. The same menu opens from the **Options** button in the details footer ("Leaving the screen" below).
- `stx-stuck` and the rest of "Other states" are reached from the navigator only.

## Screens and Prototype

The area opens on two views of this variant, switched at the top of the navigator (`modes` on the variant in `sent-summary.config.ts`; the fields are documented in the playground README, "Sharing an exploration: Screens and Prototype").

### Screens

The bare URL opens a grid of the screens this work changes, one group per screen, the frames being its states. **Key screens (24)**:

| Group                     | Frames                                                                                             |
| ------------------------- | -------------------------------------------------------------------------------------------------- |
| Send STX                  | Review; Sending; Sent, still on the screen; Sent, opened later; Failed; Pending, taking long       |
| Send BTC                  | Review; Sending; Sent, still on the screen; Sent, opened later                                     |
| Other assets and activity | SIP-10 send; sBTC, sponsored fee; Swap                                                             |
| Vault proposal            | Propose STX, Review; Awaiting co-signers; Queued; Propose BTC, Review; BTC proposal; Propose error |
| Ledger                    | Approve on the device; Rejected                                                                    |
| Errors                    | BTC broadcast error; Stacks broadcast error; Status unknown                                        |

**Full flow (36)** (`?show=full`) adds the twelve shipped screens a walk passes through, in flow order and tagged Context: Home, Transfer sheet, Choose asset and the STX send form; the BTC send form and fee choice; Home · Activity and the two token details; Select account, Vault Home and the vault send form. Nothing on a Context screen is a proposal.

A frame is a link to that screen opened large (`?mode=screens&screen=stx`), with Back to all screens and previous / next in the grid's order. The `flow` prototype screen and the four address layout screens are in neither list.

### Prototype

`?mode=prototype&flow=<id>`. The left rail lists the flows; selecting one restarts the router at that flow's start and shows its steps.

| Flow (`id`)                                          | Steps                                                                                                                                                              |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Send STX (`send-stx`)                                | Home → Transfer sheet → Choose asset → Send form → Review → Sending → Sent → Home, Tokens                                                                          |
| Send BTC (`send-btc`)                                | Home → Transfer sheet → Choose asset → Send form → Fee choice → Review → Sending → Sent → Home, Tokens                                                             |
| Propose STX from a vault (`propose-stx`)             | Home → Select account → Vault Home → Transfer sheet → Choose asset → Send form → Review → Proposed → (close X) Vault Home, Activity                                |
| Propose BTC from a vault (`propose-btc`)             | Home → Select account → Vault Home → Transfer sheet → Choose asset → Send form → Fee choice → Review → Proposed → (close X) Vault Home, Activity                   |
| Proposal, queued (`propose-queued`)                  | Vault Home (a proposal already open) → Transfer sheet → Choose asset → Send form → Review → Proposed, queued → (close X) Vault Home, Activity                      |
| Open a transaction from Activity (`from-activity`)   | Home → Home, Activity → Details, pending → Back on Activity → Details, confirmed                                                                                   |
| Open a transaction from token details (`from-token`) | Home → Token details → Details, pending → Back on token details                                                                                                    |
| Send STX with Ledger (`send-stx-ledger`)             | Home → Transfer sheet → Choose asset → Send form → Review → Ledger sheet over Review → Sending → Sent → Home, Tokens                                               |
| Send BTC with Ledger (`send-btc-ledger`)             | Home → Transfer sheet → Choose asset → Send form → Fee choice → Review → Ledger sheet over Review → Sending → Sent → Home, Tokens                                  |
| Propose STX with Ledger (`propose-stx-ledger`)       | Vault Home (Treasury, a Ledger wallet) → Transfer sheet → Choose asset → Send form → Review → Ledger sheet over Review → Proposed → (close X) Vault Home, Activity |
| Explore freely (`free`)                              | Home, no script                                                                                                                                                    |

- **Play** presses one step at a time: it stays 1.6s on a screen (2.2s on Review), rings the element about to be pressed for the last 400ms, then presses it. After Confirm it waits for the transaction to confirm by itself (the existing live behaviour, about 2.4s after the change to details has played) and only then presses Done. It ends on the last step with **Replay**. `?live=0` holds the transaction pending; Play then moves on after 8s.
- **Interrupting**: a press inside the frame, Pause or another flow stops Play at once. A press by hand that is the script's next step moves the step indicator along; any other press reads "Off script", with **Resume from start**.
- **Previous / Next step** and the arrow keys step by hand; Space toggles Play when focus is outside the frame. Previous reopens the router at the earlier step without replaying the animations. Next on Sending skips the wait and shows Sent at once.
- How it is driven: the router's reducer takes one more action, `{ type: 'script', id }`, and every press in the frame goes through the same ids (`open-transfer`, `choose-send`, `choose-stx`, `choose-btc`, `continue`, `choose-fee`, `confirm`, `ledger-approve`, `ledger-reject`, `ledger-close`, `settled`, `done`, `back`, `open-accounts`, `switch:<account>`, `open-tab:<tab>`, `open-token:<asset>`, `open-item:<tx>`). The canvas's runner calls `perform(id)` and never clicks the DOM. A scripted `confirm` raises `confirmRequest` on d's `SendScreen`, which plays the same change a click does.
- Script targets are `data-proto-target` attributes on the pressable elements (`action-transfer`, `transfer-send`, `asset-stx`, `continue`, `fee-tier`, `confirm`, `ledger-approve`, `ledger-reject`, `ledger-close`, `done`, `close`, `back`, `accounts`, `account-<key>`, `tab-<tab>`, `row-<tx>`).

## Leaving the screen (round 9)

Found by the designer: after Confirm, Review turns into details in place, but the header still showed a back arrow. It read as "go back to configuring the send" when the send was already out. Settled:

**The rule.** The footer's solid button is always the next step: **Done** after a send, **View in Multisig** after a proposal. Every other action is an outline button or sits in **Options**. After Confirm or Propose the header exit is a close X; opened from Activity or token details the screen keeps its back arrow, which is a real back there.

### Header

- Shipped: Review has the back arrow on the left and Settings on the right (`PageHeader title="Review"`, `stacks-send-form-confirmation.tsx` L126, `btc-send-form-confirmation.tsx` L152, `btc-propose-confirmation.tsx` L70). The Sent summary passes `isSummaryPage` (`stacks-chain-tx-summary.layout.tsx` L28, `btc-sent-summary.tsx` L67, `proposal-sent-summary.tsx` L55), which removes the back arrow (`features/container/headers/page.header.tsx` L35, L41-47) and replaces Settings on the right with a `CloseIcon` action that navigates to `RouteUrls.Home` (L60-65).
- Drawn: the same end state. On Confirm the back arrow fades out on the left and, on the right, Settings crossfades into the close X: opacity only, 150ms, the span of the title's change (75ms out, 75ms in). Once the arrow has faded it is removed, so the left slot is empty and the title stays centred between two 40px slots, as on the shipped summary.
- The X does what Done does: Home on the Tokens tab (vault Home on its Activity tab for a proposal).

### Footer

| Screen                                       | Footer                                                          |
| -------------------------------------------- | --------------------------------------------------------------- |
| Just sent, pending STX or SIP-10             | **Options** (outline) + **Done** (solid)                        |
| Just sent, pending BTC                       | **Increase fee** (outline) + **Done** (solid)                   |
| Just sent, pending sponsored sBTC            | **Done** alone; the banner keeps the shipped reason             |
| Just sent, confirmed or failed               | **Done** alone                                                  |
| Opened later, pending STX or SIP-10          | **Options** alone                                               |
| Opened later, pending BTC                    | **Increase fee** alone                                          |
| Opened later, sponsored, confirmed or failed | none; Back is the exit                                          |
| Proposal                                     | **Copy link** (outline) + **View in Multisig** (solid); no Done |

- **Options** is the shipped menu of a pending Stacks Activity row: `ActivityRowActions` renders `StacksTransactionActionMenu` for `stacks-manage` (`features/activity-list/components/activity-row-actions.tsx` L31-39, L67), whose trigger reads "Options" with a small chevron (`components/stacks-transaction-item/stacks-transaction-action-menu.tsx` L29-31) and whose two items are "Increase fee" with `ChevronsRightIcon` (L44-55) and "Cancel transaction" with `CloseIcon` (L56-67), in that order, both `label.02`. A pending BTC row has the single `IncreaseFeeButton` (`activity-row-actions.tsx` L52-57), so BTC gets a button and no one-item menu.
- The open menu is drawn inside the frame, because the ui `DropdownMenu` portals out of it: 240px wide (`settingsMenuWidth`), 8px above the button, `sm` radius, `elevationLight`, a `space.02` group and `space.03` around each item (`packages/ui/src/components/dropdown-menu/dropdown-menu.web.tsx` L58-66, L114, L139-141). It opens on press and closes on an outside press, Escape or an item. The items are inert: the fee and cancel sheets are not drawn.
- The "taking long" banner keeps its Increase fee link.
- **Proposal footer, measured at 390px** (340px between the gutters, 16px gap): with the external-link icon on View in Multisig only, Copy link is 96px and View in Multisig 228px, each label on one line with the 16px icon inside the button. With a copy icon on Copy link as well the pair needs 359px (124 + 16 + 220), and the external-link icon is squeezed out of its button. So the icon is on View in Multisig, the button that leaves the extension; Copy link stays a plain outline button. Its "Copied!" tooltip and the "Opens <url>" preview are unchanged.

### In the stills and the prototype

- The stills a Confirm lands on (`stx`, `btc`, `sip10`, `sbtc-sponsored`, the three proposals) are now drawn as just sent: close X, Done. `stx-stuck`, `confirmed`, `failed` and `btc-confirmed` are the opened-later forms, with Back. The Screens grid gained no frames; "Sending, options open" is one press away on the Sending frame.
- The vault flows of the Prototype view end by pressing the close X, which returns to vault Home.
- It is an option on d's `SendScreen` (`exit="close"`). Variants d and e do not pass it and are unchanged: back arrow throughout, Cancel transaction and Increase fee as footer buttons.

### Open for the build

- The extension keeps no local record of a transaction it just sent. After Done the new Activity row can be missing for a few seconds until the API returns it, and details right after Confirm must be drawn from the send flow's own data (#2775 reads "Transaction not found" for up to 45s otherwise: `../c/NOTES.md` "Data right after broadcast", `../d/NOTES.md` L179). The design does not depend on a synthetic pending row, but one would make Done land on a visible row.
- Cancel transaction lives in a menu, one press further than a footer button.
