# Variant e: deviations

Not chosen (round 5: the designer picked D). Kept for comparison.

Variant e is variant d's layout (`../d/d-layout.tsx`) with `placement="under-status"`. Every row in `../d/DEVIATIONS.md` applies except "Footer `actions` while pending". Its own:

| Deviation                                    | Where             | Why                                                                                                                                                                                                                                                                                                      |
| -------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button size="sm"` pair under the Status row | ../d/d-layout.tsx | The PR's pills are a custom 36px `styled.button` with a `999px` radius. The system's small outline `Button` is the nearest existing control: compact and quiet, not a second row of full-size buttons. Right-aligned under the Status row, on the value side; beside the badge they do not fit at 390px. |
| Both outline, Cancel first                   | ../d/d-layout.tsx | Same order and weight as variant d's footer so the two placements compare like for like. The PR orders them Increase fee, Cancel.                                                                                                                                                                        |
| No footer on a pending transaction           | ../d/d-layout.tsx | The actions are under the Status row, so the page has no footer in any state. Proposal screens keep their footer: that placement is settled.                                                                                                                                                             |
