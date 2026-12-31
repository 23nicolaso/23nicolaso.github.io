# nicolasollivier.dev

Portfolio page, served by GitHub Pages from `main`. No build step.

- `index.html`, `styles.css`, `script.js`: the page. The month picks the season, and each season is one of the worlds in Flying Pig.
- `flying-pig/`: the game, playable at `/flying-pig/` and inside the first screen. Any link with `data-play="Name"` opens its page there. To update it, copy in the new game files, but keep `vendor/` (three.js 0.180, MIT) and the edits in its `index.html`: the import map that points at `vendor/`, the home button (`#site`), and the page description tags. Its credits must stay behind the (i) on the title screen.
- `roboclone/`: one self-contained file, a copy of the "Roboclone" Claude artifact with a proper page head. To update it, replace everything below the head.
- `gacha-clicker/`: a build of [GachaClicker](https://github.com/23nicolaso/GachaClicker) with the card art shrunk to 640px WebP (100 MB down to 4 MB) and touch dragging plus small-screen layout fixes added in its `index.html`. It has its own folder name because `/GachaClicker/` is that repository's own page.
- `show/`: the critter band, playable at `/show/` and inside the first screen. `show.js` holds everything: sound (Web Audio, no audio files), the soundtrack (`CUES`, written out as note:length text), the song generator, the player, the stage and, at the bottom, the picker. The engine comes from the "Pondside Tunes" Claude artifact.
- `art/`: pictures rendered from the game, and the project scenes.
- `tools/dioramas.html`: draws the project scenes. Open it through a local server with `?s=market` (or `tomo`, `bite`, `rise`, `gacha`, `sites`, `resonance`).

Preview locally with `python3 -m http.server`.
