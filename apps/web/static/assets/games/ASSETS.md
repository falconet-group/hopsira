# Game assets: where each file came from

Generated 16 December 2026 with the founder's approval. Two takes of each were made; the one listed was kept.
The other takes stay in the ElevenLabs flow "Hopsira mini-games sounds" and in the Higgsfield library.

## Sounds (ElevenLabs, model eleven_text_to_sound_v3)

Processing: leading and trailing silence trimmed (relative to each sound's peak), levelled to a per-sound loudness, peak at most -1 dBFS, 40 ms fade-out, mono 96 kbps MP3.

| File | Prompt | Generation id |
|---|---|---|
| `audio/tap.mp3` | Soft UI tap, rounded wooden click, close-mic, very short, dry | lyLh6MNiFWqKd7waRPW5 |
| `audio/place.mp3` | Placing a light game piece on a board, soft wooden tock with a gentle bright chime on top, short, dry | cegM9a55b0nrspR3vWOd |
| `audio/opponent.mp3` | Soft muted wooden tock, lower and duller than a click, game piece placed far away, short, dry | THTuayd6uk6DFLus6ebu |
| `audio/match.mp3` | Friendly two-note ascending chime, soft marimba, warm notification, short | Zb4NSsUXZ3W78v0UnjmD |
| `audio/win.mp3` | Short cheerful marimba flourish, three rising notes ending in a soft sparkle, warm and light, not a fanfare | Ij681Y8o15PwA4nM7cDd |
| `audio/lose.mp3` | Gentle descending two-note marimba, soft and kind, not sad and not comic, short | vtgu5Q1dD90OuESVi7ff |
| `audio/draw.mp3` | Two calm soft marimba notes at the same pitch, neutral, short | IWoHlIjfruzbPlME6cTd |
| `audio/tick.mp3` | Single very soft clock tick, light wooden tick, close-mic, short, dry | aol761THvuSCqMd5B4p4 |
| `audio/error.mp3` | Soft low muted thud, gentle UI error bump, short, dry | crZNtumbCM13uQzGJ3We |
| `snake-and-ladders/dice-roll.mp3` | Two small plastic dice shaken and rolled onto a wooden table, tumbling and settling, short | cyJEPzElHnXfGKXhKbCj |
| `snake-and-ladders/ladder-climb.mp3` | Quick light ascending wooden xylophone run, playful climbing up, short | W1sohalENgj46zGAFyCV |
| `snake-and-ladders/snake-slide.mp3` | Short playful descending slide whistle, soft and light, sliding down | 1soWTCumfhFIR761Bq1o |
| `four-in-a-row/disc-drop.mp3` | Plastic game disc dropped into a vertical plastic grid slot, quick clatter and settle, short | sJ0Si0oD64HGKdutkY4h |
| `snake/eat.mp3` | Small soft pop with a bright rising blip, gentle arcade pickup, short | w1Wx0vhcvW1C7rHtQESF |
| `snake/crash.mp3` | Soft muffled thump followed by a short descending blip, gentle game over, short | ombX7YAthRkSBWOSz1bo |
| `2048/merge.mp3` | Two soft tiles sliding together and merging, quick soft whoosh ending in a light pop, short | 3zWjaj9xmX4nzdZhVYno |
| `memory-match/card-flip.mp3` | Single playing card flipped over on a table, crisp paper flick, short, dry | 5KIJHh7Irp2dkOV1AhOd |
| `memory-match/pair-found.mp3` | Light double chime, soft glass bells, bright and happy, short | TcrIZpNmgtS9i5xK62rz |
| `minesweeper/reveal.mp3` | Soft paper tile uncovered, light tap with a tiny brush, short, dry | 4vuD7RBUkIbK8f6okmob |
| `minesweeper/flag.mp3` | Small cloth flag planted, soft fabric flap with a light tap, short | ZrYQopDKeSw9QqRw0hcw |
| `minesweeper/mine.mp3` | Soft muffled cartoon pop explosion, low thud, playful not scary, short | hgkTyga0QT5xe3kRw9Ud |
| `dots-and-boxes/line.mp3` | Quick pencil stroke on paper, short scratch, close-mic, dry | 05XlJIDVaKun52ieuPpw |
| `dots-and-boxes/box.mp3` | Quick pencil stroke followed by a soft bright ding, short | byKzGKwLW35guLj7JFH5 |

## Card pictures (Higgsfield, model gpt_image_2_6, 1:1)

Processing: centre 88 % kept, resized to 256 and 512 px, WebP quality 82.
Every prompt shares the style "Flat modern illustration for a mobile game card … warm orange #ff5a20 and deep navy #14143c on a soft cream background #fbf3ec … no text".

| Files | Subject | Job id |
|---|---|---|
| `snake-and-ladders/card-*.webp` | Board with ladder, snake and a die | 01848778-651c-4f8c-b9c8-a423431694d0 |
| `four-in-a-row/card-*.webp` | Upright grid, one disc dropping in | 40b34d76-9959-489c-8509-9d1b17d85f86 |
| `tic-tac-toe/card-*.webp` | Grid with a winning diagonal of X | 32f5c7c4-593b-46e6-8d9c-bf475e4b6bb5 |
| `dots-and-boxes/card-*.webp` | Dot grid, two boxes, a pencil | ccb582f7-3eee-48aa-bad5-0441d6dad9ee |
| `snake/card-*.webp` | Orange snake turning towards a fruit | df3aee36-b9ec-4511-b6cb-fa664302a4a6 |
| `2048/card-*.webp` | Tiles 2, 4, 8, 2048 | 3b650fda-936f-48ab-aff6-c88352a45339 |
| `memory-match/card-*.webp` | Two matching cards, one mid-flip | b02e84dc-1a13-4db6-bb0c-72a27f86258a |
| `minesweeper/card-*.webp` | Tiles, a flag and a mine | d17306b2-c8c6-4a2b-9b73-464b23770831 |
