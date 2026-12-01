# GMS TEACH 2 — Backup snapshot

Backup branch: `backup/2026-12-01-before-next-changes`
Source branch: `main`
Created: 2026-12-01

## What this snapshot preserves

This branch was created from the current `main` branch before further A2 TELC changes. It preserves the repository state at that point.

Repository: https://github.com/amirpilotarghand-debug/gms-teach-2

Files present in the source repository at backup time:
- `index.html` — GMS TEACH 2 web app
- `a2-telc.json` — A2 TELC vocabulary dataset
- `manifest.webmanifest` — installable web app manifest
- `sw.js` — service worker and offline cache

## A2 TELC dataset check

The repository dataset contains 781 entries across 12 lessons. Each entry has a word, Persian meaning and emoji field. This snapshot does not certify every translation or example as pedagogically reviewed.

## How to restore

To inspect this backup, open the branch:
https://github.com/amirpilotarghand-debug/gms-teach-2/tree/backup/2026-12-01-before-next-changes

To restore the saved version to the live `main` branch, compare this branch with `main` and merge or copy the required files back. Do not delete the backup branch after making changes until the restored version has been tested.

## Important limitation

This is a backup of the GitHub repository, not a word-for-word archive of ChatGPT conversations, credentials, Vercel environment variables, or deployment settings. Keep a separate copy of any secrets and account configuration in a secure password manager; never commit secrets to this repository.
