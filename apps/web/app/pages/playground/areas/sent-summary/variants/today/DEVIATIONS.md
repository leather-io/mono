# Today (recreated): deviations

Today is drawn from the shared parts; their deviations are in `../../shared/DEVIATIONS.md`.

| Deviation                         | Where            | Why                                                                                                                                                                        |
| --------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SummaryFooter` in `customFooter` | today-layout.tsx | Shipped is two solid buttons with the icon at the end. `PageActions` allows one solid, so the footer is composed by hand to stay faithful.                                 |
| Error sheet over nothing          | today-layout.tsx | The Stacks error sheet opens over the send form, which this area does not draw. In the popup the sheet covers the form anyway; in a tab the overlay sits on an empty page. |
| Sheet body `minHeight` 180px      | today-layout.tsx | Shipped is `30vh` of the browser viewport, which is the canvas here, not the frame. 180px is 30% of the 600px popup.                                                       |
| One loading state not drawn       | today-layout.tsx | A Stacks summary shows a spinner card while it refetches the transaction by ID. It is the same screen a moment earlier.                                                    |
