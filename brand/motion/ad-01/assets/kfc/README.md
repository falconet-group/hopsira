# KFC scene captures

Used by `shot_kfc.py`. Captured on 23 December 2026 from the site running locally.

- `waiting_*.png`, `playing_*.png`: the site's own venue screen (`apps/web/src/lib/components/showcase/VenueScreen.svelte`)
  with the example brand and order number 42, one picture per second of its countdown. It is the
  landing page's illustration of a venue-branded guest page, not the live guest page. Only the top
  112 px of `playing_*` are used (logo and buzzer chip).
- `hub.png`: the live games list (`/demo/o/<token>/games`), whole page, without its own order bar.
- `sl/`: a real two-guest game of Snakes and Ladders on the live guest page, at 60 frames a second,
  without its order bar: the guest rolls 3 and climbs the ladder to 22 (g000-g118), then the
  opponent rolls 2 (g119-g181; 19 still frames between the two were left out).

In the video the venue header sits above the live pages. The live pages are not venue-branded yet,
and the "find an opponent" step between the list and the game is left out.

The KFC name and logo need KFC's written permission before this video is published.
