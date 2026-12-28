# Backlog: G42 case study visuals

_Status: **waiting for photos from PLG**. The page is built as the prototype shows it. Last updated: 2026-12-28._

| | |
|---|---|
| **Where** | Our Work → G42 Phygital Sports Programme: tile, banner, five gallery pictures, photo and picture after the impact |
| **Built** | 2026-12-28, with the prototype's own pictures (`assets/images/case-g42-*.webp`) |
| **Waiting for** | PLG: real photos of the programme at 321 Sports, and a film if there is one |

## What is there now

The pictures are computer-made. The prototype says so in `our-work.html`: "G42 uses rendered placeholder visuals (case-g42-*.webp) until the client supplies media." They show dashboards, a registration screen ("Team Falcons"), a schedule and sports courts. The names and figures in them are made up.

Until 2026-12-28 the tile used a library photo with the label "Key visual to come". The updated prototype dropped the label, and the user asked for the site to match it.

## Risk

Nothing on the page says the pictures are placeholders. Visitors, and G42, may take the screens and figures for real project material. Replace them before launch, or tick **Show "Key visual to come"** on the case study in the meantime.

## When the photos arrive

1. **Case studies → G42 Phygital Sports Programme**: replace **Key visual**, **Banner image**, **Gallery photos** (5), **Photo after the impact** and **Film cover picture**; add **Film after the impact** (and **Short clip** for the tile) if there is a film.
2. Set the focal points, write alt text and check the crops on a phone.
3. Update `own.g42` in `web/src/seed/index.ts` so a fresh install gets the same pictures.
4. Remove this item from `docs/backlog.md` and update the G42 notes in the editor guide, `web/README.md` and the technical documentation.

## Done when

No `case-g42-*` placeholder is used on the site, and PLG has approved the new pictures.
