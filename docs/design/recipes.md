# Composition recipes

These recipes define the shared compositions agents and people reuse for Leather UI. Every Playground
variant composes its screens from them, and from `@leather.io/ui` for anything smaller. If no
recipe fits, don't invent a one-off: follow the escalation step in [explore.md](./explore.md).

The recipes live in `apps/web/app/pages/playground/shared/recipes/` and render live at
`/playground/recipes`. Each one is built only from `@leather.io/ui`, `leather-styles/jsx` and
tokens, and mirrors how the extension composes the same thing today. Working usage of each one
is in `apps/web/app/pages/playground/areas/recipes/recipe-demos.tsx`.

| Recipe                            | Import from `shared/recipes/…`              | Use for                                              |
| --------------------------------- | ------------------------------------------- | ---------------------------------------------------- |
| [Popup page shell](#popup-page)   | `popup-page` → `PopupPage`                  | Any full screen in the 390×600 popup                 |
| [Tab page shell](#tab-page)       | `tab-page` → `TabPage`, `FramePage`         | The same screen in a full tab or on web              |
| [List row](#list-row)             | `list-row` → `AssetRow`, `AccountRow`, …    | A pickable asset, account or address                 |
| [Review sheet](#review-sheet)     | `review-sheet` → `ReviewSheet`, `ReviewRow` | Confirming a task: headline, rows, action            |
| [Amount display](#amount-display) | `amount-display` → `AmountDisplay`          | The one hero amount on a screen (send, review, sent) |
| [Section header](#section-header) | `section-header` → `SectionHeader`          | Splitting a list or review into groups               |
| [Inline info](#inline-info)       | `inline-info` → `InfoLabel`, `HelperText`   | Optional background and visible decision context     |
| [Footer actions](#footer-actions) | `page-actions` → `PageActions`              | Add, Save, Continue, Done: the screen's actions      |
| [Page notice](#page-notice)       | `page-notice` → `PageNotice`                | A persistent problem at the top of its region        |
| [Address QR](#address-qr)         | `address-qr` → `AddressQr`                  | Receive QR with the asset's token icon               |

## Compose the smallest useful screen

Find the closest shipped screen and check its recipe's `mirrors` before composing a new one.
Name the decision the user needs to make. Keep the existing layout unless the task changes
that decision. A test brief can expose a rendering bug without establishing a new product pattern.

- **Hierarchy.** Give the screen one title. Remove section labels that repeat it. Keep a second
  line when it explains a consequence, timing or the next action.
- **Grouping.** Start with a short list grouped by what the user can do. Add filters when
  they change the working set. Use a divider when it separates distinct groups.
- **Typography.** Keep the recipe's title, value and caption styles. Check long labels
  beside real values before increasing type size or adding containers.
- **Interaction.** A selection can return immediately. Use a trailing chevron for a working
  destination and a disclosure for content that expands in place. Keep independent actions
  reachable by keyboard. Check that activating one leaves the row closed.

Documented recipe metadata (`listRowMeta`, `reviewSheetMeta`, …) provides `mirrors` (the
extension file it copies), `useWhen` and `dontUseWhen`. Small recipe parts such as `PageActions`
and `PageNotice` are used through their parent compositions. `/playground/recipes` prints it under
the demo. Product mirrors are copied type for type: when one disagrees with the extension,
the recipe is the bug. Owner-reviewed new directions are explicitly labelled; they are not
evidence of what ships today.

Links: `/playground/recipes?recipe=<id>&frame=popup|request-window|tab&theme=light|dark`; the ids
are `recipeIds` in `recipe-demos.tsx`.

**Frames.** Screens render inside `DeviceFrame` from `shared/exploration/frame.tsx`; the three
frame sizes are listed in [explore.md](./explore.md#frames). The frame is the scroll container,
so a sticky footer pins to its bottom edge. Anything `@leather.io/ui` portals (`Sheet`, `Popover`, `DropdownMenu`,
tooltips) escapes the frame and its theme. That's why `ReviewSheet` draws inline. In product code,
use the real `Sheet`.

## Popup page

Header with back, an optional title and close (or `trailing`, e.g. Send's settings); an optional
`pinned` region; a body; a footer with typed `actions`. Task mode has one solid action;
management mode uses outline actions. Use it for every full popup screen. A focused sub-task over the current screen is a sheet instead.

- **Scrolling.** The header and `pinned` (the recipient field over a contact list, a search field)
  stay fixed; only the body scrolls; the footer stays at the bottom. Never scroll the header away
  with the list (Phantom's send keeps "To" in place; so does this shell).
- **Width.** The shell and its body can shrink to their frame. Keep child compositions bounded
  too: use `minmax(0, 1fr)` columns for paired full-width controls and `minWidth={0}` for
  shrinkable children. Hiding a horizontal scrollbar does not repair overflowing content.
- **One gutter.** `pageGutter` (space.05, 24px) is the only horizontal padding: rows, inputs,
  section headers and the footer sit on it, and the header's back and trailing glyphs land on it
  (16px header inset + the 40px IconButton's 8px). Both header slots are 40px, so the header stays
  symmetric with one icon. Check a render with `pnpm design:align <url>`.

## Tab page

The same header, body and footer in a bordered card, in a centred 500px column (the extension's
full-page tab). The footer sits under the content. Variants that get a `frame` prop use
`FramePage`, which picks the popup or tab shell. All three accept `actions` and a `notice`
descriptor. Use `actions` for ordinary screen actions; `customFooter` is a deliberate escape
hatch for a composition those descriptors cannot express. The types prevent passing both.

## List row

`Pressable` + `ItemLayout`, as the extension's asset and account lists. Hover, pressed and
focus-visible come with it. The presets share one internal base row and mirror the shipped rows
type for type: `AssetRow` = `CryptoAssetItemLayout` (second lines `label.03` in
`ink.text-primary`, not a subdued caption), `AccountRow` = `AccountListItemLayout`. If you need a
new kind of row, add a preset here rather than building a row in a variant. Addresses are
truncated with `truncateMiddle`.

- **One hover per row.** Copy or QR inside a row are `actions`: square `IconButton`s drawn over
  the row, which keeps its hover while the pointer is on them. Never split a row into two hovers.
- **Hovers never overlap.** A `Pressable`'s hover bleeds `space.03` (12px) around its content.
  Rows keep `space.02` above and below, so content stays 16px apart; keep other content (a title,
  a total) at least `space.04` from any `Pressable`, or the hover covers it.
- **Left title centred** against two-line right content (ItemLayout does it).
- **Row actions on the rail.** The action group hangs 8px past the row, so its last glyph lines up
  with the rail like a chevron or value. An important action is not a bare `+`: use a labelled
  `Button` in its block or the footer.
- **Second-line notes** ("Last sent 2 Oct") go in the caption (`note`), not under a section label.

```tsx
<AssetRow icon={<SbtcAvatarIcon />} name="sBTC" symbol="sBTC" balance="0.015" fiat="$975.00" navigates onClick={onOpen} />
<AssetRow icon={<StxAvatarIcon />} name="Stacks" symbol="STX" balance="1,204.50" fiat="$903.38" balanceIcon={LockIcon} onClick={onOpen} />
<AccountRow avatar={<Avatar fallback="A1" />} name="Account 1" address={address} isSelected onClick={onPick} />
<AddressRow name="Alex Huth" address={address} note="Last sent 2 Oct" onClick={onPick} />
<AddressRow leading={<BtcAvatarIcon />} name="Native Segwit" address={address} actions={[
  { label: 'Copy address', icon: <CopyIcon />, onClick: onCopy },
  { label: 'Show QR code', icon: <QrCodeIcon />, onClick: onQr },
]} />
```

### Compact app identity

In the 28 Oct 2026 review of the connected-app comparison, the Aster name and origin were
separated by `space.02`. That made one identity read as two groups beside its avatar. Reuse
`ItemLayout` with its zero-gap title/caption column instead of adding a spacious nested stack:

```tsx
<ItemLayout
  img={<Avatar fallback="A" variant="square" />}
  gap="space.00"
  titleLeft={<styled.span textStyle="heading.05">Aster</styled.span>}
  captionLeft={
    <styled.span
      textStyle="body.02"
      color="ink.text-secondary"
      whiteSpace="normal"
      overflowWrap="anywhere"
    >
      app.aster.example
    </styled.span>
  }
/>
```

For two short lines, these existing text styles total 48px in height, matching the default
48px avatar. Keep the icon centered against the entire text column. For long origins, keep
the full value available and inspect wrapping in the actual popup rather than forcing the
block back to a fixed height.

## Review sheet

The amount, key-value rows and typed `actions`. This inline Playground demo draws a bottom
sheet in popup and a centred dialog in tab. It keeps the header and actions in reach while the
bounded body scrolls. It does not provide production modal focus management or focus trapping:
use `Sheet` + `SheetHeader` from `@leather.io/ui` in product code, with `PageActions` in its
`footer` (see [Footer actions](#footer-actions)). Labels
are `ink.text-secondary` because the reader is deciding; values are `label.02` (never mono, no
`tabular-nums`). Fiat goes in the row caption. The amount goes in `amount` (drawn by
`AmountDisplay`, so it matches the send form); the recipient uses `AddressDisplayer`. `ReviewRow`
also works on a review page.

## Amount display

The amount the screen is about with fiat under it in `ink.text-subdued`, once per screen. One
recipe everywhere: `size="entry"` on the send form (`heading.02`), `summary` on review and sent
(`heading.03`). The amount → fiat gap is the recipe's `amountFiatGap` (space.02) on every screen;
never rebuild the markup with your own `mt`/`mb` (round 3 had 12px on send, 4px on review).
`ReviewSheet amount` uses it. Product code formats `Money` with `Balance` and
`formatCurrency`.

## Section header

A `label.02` label in `ink.text-secondary` above a group of rows, with an optional ghost action
whose label lines up with the row values. Not a page title.

## Inline info

`InfoLabel` puts the explanation behind an info icon (a `BasicTooltip`, focusable by keyboard).
`HelperText` keeps concise decision or safety context visible; there is no fixed sentence
quota. Only optional background belongs behind the tooltip or disclosure. Required information
must remain visible. It is a `p`, so it wraps with `text-wrap: pretty` (no single word alone on
the last line; set globally by the panda preset, headings get `balance`). A sentence in a `span` needs `textWrap="pretty"`.

**Icons next to words** use `InlineIcon` from `@leather.io/ui`, placed inside the text element:
it inherits the text's ink through `currentColor` (or takes a lighter step with `tone`), is 16px
beside body, label and caption text, and sits centred on the first text line. A bare `*Icon`
defaults to `ink.action-primary-default`, darker than secondary or subdued text: that is how
round 2 got info icons, chevrons, locks and user icons heavier than their words.

```tsx
<InfoLabel label="Fee" info="Paid to the network, not to Leather." />
<HelperText centered>Available: 0.01500000 sBTC</HelperText>
<styled.span textStyle="label.03" color="ink.text-primary">
  <InlineIcon icon={LockIcon} placement="start" />
  1,000.00 STX locked
</styled.span>
```

## Footer actions

The screen's actions (Continue, Send, Save, Add address, Done) live in the footer. Import
`PageActions` from `shared/recipes/page-actions`; page shells render it from `actions`.

The descriptor shape, the task and management modes, pending and native-form behaviour, and the
real `Sheet` footer are in [Place the screen's actions](./i-need-to.md#place-the-screens-actions)
and [Open a focused task](./i-need-to.md#open-a-focused-task). Do not submit manually from both
`onClick` and the form's `onSubmit`.

## Page notice

Pass `notice={{ variant: 'error', message: '…' }}` to `FramePage`, `PopupPage` or `TabPage` for a
persistent issue at the start of the body. In `ReviewSheet`, use the same descriptor as `callout`;
it renders under the amount or headline. Variants match `Callout`: `default`, `info`, `success`,
`warning`, `error`.

`PageNotice` cancels the recipe's `space.05` gutter to reach the full region width. Let the shell
place it; don't wrap it in more padding or inset it between rows. Direct use requires a parent
with that same gutter. Errors use `role="alert"`; the other variants use `role="status"`.

## Address QR

When an asset is the subject of a screen, show its token icon: `BtcAvatarIcon`,
`StxAvatarIcon`, `SbtcAvatarIcon`, `UsdcxAvatarIcon`, or `Sip10AvatarIcon` / `AssetAvatarIcon`
(all `@leather.io/ui`). `AddressQr` puts it in the QR centre (error correction H, so it still
scans), at the extension's QR size and ink.

## Adding or changing a recipe

A recipe is added when a second exploration needs the same composition. Build it from
`@leather.io/ui` and tokens only, mirror the extension's composition (cite it in the meta's
`mirrors`), add a demo and its meta in `areas/recipes/recipe-demos.tsx`, and add a section
here. When a variant is promoted, the recipes it uses move with it
into the app (or into `packages/ui`).

## Receive asset identity

**Incident:** Receive review, 26 Oct 2026; the corrected pattern is shown in
[`receive-example`](../../apps/web/app/pages/playground/areas/receive-example/README.md).
both independent attempts repeated “Receive” in the top bar and again in a large body heading,
with parenthesized protocol names. Their three-row chooser added Bitcoin and Stacks section
headings that supplied no useful grouping. Fab approved the following direction. This is a new
pattern, not a literal mirror of the extension.

Import `ReceiveAssetIdentity` from `shared/recipes/receive-asset-identity`.
Its `protocol` is `segwit | taproot | stacks`; `context` is `row | detail`.
It owns the display strings rather than taking an arbitrary task title:

- Keep “Receive” once in the page header. The body identifies the asset; don't repeat the task
  verb in a second heading. More generally, a body heading below a task title must add distinct
  information, rather than restate the same task.
- “Bitcoin” is followed by the existing `Badge`: “Native SegWit” or “Taproot”, `size="sm"`,
  `textColor="primary"`. Use the same chip and wording in chooser and detail, without brackets.
- “Stacks” stands alone. For this three-option chooser, use one flat list without category
  headings. Purpose captions and account context remain; they are not extra section headings.
- Use the existing row spacing and one gutter. Receive detail spacing is fixed by
  `ReceiveAddressBlock`, not a choice between A and B.

`ReceiveAddressBlock` takes `protocol`, `address`, `accountName`, `reminder` and optional
`feedback` (a React node for success/error announcements). The caller keeps clipboard and
navigation behavior. Its spacing is fixed and has no props to vary per concept: 24px between the
identity, QR, account/address group and reminder, 16px between account name and address, and the
full address centred at a 300px measure, as in
[`receive-tokens.layout.tsx`](../../apps/extension/src/app/pages/receive/components/receive-tokens.layout.tsx).
The task title/chip treatment remains the owner-reviewed new direction.

The same identity goes in `ItemLayout.titleLeft` with `context="row"`.
Live example: `/playground/recipes?recipe=receive-asset-identity`.

**Review check:** compare chooser and all three detail screens in light/dark and narrow/long
states. “Receive” appears once per screen; asset and protocol match across navigation; no
parenthesized protocol or redundant group headings. The typed recipe prevents free-form duplicate
titles within this composition. Semantic repetition elsewhere still needs visual review; no
static lint guarantee is claimed.
