# GMS TEACH design

Made for long study sessions. Change these rules only when the owner asks for it.

- **Idea:** a quiet evening over a German old town. `town.svg` lies behind every page: full on the home page, low and faint where people read.
- **Colours** (tokens in `glass.css`; the names come from the older gold look):
  page `--page` #102230, panels `--smoke`, text `--gold` #e9eff1, quiet text `--gold-soft` #b3c3cb,
  accent `--cream` #9adbc8 with `--ink` text on it. Green and red only for right and wrong answers.
- **No gold text.** Gold stays in the logo and the 3D pictures.
- **Accent:** the one main action, the selected item and progress. Nothing else.
- **Panels:** flat slate, one hairline, 20px corners; cards inside them 14px. No shine, glow or bright rims.
- **Type:** Vazirmatn. Nothing under 13px. Sizes 13, 14, 16, 18, 20, 22, 26, 30, 32, 40.
- **Numbers:** Western digits everywhere. **Symbols:** line icons (`#i-...`), no emoji in the interface. Emoji beside words are content.
- **Motion:** 0.4s, `--rise`, transform and opacity only. The word card on the home page turns because it teaches a word. Everything stops with "reduce motion".
- **Languages:** every Persian text needs a line in `i18n.js` with English and Turkish.
- **Home page:** one clear start, "ten words", before everything else.
