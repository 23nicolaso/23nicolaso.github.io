# nicolasollivier.dev

Portfolio page, served by GitHub Pages from `main`. No build step.

- `index.html`, `styles.css`, `script.js`: the page. The month picks the season, and each season is one of the worlds in Flying Pig.
- `flying-pig/`: the game, playable at `/flying-pig/` and inside the first screen. To update it, copy in the new game files, but keep `vendor/` (three.js 0.180, MIT) and the edits in its `index.html`: the import map that points at `vendor/`, the home button (`#site`), and the page description tags. Its credits must stay behind the (i) on the title screen.
- `art/`: pictures rendered from the game, and the project scenes.
- `tools/dioramas.html`: draws the project scenes. Open it through a local server with `?s=market` (or `tomo`, `bite`, `rise`, `gacha`, `sites`).

Preview locally with `python3 -m http.server`.
