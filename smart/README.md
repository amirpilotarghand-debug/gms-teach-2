# Smart Marathon Engine (GMS TEACH)

Engine + UI for the marathon system, mounted in `index.html` (screen `#smart`, shadow DOM) and built to `/smart-marathon.js`.

- `npm test` — unit tests (SRS, mastery, planner, timer, vocab/grammar/listening, analytics, store)
- `npm install && npm run build:smart` — rebuild `smart-marathon.js` after editing `smart/src`
- Vocabulary comes from the app's own list (`state.words`, A2 TELC pack); "بلدم / بلد نیستم" is synced back through `window.GMS_HOST`.
- Marathon state is stored under `gms-teach.marathon.v1` in localStorage, separate from the app's `gms-teach-2-v2` key.
- Grammar, listening, reading, writing, speaking content is in `smart/src/data.js` (small starter set).
