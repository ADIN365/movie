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

## 2026-10-01 — 워커를 운영 종료 안내(410)로 교체
- Supabase 가 소멸했는데 옛 워커가 200 으로 빈 껍데기 페이지를 계속 내보내고 있었다. 같은 이름 `kdb-site` 에 `retired-worker/` 를 배포했다: 모든 경로 410 + noindex 안내 한 장, robots.txt 만 200.
- 되돌리기: `npx wrangler rollback 65556aeb-4c7a-47a2-9172-7d4517b69439 --name kdb-site` (교체 전 버전). 새 버전 `83b29668-b850-4e81-8616-3e7fc34307a5`.
- 배포: `cd retired-worker && set -a && . ~/.secrets/cloudflare.env && set +a && npx wrangler deploy`.
