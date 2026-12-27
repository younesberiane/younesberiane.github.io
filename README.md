# younesberiane.github.io

The portfolio of Younes Beriane: https://younesberiane.github.io

The first screen is a laptop lid. Every sticker on it is an open source project that accepted at least one fix from my AI agents. Pull a sticker off, or tap it, to read what was fixed.

- `index.html`: the page, in French and English, one file without a framework
- `assets/lid.js`: the lid and the peeling stickers, plain WebGL2 without a library. Without WebGL the same stickers are ordinary buttons.
- `assets/fixes.json`: what each fix repaired, in one plain sentence, in both languages
- `stickers/`: the drawing code of the stickers. They were drawn for this page; the names belong to their projects.
- `scripts/build_data.py`: runs every three hours, counts the accepted fixes on GitHub and updates the list in the page

The page and the stickers were made with AI agents.
