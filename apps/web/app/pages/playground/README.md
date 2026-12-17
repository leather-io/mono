# Playground

A persistent, dev-facing design surface: one canvas, organized into **areas**. Design
iterations render with the real design system, real components, and mock data — so a
direction can be explored, compared, and shared for feedback before any production
code changes.

Visible on local dev, PR previews (`pr-<N>` alias), and staging. 404s on the
production deploy (`playgroundEnabled` gates the layout loader, same pattern as
multisig).

## Anatomy

| Level      | What                                      | Maps to (Figma) |
| ---------- | ----------------------------------------- | --------------- |
| Playground | `/playground` — this directory            | The file        |
| Area       | `/playground/<slug>` — one topic or issue | A page          |

Conventions for iterations/variants inside an area are deliberately undecided —
areas experiment; a shared convention gets extracted once one earns it.

## Chrome

Areas render on a **bare canvas** by default: no nav sidebar, no page padding, no
footer (the root layout skips the website container via `isBareCanvasPath`). An area
that wants to sit inside the real website container opts in with `appShell: true` in
the registry. The playground's own chrome is a single floating dock (bottom-center
pill) that expands into area navigation — new playground-level controls belong in the
dock, not in page furniture around areas.

## Adding an area

Each area contributes exactly two things (keeps parallel area PRs conflict-free):

1. A folder: `areas/<slug>/` with `<slug>.route.tsx` (plus boards/components as needed)
2. One entry in `playground-areas.ts`

Routes are derived from the registry (`areas/<slug>/<slug>.route.tsx` is the required
module path) — the playground's own code never changes when areas come and go.

Area PRs are branched off — and based against — the playground branch while it is in
flight, and against `dev` afterwards.

## Sharing an exploration: Screens and Prototype

An exploration built on `shared/exploration/` (`ExplorationCanvas`) can give its chosen
variant two views, switched at the top of the navigator. Both are opt-in: a variant
without `modes` keeps the View control (All / Single / Sheet) and behaves as before.

- **Screens** (`?mode=screens`, the default) is a grid of device frames in named groups.
  A group is one screen; its frames are that screen's states. A frame is a link: it opens
  the screen large (`&screen=<id>`), with Back to all screens and previous / next.
- **Prototype** (`?mode=prototype&flow=<id>&step=<n>`) lists flows on the left and walks
  the selected one inside the frame, by hand or with Play.

```ts
modes: {
  summary: 'Screens shows … Prototype lets you …', // top of the info rail, two sentences
  groups: [
    {
      id: 'send',
      label: 'Send STX',
      description: 'One screen in three states.',
      screens: [
        { screen: 'form', label: 'Send form', role: 'context' },
        { screen: 'review', label: 'Review' },
        { screen: 'sent', label: 'Sent' },
      ],
    },
  ],
  prototype: {
    screen: 'flow', // the screen whose component is the in-frame prototype
    flows: [
      {
        id: 'send',
        label: 'Send STX',
        description: 'Home to Done.',
        start: 'home', // optional; passed to the screen as `start`
        steps: [
          { label: 'Home' },
          { label: 'Review', action: 'continue', target: 'continue', waitMs: 2200 },
          { label: 'Sent', action: 'settled', auto: true },
        ],
      },
      { id: 'free', label: 'Explore freely', description: 'No script.', steps: [] },
    ],
  },
}
```

**Changed or Context.** A screen is **Changed** (the default role) when the proposal
redraws it or adds it: it is what a reviewer is asked to look at. It is **Context**
(`role: 'context'`) when it ships today, is unchanged, and is only there so a walk can
pass through it. The grid shows Changed screens. Existing links with `&show=full` also
list Context in navigation. List each group's screens in the order they are walked. A comparison that
supported a decision already made belongs in neither: leave it out of `groups` and it
stays reachable by its URL only.

**Comparisons.** Use **Show Today** in Information for a reference. Pin up to six
frames with their theme and choices, then open **Pinned screens** and copy the link.
To offer choices on one screen, set `options` on its variant, keyed by screen ID,
then by option name. Each value is an array of labels with the default first.
Read the selected labels from the screen's `options` prop.

**Flow map.** With a multi-step script, the Prototype footer switches between Player
and Flow map. Select a step to return to the player at that point.

**Defining a flow.** `steps[0]` is where the flow starts. Every later step names the
`action` that produces it and the `target` pressed to get there, and its `label` is the
screen or state reached. `waitMs` is how long Play stays on a step before the next press
(1.6s by default; raise it where something animates). A step with `auto: true` is one
the prototype reaches by itself (a transaction confirming): Play waits for it, up to the
previous step's `waitMs`. A flow with no steps is free exploration.

The area supplies the adapter. The prototype screen receives `prototype` (a
`PrototypeLink`) in its props and:

- calls `prototype.connect({ perform(action, { instant }) })`, mapping each action id to
  its own typed navigation. `instant` asks for the end state with no animation; it is
  used for Next on an `auto` step.
- applies `prototype.initialActions` when it mounts, so Previous step and a `&step=`
  link open mid-flow.
- reports `prototype.onAction(id, 'user')` for everything pressed by hand, and
  `onAction(id, 'auto')` for what it does by itself. A press that matches the next step
  moves the step indicator along; any other press reads "Off script".
- marks pressable elements with `data-proto-target="<target>"`, or wraps them in
  `PrototypeTarget` when the element cannot take the attribute. Play rings the target
  for 400ms before each step. The runner never clicks the DOM.
- optionally renders `PrototypeAside` (`shared/exploration/prototype-aside.tsx`) for a
  control that stands in for something outside the product, such as a hardware device.
  Its children are drawn on the canvas right under the frame, at full size while the
  frame scales to leave them room, in Prototype view
  only; in Screens the component renders nothing. Targets inside it are rung and pressed
  like targets in the frame. An area that does not render it gets no extra space.

See the [Send example](https://github.com/leather-io/mono/blob/64ba38c55c15e581590b9ce221a0728bcff3631d/apps/web/app/pages/playground/areas/sent-summary/variants/f/f-flow.tsx) for a working adapter.

## Lifecycle & pruning

- **exploration** — tied to an initiative or issue (set `issue` in the registry).
  When the winning variant is promoted into real app code, the area is deleted —
  ideally in the same PR that promotes it. The playground is means, not artifact.
- **living** — permanent reference surfaces (component galleries, token sheets).
  Curated, kept intentionally small.

If an exploration area has been dormant for a while, delete it; the git history and
its PR remain as the record.
