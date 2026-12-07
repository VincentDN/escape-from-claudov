# Agent instructions - Escape From Claudov

Extraction shooter vertical slice built on the Riposte: Frontline 5.6.0 engine (three.js, browser, no bundler).
Owner: Vincent De Nil. The plan, work packages and ownership rules are in [docs/PLAN.md](docs/PLAN.md). Read it first.

**Codex Sol or any agent on a capped token window?** Read [docs/SOL-PROGRESS.md](docs/SOL-PROGRESS.md) first, then section 0 of
[docs/CODEX-SOL-TASKS.md](docs/CODEX-SOL-TASKS.md): commit, push and update the progress file after every step.

**Joining now?** Read [docs/ROADMAP.md](docs/ROADMAP.md) for the status of everything, then
[docs/HANDOFF.md](docs/HANDOFF.md) sections 1 to 4 and 7 for how to branch, build, test and report. The open tasks are in
[docs/HANDOFF-CODEX.md](docs/HANDOFF-CODEX.md) (C0 to C15, in the order given there). The earlier tracks, now done, are in `docs/HANDOFF.md` (T1 to T7) and
[docs/HANDOFF-ASTRA.md](docs/HANDOFF-ASTRA.md) (A1 to A9).

## Hard rules

- **Beta first.** Start agent work on `beta` or branch from it. Push changes to `beta` for staging verification. Push or merge to `main` only with explicit owner permission.

- **File ownership.** Each work package owns the files listed for it in [docs/contracts/CONTRACT.md](docs/contracts/CONTRACT.md),
  engine files included. Do not edit a file another package owns; describe the change you need in your handoff note instead.
- **Packages talk through the core only** (`src/efc/00-efc-core.js`: events, services, network bus), never by calling each other.
- **New code is English**, in `src/efc/` files named `NN-efc-<topic>.js`. The inherited engine stays French; do not translate it.
- **Global scope.** All `src/**/*.js` is concatenated into one script. Prefix every new top-level name with `EFC` or `efc`.
  `python3 tools/dev/check_decl.py` must pass (each function declared once).
- **Build and checks before every commit:** `python3 build.py`, `python3 tools/dev/check_decl.py`, `node tools/dev/efc/smoke.mjs`.
  `dist/` is build output and is not committed. Test game logic with `tools/dev/efc/harness.mjs` (no rendering); real frames are very slow here.
- **Desktop only.** Phones and touch are out of scope for the slice.
- **Host authority.** Loot, containers, extraction and bot state are decided by the host and replicated. Never add client-local loot.
- **Not ours to ship** (see `NOTICE.md`): the Riposte name and logo, the Suno music, the Mixamo-baked soldier animations in plain form (they ship
  only as `assets/anim-sealed.enc`, see NOTICE.md item 4), the flashkit
  hit sample. Do not reintroduce a removed file. Keep `assets/sfx/credits.json` and `assets/tex/credits.json` intact.
- **Reference images that cannot go in this public repo** (third-party photos, renders, stock, game frames): never commit them. Keep them in
  the private project files and deliver them to `D:\SynologyDrive\Dropbox\KCC 25-26\KCC PROJECT 25-26\PARTISAN PROJECT\1. PROJECT\Roadmap Images Unsorted`
  on the owner's PC when the session can reach it (owner, 7 Dec 2026). Docs name the files and where they are, never as repo links.
- **Original content only.** Our own setting, map, factions, items and names. Do not copy maps, traders, item names, art or audio from
  any existing extraction shooter.
- Commit style: `feat|fix|docs|chore|test(WP-ID): subject`, with a body that says what was verified. No pull requests unless the owner asks.

## Agent instruction files (standing rule)

`AGENTS.md` is the single source of instructions for every agent. `CLAUDE.md` must always exist, stay blank of instructions, and only
defer to this file with the `@AGENTS.md` import. Never add rules to `CLAUDE.md`.
