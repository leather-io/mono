# Variant d: transaction details, actions in the footer

Axis: **the transaction details screen wins.** It is the activity details screen from open PR [leather-io/mono #2775](https://github.com/leather-io/mono/pull/2775) (head `b8a6ad789`), "Alex's screen", with the changes from the designer's round 2 review. Variants d and e are one layout (`d-layout.tsx`) and differ in one prop: where Increase fee and Cancel transaction sit while pending. **d: in the footer. e: directly under the hero's status** (`../e/NOTES.md`).

PR paths below are relative to `apps/extension/src/app/` unless they start with `packages/`; read them with `git show origin/pr-2775:<path>`. `dev` paths are at `edefd20e5`.

## Round 7 changes

From the designer's review of f. Points 2 to 5 are in the shared layout, so d, e and f all have them.

### The exchange callout is back, neutral, above the hero

Round 4 moved the shipped "Sending to an exchange?" callout under the Memo row as helper text. That was too easy to miss, so it is a callout again: edge to edge at the top of Review, with the shipped title and body.

- **Variant.** `Callout` in `@leather.io/ui` has five variants: `default`, `error`, `info`, `success`, `warning` (`packages/ui/src/components/callout/callout.web.tsx` L14-35). Shipped uses `info` (blue, `blue.background-secondary`, with an info icon). Here it is `default`: `ink.component-background-default`, no icon. A neutral variant exists, so nothing new is needed.
- **Condition, as shipped.** It shows on every Stacks send to a standard principal (`form/send-form-confirmation.layout.tsx` L49, L77-81), so on practically every STX and SIP-10 Review, and on the vault Review. **Not on BTC:** the BTC Review has no such callout, only the Taproot one (`form/btc/btc-send-form-confirmation.tsx` L171-199). `review-btc` is drawn without it.
- **On Confirm** the callout goes away, as today. It collapses with the same grid-rows reveal and fade the rows use (240ms, the same curve), in step with the Status row or banner arriving.
- **The cost: the hero moves.** The callout is 96px tall with 24px under it, so on the STX and vault Reviews the hero sits 120px lower than on details (icon at y 201, not 81) and rises 120px on Confirm. It translates smoothly as the callout collapses; it does not jump. On `review-btc` the hero does not move (no callout). With reduced motion the height snaps, so the hero jumps; only the opacity animates.
- **The alternative that keeps the hero still:** pin the callout directly above the footer. The hero then lines up with details exactly, as in round 4, but the callout sits at the bottom of the screen, away from where a warning is expected. Open question.

The Review rows in "Review → details" below are therefore 120px lower on the STX and vault Reviews than the tables say (the tables were measured in round 5, before the callout returned); the details side is unchanged.

### Two-line spacing

The reference is the From row: "Account 1" over its address. Measured: the two line boxes touch (0px between them), each 20px tall. Everything with a second line now matches.

| Place                                                                                    | Before                                                          | After                                                                                                                         |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| From row (reference)                                                                     | 0px, lines 20px + 20px                                          | unchanged                                                                                                                     |
| d's Status row, meta line                                                                | 0px, 20px + 20px                                                | unchanged; the explorer link's own top and bottom padding (4px each, from the ui `Link`) is zeroed so it cannot grow the line |
| Fee row, rate caption (BTC)                                                              | 0px, 20px + 20px                                                | unchanged                                                                                                                     |
| f's banner, second line (BTC estimate, failure reason, sponsored reason, proposal count) | 4px gap under a 28px first line: 12px looser than the reference | 0px under a 21px first line                                                                                                   |
| f's banner, taking-long paragraph                                                        | 4px gap plus 8px padding under a 28px first line                | 0px under a 21px first line                                                                                                   |
| Transaction ID and Proposal ID, label to value                                           | n/a (label left, value right)                                   | 0px, label 20px                                                                                                               |

So the looseness was in the banner: its first line was 28px tall because the "Explorer" link carries the ui `Link`'s padding, and the stack added `space.01`. Both are gone (`space.00`). The helper text under d's Status row (the sponsored reason, the proposal hand-off line) keeps its `space.02`: it is a note under the row, not the value's second line.

### Transaction ID on its own lines

"Transaction ID" (and "Proposal ID") is no longer label left, value right. The label has its own line and the full ID sits under it, left-aligned on the gutter, as wide as the page, wrapping in the `address` style, with the copy icon woven in at its end and the whole value pressable. A 66-character Stacks ID takes two lines instead of three. As the last row above the footer it ends flush left with the labels above it, and the footer fade crosses it like any other row.

### Footer by entry

The details footer now depends on how the user got to the screen.

| State                  | Entered from the send flow, still on the screen | Opened later from Activity       |
| ---------------------- | ----------------------------------------------- | -------------------------------- |
| Pending, STX or SIP-10 | Cancel transaction, Increase fee                | the same: the actions are needed |
| Pending, BTC           | Increase fee                                    | the same                         |
| Pending, sponsored     | none                                            | none                             |
| Confirmed or failed    | **Done** (solid), which leaves for Home         | no footer; Back is the way out   |
| Proposal               | Copy link, View in Leather Multisig             | not reachable from Activity      |

- **"Done".** #3052 says "Done returns Home" and the shipped proposal summary's button is "Done" (`pages/send/sent-summary/proposal-sent-summary.tsx`). "Close" is the alternative (open question).
- **When the transaction confirms while the user is there**, the footer's content crossfades from the pending actions to Done (opacity only, the footer keeps its height).
- **Proposals get no Done.** The two hand-off buttons fill the footer and one of them is already the solid; the header's Back is the exit.
- **Screens.** `confirmed` and `failed` are the from-Activity versions (no footer). `confirmed-after-send` is the same transaction with the user still on the screen (Done). Today, a, b and c show a placeholder for it.
- **Live.** Add `?live=1` to a Review's URL in d, e or f, then press Confirm: the screen lands on pending, and after about 2.4 seconds the transaction confirms in place. The title fades from "Sending STX" to "Sent STX", the hero indicator and the status change (in f the stripes stop and the band cross-fades to green), the Block row expands in, and the footer crossfades to Done. The click-through then moves to `confirmed-after-send`. Without the parameter nothing advances by itself, so stills stay stable.
- **How the product would know the entry** (our read): a navigation state flag set by the send flow when it navigates to details, for example `state: { fromSend: true }`. Location state does not survive a reload or a new tab, and it should not: after a reload the screen behaves like the Activity entry, with Back and no Done.

## Round 6

Variant f tries a more emphasised status: this layout with the Status row replaced by a status banner (`../f/NOTES.md`). It is an option on the shared layout (`status: 'row' | 'banner'`); d passes `row` and is unchanged. A new screen, `stx-stuck`, exists for f's "taking long" banner; d and e show a placeholder for it.

## Round 5 changes

From the designer's review of round 4. **D is chosen** (actions in the footer); e stays for comparison and follows every change below, since the layout is shared.

- **Status row without a chip**: the word as plain text with its indicator in front; meta information and the explorer link in a second line (see "Status row").
- **View in explorer** moved into the Status row's second line; the separate row under Transaction ID is gone.
- **Transaction ID and Proposal ID in full**, wrapping, copyable (see "Copy and link icons").
- **Copy and link icons woven into the text** on To, From, Transaction ID, Proposal ID and the explorer link.
- **No hairline** under the hero, on Review or details (see "Section dividers").
- **Confirm plays in place** (see "Review → details transition").
- **Swap hero**: the received token is bigger and in front (see "Swap").

## Review → details transition

Pressing "Confirm and send transaction" (or "Propose transaction") on a Review in d or e plays the change in place and then moves the click-through to the details screen. To watch it again, open the Review again; add `?slow=1` to the URL to play it five times slower. The contact sheet shows end states only.

| What                                                    | Motion                                                                                                                                                           | Timing                                  |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Purpose                                                 | Prevent a jarring change, and show the state changed. Occasional, so standard motion                                                                             |                                         |
| Status row                                              | Expands from zero height (`grid-template-rows: 0fr → 1fr` on a wrapper, inner `min-height: 0; overflow: hidden`) while fading in; the rows below are pushed down | 240ms, `cubic-bezier(0.23, 1, 0.32, 1)` |
| Date, Block, Transaction ID (or Submitted, Proposal ID) | The same reveal                                                                                                                                                  | 240ms, starting 40ms after Status       |
| Exchange callout above the hero; BTC "Arrives in" row   | The same reveal, reversed: collapses and fades out. The hero rises 120px with the callout                                                                        | 240ms                                   |
| Header title                                            | Fades out, the text changes, fades in. The page shell's title is a string, so it is one element, not two stacked                                                 | 75ms each way, `ease`                   |
| Settings button                                         | Fades out (opacity; visibility follows)                                                                                                                          | 150ms, `ease`                           |
| Status indicator on the hero icon                       | Fades in while scaling from 0.9 to 1                                                                                                                             | 240ms, same curve                       |
| Footer                                                  | Review's solid action and the details actions share one grid cell and crossfade; the footer's height does not change                                             | 150ms, `ease`                           |
| Hero icon, amount, fiat                                 | Do not move                                                                                                                                                      |                                         |
| Reduced motion                                          | Same timing, opacity only: the height snaps open and the indicator does not scale                                                                                | `prefers-reduced-motion: reduce`        |

- **How it is built.** CSS transitions with named properties (`grid-template-rows, opacity`; `opacity, transform`; `opacity, visibility`), driven by `data-open` / `data-shown` attributes that one piece of state flips. No keyframes, no `transition: all`. The classes are static Panda `css()` objects in `d-layout.tsx`.
- **Tokens.** `@leather.io/tokens` has no separate easing or duration tokens. Its one motion token is `transition: all 0.2s cubic-bezier(0.23, 1, 0.32, 1)` (`packages/tokens/src/tokens.ts` L68). The curve used here is that token's curve, which is also the one specified; the durations (240ms, 150ms, 75ms, 40ms) are literal values. Proposed: split that token into an easing token and duration tokens.
- **Checked.** Frames captured at five times slower show the hero at the same position in every frame, the rows moving down smoothly and the footer at one height. With reduced motion emulated, the Status wrapper's computed `transition-property` is `opacity` and its row is at full height on the first frame.
- **Engineering consequence (open question).** In the product these are two routes today: the send confirm route, then `/activity/:chain/:txid`. A route change unmounts one screen and mounts the other, so there is nothing to animate between. This needs either both states rendered by one mounted component (as here: `SendScreen` with a `stage`), or the View Transitions API with shared element names on the hero, the rows and the footer. The Playground does the first and then swaps to the details screen once the motion has settled.

## Copy and link icons

The pattern is the multisig web app's `CopyAddress` (`apps/web/app/components/copy-address.tsx` L144-265), used by the vault activity detail for the counterparty and the transaction ID (`apps/web/app/pages/multisig/components/vault-activity-detail.tsx` L195, L214).

- What is mirrored: the value and its copy icon are one press target with one hover (`ink.component-background-hover`, 4px side padding cancelled by a negative margin so the text stays on the rail, L234-260); the icon is the last thing on the last line, kept there by putting the final characters and the icon in one `nowrap` span (the `grouped` variant, L208-226); a full value wraps with `word-break: break-all` (L71-80); the icon is subdued and turns into a green check once copied (L155-174).
- What differs: the glyph goes through the system's `InlineIcon` (16px, on the text line) instead of a hand-sized 12px icon, and the press target is the ui `Pressable`, because the Playground's lint rejects a raw `styled.button`.
- Applied to: **To** (the full address in four-character groups, alternating ink as `AddressDisplayer` draws it), **From** (the account name with its shortened address as a copyable caption), **Transaction ID** and **Proposal ID** (the whole ID in the `address` style, wrapping), and the explorer link's external mark.
- **Full IDs** match open issue #3050 ("Show full transaction ID on multisig tx details"). On dev the web detail still passes no `full` prop (L214), so it shortens the ID; the component already supports `full`.
- **No toast.** `CopyAddress` confirms with the check, not a toast, and the Playground's toast would portal out of the frame. The extension confirms copies with a toast today; whether to keep it alongside the check is an open question.
- **Promotion.** `CopyAddress` lives in the web app (`apps/web/app/components/`), not in `@leather.io/ui` (nothing by that name in `packages/ui/src/exports.web.ts`). The extension would need it promoted to the ui package before it can use this treatment; #2775's own `DetailsCopyValue` is a second, simpler copy of the same idea.

## Round 4 changes

Scope confirmed: the in-wallet send flow. Review and details should lead into each other, so in d and e:

- The STX Review is redrawn on the details layout, and two more Reviews join the area: `review-btc` and `review-vault`. Each sits directly before the screen it leads to.
- The hero amount loses its sign on details so it does not shift on Confirm.
- Memo always shows on Stacks details ("No memo" when empty).
- The proposal screen follows the same Status-first row order; "When submitted" is gone.
- The Ledger sheet is drawn over the redrawn Review.

Everything is in "Review → details".

## Round 3 changes

From the designer's review of round 2. All in the shared layout, so d and e both change.

- **No arrival toast.** "Transaction sent" and "Proposal submitted" are gone: moving from Review to this screen is the confirmation.
- **The stateful title is the header title.** "Sending STX" replaces "Transaction"; "Proposed STX send" replaces "Proposal". The hero no longer repeats it.
- **Hero: icon with indicator, amount, fiat.** The amount to fiat gap is tighter (see "Hero amount").
- **Status is the first details row**, with the shipped badge. The status line under the hero is gone.
- **No "Transaction details" label.** The rows start under the hero's hairline.
- **e's pair sits under the Status row.**
- **Review joins the flow** as the first screen, unchanged (see "Review → details").

## Delta to #2775

**Kept**

- The route `/activity/:chain/:txid`, read by chain and txid, seeded from the cached feed and refetched every 15s while pending (`query/activity/blockchain-activity.query.ts` L79-101).
- Opened from every Activity row (`features/activity-list/components/activity-row.tsx` L57-61, L94).
- The header's back arrow (`components/details/details-header.tsx` L16-36).
- The token avatar with the status indicator at 48px and 16px (`features/activity-details/activity-details.layout.tsx` L34-35), and the ui package's pair avatar for a swap.
- The rows Date, To, Fee, Nonce, Block (once mined) and Transaction ID with copy; for a swap also Contract, Function and Protocol (L195-229).
- "Balance changes" for activity with more than one asset, after the rows as in the PR (L72-115, L232).
- Copy: "Balance changes", "Increase fee", "View in explorer", "Date", "To", "Fee", "Nonce", "Block", "Transaction ID", "Contract", "Function", "Protocol", "Sent", "Received".

**Added**

- The amount in the hero with its fiat value.
- A stateful header title (see "Title wording").
- A Status row as the first details row (see "Status row").
- Rows From, Total spend and Memo (when one was entered); the Fee row on a sponsored send, with the "Sponsored" badge.
- A footer with the pending actions (variant e: a pair under the Status row instead).
- Landing here after Confirm. The PR only opens the screen from Activity.
- The three Proposal screens, which the PR cannot show (no txid).
- The shipped reason a sponsored fee cannot be increased, shown up front under the Status row.

**Moved**

- View in explorer: from an outline button in the hero to a link row under Transaction ID.
- Increase fee and Cancel: from pills in the hero to the footer (d) or a compact pair under the Status row (e).
- The amount: from "Balance changes" at the bottom to the hero.
- The title: from the hero (`heading.03`) to the header (`heading.05`).

**Removed**

- The header title "Transaction" and the section label "Transaction details".
- The grey gap bands between sections (see "Section dividers").
- The `heading.03` uppercase title ("SEND SBTC").
- "Balance changes" on a one-asset send: it would repeat the hero.
- The Options menu on the Activity row, so the actions live in one place.
- The pills on a sponsored send.
- The swap hero's "via Bitflow" subtitle: Protocol is a row.

**The PR needs, for this to work**

- Status-aware title templates in `packages/features/src/activity/blockchain-activity-copy.ts`, and the header taking that title.
- Pending SIP-10 and sponsored sBTC sends classified as sends. Today they render as contract calls with no amount or recipient (`packages/services/src/activity/stacks-activity.utils.ts` L225-238; variant c draws it).
- A Memo on the activity item. The PR's item does not carry one.
- Navigation from the send flow with `replace` (see "Review → details"), and data to seed the screen before the API knows the transaction ("Transaction not found" for up to 45s otherwise).
- An entry flag in that navigation's state, so details can show Done once the transaction settles when the user came from the send flow, and no footer when opened from Activity (see "Footer by entry").

## Title wording

The title is the page header's title, in the page header's own style (`heading.05`, one line, as `PageHeader` sets it).

| State     | Header title        | Status row                                                                |
| --------- | ------------------- | ------------------------------------------------------------------------- |
| Pending   | Sending STX         | In mempool, with the spinner (BTC second line: Arrives in ~10 – 20min)    |
| Confirmed | Sent STX            | Confirmed                                                                 |
| Failed    | Failed to send STX  | Failed, second line "Abort by response"                                   |
| Swap      | Swapped STX to sBTC | Confirmed                                                                 |
| Proposal  | Proposed STX send   | Awaiting co-signers or Queued, second line "0 of 2 signed when submitted" |

Where the copy comes from: the PR's copy module has one hero template for every status, "Send {asset}" (`blockchain-activity-copy.ts` L161-164). Its row subtitles are already status-aware: "Sending" / "Sent" / "Sending failed" (L113-118) and "Swapping via" / "Swapped via" / "Swap failed via {protocol}" (L18-22). "Sending {asset}" and "Sent {asset}" reuse those words. "Failed to send {asset}" is proposed in place of the module's pattern ("Sending {asset} failed"); it is an open question. "Proposed {asset} send" is new; the shipped title is "Proposal submitted".

**Fit at 390px.** The header leaves 260px between the back arrow's slot and the right slot (two 40px slots, 16px insets, 8px gaps). Measured in the popup frame, `heading.05`, one line, no truncation:

| Title                 | Width |
| --------------------- | ----- |
| Failed to send STX    | 175px |
| Failed to send sBTC   | 187px |
| Proposed sBTC send    | 197px |
| Failed to send USDCx  | 205px |
| Swapped STX to sBTC   | 213px |
| Proposed USDCx send   | 215px |
| Swapped USDCx to sBTC | 243px |

All fit. The first to fail would be a swap between two long tickers (about 23 characters and up); for those the fallback is "Swapped {sent}" with both assets in Balance changes, not smaller type.

## Hero amount

Icon with the status indicator, the amount, the fiat value. The amount is composed in `Hero` (`d-layout.tsx`) with the `AmountDisplay` recipe's text styles, `heading.03` over `label.02` subdued, and a tighter gap: the recipe's `amountFiatGap` is `space.02` (8px), here it is `space.00`, so the fiat sits directly under the amount's 35px line box.

**Proposed for the recipe:** lower `amountFiatGap` in `shared/recipes/amount-display.tsx` from `space.02` to `space.00` (or `space.01`) for the `summary` size, so Review, the Sent summaries and this screen tighten together. Not done here: the recipe is shared and Review is drawn with it, unchanged.

**Ticker case: not fixed.** `heading.03` is uppercase, so the amount reads "0.015 SBTC" and "500 USDCX" under header titles that read "Sending sBTC" and "Sending USDCx". The non-uppercase heading styles are `heading.04` (26px Diatype medium), `heading.05` (21px) and `heading.01` (53px, too wide for "0.00001692 BTC" at 390px). `heading.04` would keep the case but changes the look materially: a different typeface, lighter and smaller than the amount on Review (`components/info-card/info-card.tsx` L73-79), which this screen is meant to continue. So the shipped style stays and the open question stands: change the amount style on Review and here together.

## Status row

The first details row: label "Status" on the left; on the right the status word as plain text in the row's value style (`label.02`) with its indicator in front. No chip (round 5).

| State     | Indicator                                             | Word                           | Second line                                                                  |
| --------- | ----------------------------------------------------- | ------------------------------ | ---------------------------------------------------------------------------- |
| Pending   | the ui `Spinner`, 14px, `ink.text-secondary`          | In mempool                     | BTC: "Arrives in ~10 – 20min · View in explorer". Stacks: "View in explorer" |
| Confirmed | `CheckmarkCircleIcon`, `green.action-primary-default` | Confirmed                      | "View in explorer"                                                           |
| Failed    | `ErrorCircleIcon`, `red.action-primary-default`       | Failed                         | "Abort by response · View in explorer"                                       |
| Proposal  | none: nothing here is live                            | Awaiting co-signers, or Queued | "0 of 2 signed when submitted"; no explorer link, nothing is on chain        |

- **Built from** exported `@leather.io/ui` icons through `InlineIcon` (16px, on the text line), and the `Spinner` the shipped badge uses. The words are the shipped ones: `apps/extension/src/app/features/tx-status-badge/tx-status-badge.tsx` L21-36 ("In mempool" with a `Spinner`, L23-30; "Confirmed", L36). Today's Sent summary already pairs the label with that status (`pages/send/sent-summary/stacks/stacks-chain-tx-summary.tsx` L56, L94, L138), as a chip.
- **Colour.** The word stays `ink.text-primary`: it is the row's content, like every other value. Only the indicator takes the status colour (green, red), from the semantic tokens; the pending spinner is `ink.text-secondary`, lighter than the word, as the ink ladder asks of an icon beside text. A coloured word would make this the one value on the screen in a different ink.
- **Second line** is meta information in `caption.01`, `ink.text-secondary`: the BTC arrival estimate, the failure's raw reason, a proposal's signature count. The explorer link follows it after a middle dot, or stands alone when there is no meta text. Longer text does not go there: the sponsored-fee reason and the proposal's hand-off line are full-width `HelperText` under the row, with the explorer link staying on the row's own second line.
- **Fit at 390px.** Every state's second line is one line: "Arrives in ~10 – 20min · View in explorer" (the longest) and "Abort by response · View in explorer" both fit beside the "Status" label.
- **One change of wording from shipped:** the failure says "Failed" and the raw status (which shipped puts in the chip) is the second line.
- The hero avatar keeps the Activity row's indicator (`BlockchainActivityIndicatorIcon`), so the row and the screen it opens share one mark; the Status row says it in words.

**Section labels.** "Transaction details" and "Proposal details" went in round 3. "Balance changes" (swap) stays: it names a different kind of content. "When submitted" (proposals) went in round 4: its job, saying the status is a snapshot, moved into the Status caption ("0 of 2 signed when submitted") and the "Submitted" date row, so the proposal can follow its Review row for row. The hairline between the hero and the rows stays and reads well without a label; it is the only thing separating the centred hero from the left and right rows.

## Review → details

Round 4. Scope is the in-wallet send flow; the dapp approval window stays with #2741. In d and e, Review is redrawn on the details layout so that pressing Confirm reads as one screen changing state. Details is the settled side; Review was brought to it. Today, a, b and c keep the shipped Reviews.

### What ships today (verified on dev)

Paths under `apps/extension/src/app/pages/send/send-crypto-asset-form/`.

**STX and SIP-10 Review**

- Title "Review" (`form/stacks/stacks-send-form-confirmation.tsx` L126). Header: back arrow on the left, Settings on the right (`features/container/headers/page.header.tsx` L41-47, L66-69).
- Button "Confirm and send transaction" (`form/send-form-confirmation.layout.tsx` L62).
- Amount: `InfoCardAssetValue`, `heading.03` over "~ $187.50 USD", no token icon (layout L66-75; `components/info-card/info-card.tsx` L62-80).
- Callout: info, "Sending to an exchange?" / "Make sure you include the memo so the exchange can credit the STX to your account", whenever the recipient is a standard principal, so on every send to an ordinary address (layout L49, L77-81). A contract recipient gets a warning instead, "Sending to a smart contract" (L82-86).
- Rows: To, a dashed separator, Total spend, Sending, Fee, Memo, Nonce (layout L88-113). Memo always shows, "No memo" when empty (`stacks-send-form-confirmation.tsx` L150). Total spend is amount plus fee for STX (L146-148) and "amount + fee" for SIP-10 (L157-160).
- **Nothing is editable on Review.** The rows are plain `InfoCardRow`s with no action (layout L89-112); the only interactive bit is the fee-change tooltip (`stacks-send-form-confirmation.tsx` L62-73). Fee and nonce are set one step earlier, on the form: the `FeesRow` (`form/stacks/stacks-common-send-form.tsx` L100) and the "Edit nonce" link that opens the nonce sheet (L103-110; route `RouteUrls.EditNonce`, `send-crypto-asset-form.routes.tsx` L34). A vault account gets no "Edit nonce" link (L103). To change either, the user goes Back. So the redrawn Review has no edit affordance to keep.

**BTC Review**

- Title "Review", button "Confirm and send transaction" (`form/btc/btc-send-form-confirmation.tsx` L152, L167).
- The fee is chosen on the screen before it (title "Send", `form/btc/btc-choose-fee.tsx` L43). Picking a fee **signs** the transaction (`form/btc/use-btc-choose-fee.tsx` L109-113: `signTx`, `finalize`) and navigates to Review with the signed hex (L115-119). Review only broadcasts it (`btc-send-form-confirmation.tsx` L70-72, L105-108). With a Ledger account the Ledger sheet therefore opens over the fee choice, not over Review. The fee choice is not drawn in this area.
- Rows: To, a dashed separator, Total spend, Sending, Fee, "Estimated confirmation time" (L185-199). The Fee row is the **rate**, "12 sats/vB" (`feeRowValue`, `use-btc-choose-fee.tsx` L44), not an amount. No Memo, no Nonce, no exchange callout. When Taproot inputs are spent, a callout and spend-source rows appear (L171, L192); not drawn.

**Vault (policy) account, STX**

- The same component and layout as the STX Review, with the button "Propose transaction" (`stacks-send-form-confirmation.tsx` L121) and no Nonce row (L118). The exchange callout shows as on any send. Propose calls the coordinator and lands on Proposal submitted (L104-109).
- A BTC vault has its own Review (`form/btc/btc-propose-confirmation.tsx` L70, L85): same rows as the BTC Review, "Propose transaction". Not drawn.

### What changes on Confirm, pair by pair

Measured in the popup frame (y from the frame's top edge, px), round 5 layout, variant d. The hero is identical in every pair: icon at 81, amount at 141 (same x), fiat at 176. The first row starts at 223; there is no hairline.

**`review` → `stx`**

| Part                                   | Review ("Send STX")                                 | Details ("Sending STX")                      | On Confirm                                           |
| -------------------------------------- | --------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------- |
| Header title                           | Send STX                                            | Sending STX                                  | Renamed: fades out and back in, 75ms each way        |
| Header right                           | Settings                                            | none                                         | Fades out (#2775's header has back only)             |
| Token icon                             | y 81, no indicator                                  | y 81, pending indicator                      | Kept in place; the indicator fades in from scale 0.9 |
| Amount, fiat                           | 250 STX at y 141, fiat y 176                        | the same                                     | Kept in place, same style, no sign on either         |
| Status                                 | none                                                | y 223, "In mempool", then "View in explorer" | **Appears** as the first row: expands in over 240ms  |
| To                                     | y 223                                               | y 275                                        | Kept; pushed down 52px, the height of the Status row |
| From                                   | y 283                                               | y 335                                        | Kept, +52                                            |
| Total spend                            | y 332                                               | y 384                                        | Kept, +52                                            |
| Fee                                    | y 364                                               | y 416                                        | Kept, +52                                            |
| Memo                                   | y 396, under the callout, 120px lower since round 7 | y 448, no note                               | Kept, +52; the note collapses out                    |
| Nonce                                  | y 476                                               | y 480                                        | Kept, +4: the note above it left as Status arrived   |
| Date, Transaction ID; Block once mined | none                                                | after Nonce                                  | Appear, 40ms after Status                            |
| Footer                                 | Confirm and send transaction (solid)                | Cancel transaction, Increase fee (outline)   | Crossfades in place; the footer keeps its height     |

**`review-btc` → `btc`**

| Part                 | Review ("Send BTC")                  | Details ("Sending BTC")                                               | On Confirm                               |
| -------------------- | ------------------------------------ | --------------------------------------------------------------------- | ---------------------------------------- |
| Header title         | Send BTC                             | Sending BTC                                                           | Renamed                                  |
| Hero                 | icon 81, amount 141, fiat 176        | the same, with the pending indicator                                  | Kept in place                            |
| Status               | none                                 | y 223, "In mempool", then "Arrives in ~10 – 20min · View in explorer" | Appears                                  |
| To                   | y 223                                | y 275                                                                 | Kept, +52                                |
| From                 | y 283                                | y 335                                                                 | Kept, +52                                |
| Total spend          | y 332                                | y 384                                                                 | Kept, +52                                |
| Fee                  | y 364, amount with the rate under it | y 416, the same                                                       | Kept, +52                                |
| Arrives in           | a row, "~10 – 20min"                 | the Status row's second line                                          | Collapses out; the estimate is in Status |
| Date, Transaction ID | none                                 | after Fee                                                             | Appear                                   |
| Footer               | Confirm and send transaction         | Increase fee                                                          | Crossfades                               |

**`review-vault` → `proposal`**

| Part                   | Review ("Propose STX send")                         | Details ("Proposed STX send")                                                        | On Propose                                                |
| ---------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| Header title           | Propose STX send                                    | Proposed STX send                                                                    | Renamed                                                   |
| Hero                   | icon 81, amount 141, fiat 176                       | the same, with the pending indicator                                                 | Kept in place                                             |
| Status                 | none                                                | y 223, "Awaiting co-signers", "0 of 2 signed when submitted", then the hand-off line | Appears                                                   |
| To                     | y 223                                               | y 323                                                                                | Kept, +100: Status, its second line and the hand-off line |
| From (Treasury)        | y 283                                               | y 383                                                                                | Kept, +100                                                |
| Total spend            | y 332                                               | y 432                                                                                | Kept, +100                                                |
| Fee                    | y 364                                               | y 464                                                                                | Kept, +100                                                |
| Memo                   | y 396, under the callout, 120px lower since round 7 | y 496, no note                                                                       | Kept, +100                                                |
| Nonce                  | none (hidden for a vault, as shipped)               | none                                                                                 | n/a                                                       |
| Submitted, Proposal ID | none                                                | after Memo                                                                           | Appear                                                    |
| Footer                 | Propose transaction (solid)                         | Copy link (outline), View in Leather Multisig (solid)                                | Crossfades                                                |

**Where the two cannot match.** The hero matches to the pixel in all three pairs. The shared rows keep their order and spacing but end lower on details, because Status is inserted above "To": 52px for STX and BTC, 100px for a proposal. That is the accepted cost of "Status appears as the first row", and since round 5 it is animated: the rows are pushed down, they do not jump. In variant e the pending pair under the Status row adds 40px: "To" ends at y 315 for STX and BTC (+92).

### Decisions

- **Title.** "Send STX", not the shipped "Review". The form before it is titled "Send" (`form/stx/stx-send-form.tsx` L44), so the header reads Send → Send STX → Sending STX → Sent STX. "Review" is the open-question alternative. For a vault: "Propose STX send" → "Proposed STX send".
- **Sign.** No sign on the hero amount, on Review or on details. The shipped Review is unsigned; rounds 2 and 3 drew "− 250 STX" on details. A sign appearing on Confirm would widen the centred amount and shift it sideways (the amount's x is 130.2 on both screens now), and a minus on Review, before anything left, would be wrong. The header title carries the direction. A swap keeps its "+": it is what was received, and it has no Review in this flow.
- **Sending row.** Dropped on Review, as on details: the hero says it.
- **Rows.** To, From, Total spend, Fee, Memo, Nonce, the details order. "From" is new on Review: on details it answers "which account", and that question matters more before sending.
- **Divider.** None. The shipped dashed separator after "To" is gone, and since round 5 so is the hairline under the hero, on Review as on details.
- **Memo.** Always shown on Stacks, "No memo" when empty, on Review (shipped) and now on details too, so the row keeps its place.
- **Exchange note.** Round 4 put it under the Memo row as helper text; round 7 made it a neutral callout above the hero again (see "Round 7 changes"). The contract-recipient warning stays a top callout: it is a risk, not background. Not drawn.
- **BTC Fee row.** The fee amount with the rate as its caption, on Review and details. Shipped Review shows only the rate; "Fees and transaction status" in i-need-to.md says a rate does not replace the fee total.
- **"Arrives in".** One label. Shipped Review says "Estimated confirmation time"; the shipped Sent summary says "Arrives in" (`pages/send/sent-summary/btc-sent-summary.tsx` L92), and details uses that as the Status caption. Review's row is renamed "Arrives in".
- **Footer.** Review keeps the one solid, with the shipped label. A shorter label ("Send", "Confirm and send") is an open question: the shipped one is four words against a budget of one to three.
- **No edit affordances.** Nothing on the shipped Review is editable (see above), so none is drawn.

### Consequences for #2775

- **Navigate with replace.** Today Confirm pushes the Sent summary onto history (`common/transactions/stacks/use-stacks-broadcast-transaction.tsx` L52-59; BTC `btc-send-form-confirmation.tsx` L118-120), and the summary has a close, not a back. The details screen's Back is history back (PR `features/activity-details/activity-details.tsx` L24-34), which after Confirm would return to Review, with a transaction that is already sent. The send has to navigate to details with `replace` so Back lands on Home · Activity.
- **The Ledger sheet opens over this Review** (STX and SIP-10; for BTC over the fee choice). Only after "Approved" does the flow go on to details. Rejecting leaves the user on Review. In d and e the Ledger screens draw the sheet over the redrawn Review.
- **One layout for both.** If Review and details are to stay aligned, they should share the hero and the row components (the PR's `components/details/*`), not be two compositions that happen to match.

In the click-through: `review` → `stx`, `review-btc` → `btc`, `review-vault` → `proposal` on their buttons; "Back to review" on the error screens returns to `review`.

## Section dividers

What the extension ships on `dev` on comparable screens:

| Screen                          | How sections are divided                                                                                                                   | Where                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Token details                   | A `label.02` section title with spacing only, on `ink.background-primary`. No band, no line                                                | `features/token/components/token-details-screen.tsx` L20-25, `token-details-section.tsx` L17-26                             |
| Token details, before #2764     | 4px `ink.background-secondary` gap bands. Removed in #2764 (`b7c56bc7e`, 21 Sep 2026): `bg` secondary → primary, `gap` space.01 → space.00 | `git show b7c56bc7e -- apps/extension/src/app/features/token/components/token-details-screen.tsx`                           |
| Collectible details             | A 1px `ink.border-default` hairline on the gutter above each section, then the section title                                               | `features/token/collectible-details.layout.tsx` L15-17, `features/token/sip9-details.tsx` L45                               |
| Token details · Balances tab    | `Hr` hairline                                                                                                                              | `features/token/components/token-balances-tab.tsx` L57                                                                      |
| All balances, bond positions    | `Hr` hairline, edge to edge in the popup                                                                                                   | `pages/all-balances/all-balances.tsx` L103-107, `bond-history.tsx` L38, `bond-positions-detail.tsx` L63                     |
| Swap review                     | `Hr` hairline with `my space.01`                                                                                                           | `pages/swap/components/review/swap-review-details.tsx` L77                                                                  |
| Send review                     | One `DashedHr` (`my space.04`) between the recipient and the amounts                                                                       | `components/info-card/info-card.tsx` L42-44, `pages/send/send-crypto-asset-form/form/send-form-confirmation.layout.tsx` L96 |
| Settings menu                   | `Hr` hairline between groups                                                                                                               | `features/settings/settings.tsx` L165                                                                                       |
| Approver (dapp requests)        | Sections on primary, 1px apart on an `ink.background-secondary` container: reads as a hairline, not a band                                 | `packages/ui/src/components/approver/components/approver-container.web.tsx` L36-37, `approver-section.web.tsx` L9-15        |
| Token details loading and error | Still on `ink.background-secondary`: leftovers of the old band layout                                                                      | `features/token/token-details-loading.tsx` L81, `token-details-error.tsx` L25                                               |
| Recipes                         | `SectionHeader`: a `label.02` secondary title, spacing only. `ReviewDivider`: a `DashedHr`                                                 | `apps/web/app/pages/playground/shared/recipes/section-header.tsx` L12-16, `review-sheet.tsx` L103-105                       |
| #2775 (not shipped)             | 4px `ink.background-secondary` gap bands between the hero and every section                                                                | PR `components/details/details-screen.tsx` L20-25                                                                           |

The extension has no staking screens; staking is in the web app. The nearest thing, bond positions under All balances, uses `Hr`.

**Finding.** The grey gap band is not a shipped convention. Its only shipped use, token details, dropped it in #2764 (21 Sep 2026). That commit is not in the PR's history (`git merge-base --is-ancestor b7c56bc7e origin/pr-2775` fails): the PR branched before it and generalised the old band layout into `components/details/details-screen.tsx`, so it still carries the bands. Shipped screens divide sections on the page background with a 1px `ink.border-default` hairline (six screens) or with a section title and spacing alone (token details).

**Chosen (round 5).** No divider under the hero, on Review or on details: the designer removed the hairline round 2 put there. The hero (centred) and the rows (label left, value right) are separated by the page body's own `space.05` gap; the first row starts 27px under the fiat line, which reads as one deliberate step, not a missing line. That is token details' convention (a section's content on the page background, spacing only). On the swap, "Balance changes" keeps its section title and has no hairline above it either: the title and the same `space.05` gap separate it from the rows, as token details separates its sections. So d and e now have no `Hr` at all.

## Pending actions

| Transaction             | d (footer)                                 | Notes                                                                                                                                  |
| ----------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| STX, SIP-10             | Cancel transaction, Increase fee (outline) | Management mode: two outline buttons. Neither finishes the screen, so no solid.                                                        |
| BTC                     | Increase fee (outline)                     | Bitcoin has no cancel in the extension.                                                                                                |
| sBTC, fee paid in sBTC  | none                                       | The shipped reason is shown under the Status row: "The fee of a sponsored transaction is paid by its sponsor and cannot be increased". |
| Confirmed, failed, swap | none                                       | The footer is absent, not empty.                                                                                                       |

**Can a sponsored send be cancelled?** Not settled, so Cancel is not drawn for it. What the source says (`features/dialogs/transaction-action-dialog/hooks/use-stacks-transaction-action.ts` on dev): Increase fee checks `rawTx.auth.authType === AuthType.Sponsored` and stops with the toast (L73-78). Cancel has no such check (L51-68): it builds a new, unsponsored STX transfer of 1 µSTX to the burn address on the same nonce, with a fee the user pays in STX. So the code would let a user try, if they hold STX for the fee; a user who chose to pay the fee in sBTC may hold none. Whether the network accepts that replacement over the sponsored transaction is protocol behaviour this exploration did not confirm (docs.stacks.co was not read for it). Ask engineering before drawing it.

**Done.** Since round 7 a transaction that confirms or fails while the user is still on the screen after sending gets one solid Done, which leaves for Home; opened from Activity the screen has no footer. See "Footer by entry".

## Proposal screens

Laid out like a transaction so the screen follows its Review (round 4): Status first, with the signature count "when submitted" as its caption and the hand-off line under it; then To, From, Total spend, Fee, Memo in the Review's order; then Submitted and Proposal ID. Round 3's "When submitted" block is gone. Nothing on the screen updates: the extension cannot read a proposal back.

Footer in both d and e: **Copy link** (outline) and **View in Leather Multisig** (solid), labelled, on one line at 390px. Equal columns would wrap the long label, so Copy link takes its own width and the link the rest; neither wraps or truncates. One solid: opening the proposal is the next step.

## Ledger

Verified in `features/ledger/` and `packages/ui/src/components/sheet/sheet.web.tsx` on dev:

- There are no Ledger routes. `LedgerFlowProvider` wraps the app (`routes/app-routes.tsx` L64-66) and `LedgerFlowHost` is mounted once in the container (`features/container/container.tsx` L92); a request opens `LedgerFlowSheet`, a ui `Sheet` with an untitled `SheetHeader` (`features/ledger/flow/ledger-flow-sheet.tsx` L79-83).
- The sheet opens over the current screen: Review for STX and SIP-10; the fee choice for BTC, which signs when the fee is picked.
- Geometry: the `dialog` variant is `height: 100%` below the `md` breakpoint (768px) and `auto` above it, with no radius below `md` "to give impression of full page" (`sheet.web.tsx` L60-64, L103-104). So in the 390px popup it covers Review completely; in a tab it is a centred dialog over the dimmed page.
- Steps inside the one sheet: connect → checking app version → "Connected!" → "Verify the transaction details on your Ledger" with "Waiting for your approval" → "Approved" → the sheet closes and the flow goes on to the end screen. Rejecting on the device shows "The operation on device was rejected" with Close (`generic-steps/operation-rejected/operation-rejected.tsx` L5, `.layout.tsx` L24-26), which dismisses the sheet and leaves the user on the screen underneath.

In the Playground: the screen labels read "Ledger sheet over Review", the flow entries say it is full height in the popup, and `frame=tab` shows the sheet over the page. The popup frames keep the real geometry (the sheet covers Review); nothing is drawn that the product does not have.

Changed in d and e: on the rejected step, Close moves into the sheet footer. Today it sits under the title, mid-screen in the full-height sheet.

## Swap

The `swap` screen is a confirmed STX → sBTC swap via Bitflow, opened from an Activity row.

**The pair (round 5).** The received token is bigger and in front: 40px at the bottom right, over the 28px token that was swapped away at the top left, with the swap indicator on the corner. It is composed in `d-layout.tsx` (`SwapPair`) from `AssetAvatarIcon`, because the ui package's pair cannot size the two differently: `BlockchainActivityAvatarIcon` with `kind: 'pair'` draws both at one size, `24 × scale` (`packages/ui/src/components/avatar/blockchain-activity-avatar-icon.web.tsx` L35-38), with the `front` asset at the bottom right (L67-121). The 2px `ink.background-primary` ring around the front token and the indicator badge are that component's. The ui component would need a variant (a hero pair with a dominant asset) for the product to draw this.

Reference: the board has no Phantom swap detail for the extension. It has Phantom's extension history list, where the "Swapped" row overlaps the two token icons (`phantom-extension-history-01-list-detail-composite.png`, inspected), and Phantom mobile's trade detail, led by "USDC → CASH" and the received amount with one icon (`phantom-mobile-history-01-list-detail-composite.png`, inspected). The hero here combines the two.

## Navigation

| Screen                                         | Entry points                                        | Change from today                                                                                        |
| ---------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Review (STX, BTC, vault)                       | Send form → Continue (BTC: after the fee choice)    | Changed: redrawn on the details layout; see "Review → details"                                           |
| BTC, STX, SIP-10, sBTC sent                    | Review → Confirm (Back); Activity → the row (Back)  | Replaces the Sent summary. The `/sent/...` routes are gone or redirect to `/activity/:chain/:txid`       |
| Ledger sheet · approve                         | as today                                            | Kept                                                                                                     |
| Ledger sheet · rejected                        | as today                                            | Changed: Close is in the sheet footer                                                                    |
| STX confirmed, STX failed                      | Activity → the row; or the details screen left open | New: reachable again after closing                                                                       |
| Swap, confirmed                                | Activity → a swap row                               | New: today the row opens the block explorer. The row itself is not drawn on Home · Activity in this area |
| Home · Activity                                | Home → Activity tab; Back on details                | Changed: a row opens details instead of the block explorer. The Options menu is gone                     |
| BTC, Stacks and propose errors, Status unknown | as variant a                                        | Variant a's                                                                                              |
| Proposal (pending, queued, BTC)                | Vault account → Review → Propose transaction        | Replaces Proposal submitted. Back returns Home. **Not reachable from Activity**                          |

Paths broken:

- Activity row → block explorer in one click. Now row → details → View in explorer (under Status).
- Activity row → Options → Increase fee or Cancel transaction. Now row → details → the action.
- Close and Done on the Sent summary. This screen has Back only.
- Copy ID in the summary footer. Now the Transaction ID row's copy button.

Paths added: Activity → details; details → Increase fee, Cancel transaction, View in explorer, copy Transaction ID; Proposal → View in Leather Multisig, Copy link.

In the click-through, the pending row on Activity opens `stx`. The screen is the same however it is reached: there is no arrival toast.

## Needs design

- **D or E.** The one choice these two variants exist for.
- The hero amount's uppercase ticker (`heading.03`), and the tighter amount to fiat gap as a recipe change.
- Failed copy: nothing here says what happened to funds or the fee. docs.stacks.co does not state it; it waits on engineering.
- Loading and "Transaction not found" as the first thing seen after Confirm. Not drawn.
- Received transactions and contract calls on this layout. Only sends and one swap are drawn.
- The Increase fee and Cancel sheets ending back on details instead of Activity.
