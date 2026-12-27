# Changelog

Newest first. Every push to `main` adds its entry here.

## 2026-12-27
### Added
- Counts how often you open the app, for Rewind's yearly recap: only the app's name and the time, on your own
  server.
- This changelog.
### Fixed
- Scan: finds the opponent when iOS reads their name and clan as one line ("MatHieu ! Arrakis 3!"). That
  line is now also tried split into name and clan at each space.

## 2026-12-25
### Removed
- The old service, updater and install script: Slipway runs and deploys the app.

## 2026-12-09
### Added
- Stats page: key questions, form, decks and deck types, with records per deck type.
- Scout: live scan status, the text read from the screenshot, deck history, and what the phone scan found.
### Fixed
- Scan: finds clanmates and players in small clans.
- Scan: no more "LEGEND" for "RO LEGEND".

## 2026-12-01
### Changed
- New port, and the installer refuses ports that are taken or public.

## 2026-11-20
### Added
- Home screen icon and web app manifest.
### Changed
- Next.js 16.4.6.

## 2026-10-22
### Added
- Screenshot scouting endpoint for an iPhone Shortcut, with a deck picture (square, 3x3, average elixir).
- Server sync, deploy files, and guides for the Shortcut and deploying.
- Short deck archetype names such as Log Bait or Hog Cycle.
- Git hooks that block publishing private details.
### Changed
- Faster scan: picture drawn ahead, warm caches, fewer searches.
- Sync skips battles that are already saved. Deploys only migrate when migrations change, and retry on a
  busy database.
- Names with color tags show as they do in the game.
- The build always regenerates the Prisma client.
### Fixed
- Install scripts of better-sqlite3 and Prisma are allowed (npm 11.19+).
- Deck image works with commas in the URL, and a normal stop no longer counts as a failure.

## 2026-10-21
### Added
- Matchup history, deck links and prefetching. Scout: clearer deck list and recently scouted players.
### Changed
- Overhaul: fixed sync and scouting, Prisma 7, Next.js 16, new UI.
### Removed
- Upcoming chests, the card table and the ladder deck.

## 2025-05-03
### Added
- First try at reading screenshots sent from a phone.
### Changed
- Clan badge names are converted to their badge IDs.

## 2025-05-02
### Fixed
- Duplicate encounters in the database.

## 2025-04-28
### Added
- Logo.
### Changed
- Front page layout.

## 2025-04-23
### Added
- First version: match upload, live assistant, and each player's clan.

## 2025-03-24
- Project started from Create Next App.
