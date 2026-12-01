# TEACH vocabulary pipeline — saved project requirements

Date: 2026-12-01
Repository: https://github.com/amirpilotarghand-debug/gms-teach-2

## User-approved workflow

The vocabulary content must be maintained as structured data, preferably from an Excel workbook, so new content can be added later (for example B2 vocabulary) without breaking existing A2 content or the current TEACH app.

### Required stages
1. Extract every word from the supplied source list; do not split the requested deliverable into arbitrary 100- or 200-word batches.
2. For every entry, record:
   - stable ID
   - CEFR level (A2, later B1/B2, etc.)
   - lesson or topic
   - German headword and plural/form where supplied
   - correct German article (der/die/das) for nouns
   - Persian meaning
   - suitable visual: sticker/illustration when a symbolic visual is clearer; a real photo when the concept requires a real-world reference
   - optional pronunciation/audio, example sentence and Persian translation
3. Deliver the complete vocabulary table in Excel.
4. Generate a printable, saveable PDF flashcard set from the same approved vocabulary data. Cards should include the German word, article, Persian meaning and matching visual/sticker.
5. Add the same content to the TEACH app as interactive flashcards, with progress/review behavior.
6. Future vocabulary additions should be imported as new content and must not overwrite or break existing levels, lessons, cards, progress, or app features.

## Data and app architecture requirements

- Treat Excel as a convenient editing/import format, not as the app's only runtime database.
- Use a validated structured data format (for example JSON) as the app's import/runtime format.
- Give every word a stable unique ID; preserve IDs when editing or updating entries so saved review progress remains associated with the correct word.
- Separate levels and lessons using explicit fields. Adding B2 must create a new level/category, not replace A2.
- Validate imports before applying them: required columns, unique IDs, valid level/lesson, article consistency for nouns, non-empty German and Persian fields, and image/audio references.
- Provide a preview and error report before importing; reject invalid rows without damaging existing data.
- Version the content and keep a GitHub backup before major schema or app changes.
- Keep image assets locally in the repository/app where practical, with attribution/licensing recorded for externally sourced images. Avoid fragile hotlinks where possible.
- The PDF and app flashcards should be generated from the same source data to prevent mismatches.

## Source dataset noted

The uploaded source file `Wortschatz_A2_alle_Woerter.csv` contains 781 rows across 12 lessons, with columns `Nummer`, `Lektion`, and `Deutsch`.

## Status at the time these notes were saved

- GitHub backup branch exists: `backup/2026-12-01-before-next-changes`.
- This requirements document records the user's requested workflow and future-proofing constraints.
- It does not mean the full translation review, 781 final illustrations, PDF flashcards, app import flow, or deployment have been completed.
- An Excel draft was generated separately, but it is not yet the verified final workbook: meanings and genuine image assets still need completing/verification.
