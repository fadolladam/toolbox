# Toolbox Vercel

Three responsive browser tools hosted on Vercel:

- **[MailForge](https://toolbox-deck.vercel.app/mailforge/)** — generate sample email records, copy text, and export Excel files. It does not create email accounts.
- **[Phone Validator](https://toolbox-deck.vercel.app/phone-validator/)** — clean phone lists, inspect known country/carrier prefixes, filter, and export CSV. Checks are heuristic and do not verify active numbers or current carrier ownership.
- **[Movie Search](https://toolbox-deck.vercel.app/moviesearch/)** — browse movies and TV releases with YTS, EZTV and TMDB.

Local folder: `Developer/vercel-project/toolbox-vercel`. The GitHub repository and Vercel project retain their existing `toolbox` names so public URLs and integrations remain stable.

## Development

Node.js 22+ (production uses Node 26). No database.

```sh
npm ci
cp .env.example .env.local
# Set TMDB_API_KEY in .env.local for movie discovery.
npm run build
npm run check
npm run dev
```

Open http://127.0.0.1:4180/. Local preview serves `dist/`; rebuild after source changes. MailForge and Phone Validator process data in the browser. Excel export loads the existing SheetJS 0.20.0 library on demand; it requires a connection to its CDN. Both tools render user content as text and handle invalid input inline.

## Structure

- `index.html`: responsive tool hub.
- `mailforge/`: sample generation core and UI.
- `phone-validator/`: prefix analysis core and responsive result UI.
- `moviesearch/`: movie and TV browser, with its existing Tailwind 3 utilities compiled at build time.
- `shared/`: suite styles, navigation assets and the licensed, self-hosted Inter font.
- `api/`: Node.js handlers for TMDB requests and validated torrent metadata downloads.
- `scripts/`: allowlisted static build and local server.
- `tests/`: browser-tool logic, navigation state and backend boundary checks.

## Publishing and rollback

Pushing `main` to `fadolladam/toolbox` triggers the existing Vercel `toolbox` project. `vercel.json` builds static output into `dist/` and deploys the Node.js API handlers. `TMDB_API_KEY` is a protected production/preview environment variable. Keep `.env.local` outside Git.

The old PHP proxy and Docker files are removed. The legacy `/moviesearch/torrent_proxy.php` URL remains a rewrite to the Node handler for old links. Current browser requests use `/api/torrent`. Static builds read current source directly and never resurrect missing files from Git history.

To roll back this release, restore deployment `dpl_GfeKLZG1ws8Nrh8a7dyB3Vy4uQys` in Vercel. No DNS changes are needed. See `MOVIE_SEARCH.md` for source behavior and provider limits.
