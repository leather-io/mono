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

- **Proposals get a solid, still strip.** Moving stripes say "this is being watched and will change by itself". The extension cannot read a proposal back, so nothing on that screen updates; a strip that moves would promise what the screen cannot do. The hand-off line ("Co-signers sign in Leather Multisig…") stays as helper text under the banner.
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

- The `flow` screen is the prototype from Home. Above the frame the canvas shows **Restart**, **Send STX**, **Send BTC** and the three vault starts (the template's new optional `prototype.starts` on a screen); each remounts the router at that start.
- `home`, `transfer`, `choose-asset`, `form-stx`, `form-btc`, `fee-btc`, `activity`, `token-stx` and `token-btc` are the same router opened on one screen. They are the contact sheet's stills, and each can be walked on from.
- `review`, `stx`, `btc`, `confirmed-after-send`, `btc-confirmed-after-send`, `confirmed`, `btc-confirmed` and the "Other states" are the template-wired stills they were before. On them Back and Done go to the `activity` screen.
- The shipped screens are in `f-shipped-screens.tsx`; they take their navigation as callbacks. Review and details are d's `SendScreen`, which gained three optional props for this: `live`, `onReviewBack`, `onConfirm`.

### Flow map

| Screen                        | Action                       | Next                                                                     |
| ----------------------------- | ---------------------------- | ------------------------------------------------------------------------ |
| Home (Tokens or Activity tab) | Tokens / Activity tab        | Home on that tab (replaces Home, as a tab change does)                   |
| Home, popup                   | Transfer                     | Transfer sheet over Home                                                 |
| Home, tab frame               | Send                         | Choose asset (a tab has Send and Receive on Home, no Transfer)           |
| Transfer sheet                | Send                         | Choose asset (the sheet closes: Back from there is Home)                 |
| Transfer sheet                | overlay                      | Home                                                                     |
| Choose asset                  | Bitcoin / Stacks             | BTC / STX send form                                                      |
| STX send form                 | Continue                     | Review ("Send STX")                                                      |
| BTC send form                 | Continue                     | BTC fee choice                                                           |
| BTC fee choice                | High                         | Review ("Send BTC"); this is where BTC signs                             |
| Review                        | Confirm and send transaction | details, in place: "Sending …", pending banner, pending footer           |
| details, just sent, pending   | (about 2.4s later)           | the same screen confirms in place: "Sent …", green banner, **Done**      |
| details, just sent            | Done                         | Home · Activity, the new row on top                                      |
| details, just sent            | Back                         | Home · Activity, the new row on top (pending or confirmed), never Review |
| Home · Activity               | any row                      | details for that transaction, from-Activity form                         |
| Home · Tokens                 | Bitcoin / Stacks row         | token details                                                            |
| Token details                 | Send                         | that token's send form, no asset choice                                  |
| Token details                 | an activity row              | details for that transaction, from-Activity form                         |

### Entry and Back

| Screen         | Entered from                                     | Back goes to                                                                                                        | Footer                                                                                |
| -------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Choose asset   | Transfer sheet → Send (popup), Home → Send (tab) | Home                                                                                                                | none                                                                                  |
| Send form      | Choose asset                                     | Choose asset                                                                                                        | Continue, available balance                                                           |
| Send form      | Token details → Send                             | Token details                                                                                                       | Continue, available balance                                                           |
| BTC fee choice | BTC send form                                    | BTC send form                                                                                                       | available balance                                                                     |
| Review         | STX form or BTC fee choice                       | the screen before it                                                                                                | Confirm and send transaction                                                          |
| Details        | Review → Confirm (send flow)                     | Home · Activity                                                                                                     | pending: Cancel transaction (STX only), Increase fee; settled: Done → Home · Activity |
| Details        | Home · Activity row                              | Home · Activity                                                                                                     | pending: the same actions; settled: none                                              |
| Details        | Token details row                                | Token details                                                                                                       | pending: the same actions; settled: none                                              |
| Token details  | Home · Tokens row                                | Home · Tokens (shipped Back goes Home, not one step back: `features/token/components/token-details-header.tsx` L26) | none                                                                                  |

Activity before the walk holds one pending and one confirmed transaction per chain (`earlierTransactions` in `../../shared/fixtures.ts`), so both footers can be opened on both chains. The token details lists show the two of their chain, plus whatever was sent during the walk.

**Done and Back after a send land on Home's Activity tab**, not Tokens, so the new row is in view. Shipped, the summary's Close goes to Home (`RouteUrls.Home`), which opens on Tokens. Open question for the build.

### Inert, and not drawn

- Home: Buy & Sell, Swap, the Collectibles tab, the account switcher, Settings, the manage-tokens button; the sBTC and USDCx rows (drawn, inert). Trending tokens and the Learn block under the token list are not drawn.
- Transfer sheet: Receive.
- Choose asset: sBTC and USDCx (drawn, inert).
- Send forms: every field is prefilled and read-only. Send max, Select account, the Address / BNS Name dropdown, the fee select and Edit nonce do nothing. Continue never validates.
- BTC fee choice: Standard and Low (drawn, inert: the Review fixture was signed at High's rate), the Custom tab.
- Token details: Receive, Buy, Swap; the Balances and Info tabs. The sBTC and USDCx token details are not drawn.
- Details: Increase fee, Cancel transaction and the Explorer link stay on the page, as before. Copy actions work.
- Balances do not change after a send, and a second send of the same token replaces the first one's row.
- Ledger: the sheet over Review (STX) or over the fee choice (BTC) is not part of the walk; its two stills are under "Other states".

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

| Screen                                          | Action                         | Next                                                                                                   |
| ----------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Home (any account)                              | the account name in the header | Select account sheet over Home                                                                         |
| Select account                                  | an account or vault row        | that account's Home, Tokens tab (the history resets, as a switch does)                                 |
| Select account                                  | close                          | Home                                                                                                   |
| Vault Home                                      | Transfer → Send                | Choose asset, listing the vault's one token                                                            |
| Choose asset (Treasury)                         | Stacks                         | vault STX send form (no Edit nonce)                                                                    |
| Vault STX form                                  | Continue                       | `review-vault`: "Propose STX send"                                                                     |
| Choose asset (Treasury BTC)                     | Bitcoin                        | BTC send form → Continue → fee choice                                                                  |
| Fee choice (Treasury BTC)                       | High                           | `review-vault-btc`: "Propose BTC send" (builds the unsigned PSBT; nothing is signed yet)               |
| Propose Review                                  | Propose transaction            | proposal details in place: "Proposed … send", the still banner, Copy link and View in Leather Multisig |
| Proposal details                                | Back                           | vault Home · Activity, **with no new row**                                                             |
| Propose Review, second STX proposal in one walk | Propose transaction            | the same, with the **Queued** banner                                                                   |

Back targets: Select account closes to Home; the forms, fee choice and Review go one step back; proposal details goes to vault Home (never back to Review). Nothing on a proposal changes while it is open, so there is no live update and no Done.

**Why Activity gains no row.** The extension is propose-only: it keeps the proposal id, cannot read a proposal back, and shows nothing in Activity until the transaction is broadcast. The canvas says so under the frame, outside the product UI.

**Queued.** The second STX proposal from Treasury in one walk comes back queued, and the start "Propose STX (queued)" opens the walk as if one were already open. Basis: the web app's copy "Queued behind an active transaction" (`apps/web/app/pages/multisig/tx/components/signer-rollcall.tsx` L105). The coordinator's exact rule was not verified. BTC proposals always come back pending here.

**Hand-off.** In F, Copy link copies the URL and shows it as its tooltip ("Copied!" once pressed); View in Leather Multisig does not leave the Playground and shows "Opens <url>" as its tooltip. The URL is the area's assumed shape, `https://leather.io/multisig?tx=<proposal id>&network=stx:mainnet` (or `btc:mainnet`).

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
- **F's design (not shipped):** the propose Reviews on the details layout with the titles "Propose STX send" and "Propose BTC send", the proposal details with the banner, Copy link and View in Leather Multisig.
- **Inert:** Add account, Add wallet, Manage; Account 2 opens an empty Home; vault token rows and vault Activity rows; Swap (disabled, as shipped).
- **Not drawn:** Manage mode and its action menus, including the "open in Leather Multisig" entry #2998 lists (not on dev); a Ledger signing a commitment; sBTC and SIP-10 from a vault; the vault BTC form and fee choice as stills (they are the standard screens with the vault's balance and a larger fee); a second wallet or a Ledger wallet in the switcher.

## Address layout options

A comparison, not a decision: should the counterparty's address get the Transaction ID's treatment (label on its own line, the full value under it, left-aligned)? Four screens, `address-layout-a` to `-d`, draw the details screen with `identifiers` set on d's `SendScreen` (default `a`, so no real screen changes). Pick a case with the buttons over the frame, or open the Sheet view with `?case=stx|btc-taproot|received|contract|review` to see the four side by side.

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
- **Details after a send**: replaces the Sent summary. Done and Back go Home; today's Close goes Home too.
- **Details from Home · Activity**: moved. The row opened the block explorer in a new tab; it opens details, and the banner's Explorer link is the way to the explorer.
- **Details from token details**: moved, the same way. Back returns to token details.
- **Activity row's Options menu** (Increase fee, Cancel transaction): gone from the row, as in d; the actions are on the details screen.
- `stx-stuck` and the rest of "Other states" are reached from the navigator only.
