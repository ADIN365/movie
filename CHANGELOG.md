# Changelog

## 2026-05-01

### Fixed
- **KMDB schema unwrapping** — `KmdbResultSchema` expected the top-level array
  under `Result`, but the KMDB Open API actually returns it under `Data`. Because
  the field had `.default([])`, zod silently passed empty results through and
  `searchByTitle` always returned 0 hits. As a consequence, `matchKmdbToTmdb`
  produced no matches and every newly-synced movie ended up with
  `kmdb_id = NULL`.
  - `src/lib/kmdb.types.ts` — top-level key `Result` → `Data`
  - `src/lib/kmdb.ts:129` — `parsed.data.Result` → `parsed.data.Data`

### Added
- `scripts/backfill-kmdb.ts` — re-matches movies with `kmdb_id IS NULL` against
  KMDB and updates the row. Supports `--dry-run`. One-shot fill restored
  105/158 historical movies (66%); the remaining 53 are titles KMDB does not
  catalog (adult films, foreign-only releases).
- `scripts/test-kmdb.ts` — small diagnostic that hits KMDB raw + normalized for
  a given title; useful when validating a new API key.

### Configuration
- `~/movie-db/kdb-site/.env.local` is now a symlink to
  `~/.secrets/kdb-site.env` (chmod 600). Centralizes credentials per the
  `.secrets/` policy.
- `KMDB_API_KEY` updated in Cloudflare runtime secrets via `wrangler secret put`.
