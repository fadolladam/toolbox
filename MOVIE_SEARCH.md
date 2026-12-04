# Movie Search

Toolbox now lives at `/Users/fadolla-mini/Developer/vercel-project/toolbox`, with its existing `.git` history and uncommitted changes preserved.

## Preview and checks

```sh
npm ci
npm run build
npm run check
npm run dev
```

Open http://127.0.0.1:4180/moviesearch/index.html. Local preview uses the same Node.js handlers as Vercel. Copy `.env.example` to `.env.local` and configure a TMDB API key for local discovery; credentials must remain outside Git. The CSS is compiled with Tailwind 3, retaining the original HTML/JavaScript stack; no runtime Tailwind CDN is needed. Run the CSS build after changing utility classes in markup or provider scripts. Inter is self-hosted with its OFL license.

## Improvements

- Dark movie browsing layout, responsive desktop sidebar and mobile navigation drawer.
- Two-column poster grids and collapsible filters on phones; larger grids on wider screens.
- Progressive discovery lists, keyboard-operable cards and preserved tab state.
- TV sources initialize on first use, avoiding unnecessary requests on the movie page.
- Provider requests fail after 15 seconds, with visible retry/empty states.
- Movie and TV dialogs have persistent close controls, focus handling and background scroll locking.
- Existing YTS, TMDB and EZTV integrations and the user's proxy/shared UI edits are preserved.

## Verification

`npm run check` covers lazy initialization, navigation state, blocked storage, HTTP failures, explicit abort signals and request deadlines. Browser checks covered widths 320, 390, 768, 1024 and 1440; discovery pagination, search empty/error states, filter reset, keyboard movie details, focus restoration, mobile navigation and TV empty state were exercised with intercepted test responses. Live YTS/TMDB movie data also loaded. Third-party poster hosts can time out; the original poster fallback remains in place.

## Existing workspace state

Before this work, Toolbox had uncommitted changes and deleted HTML entry points for the hub, MailForge and Phone Validator, along with deleted deployment/documentation files. Those unrelated deletions are preserved. Movie Search was rebuilt as requested. No attempt was made to rebuild the other tools.

## Deployment

GitHub `main` is connected to the existing Vercel `toolbox` project. `npm run build` emits an allowlisted static `dist/`; Node.js functions in `api/` handle TMDB discovery and torrent downloads. The legacy PHP URL is rewritten to the Node.js torrent handler; PHP source is not in public output. Torrent metadata downloads are capped at 4 MiB for the Vercel response limit.

`TMDB_API_KEY` is a protected Vercel environment variable for production and preview. Browser scripts contain no key and call the same-origin proxy, which only permits supported TMDB paths and parameters.

The build retains the committed Hub, MailForge and Phone Validator pages. If those pages are absent in this working copy, local builds read the Git snapshot without restoring the deleted source files. Their deletions are not part of the Movie Search release.

Production aliases: https://toolbox-deck.vercel.app and https://toolbox-rose-one.vercel.app. For rollback, restore the previous production deployment `dpl_3EjS1rtZ5VD7qB3CM8XM5Fo5rFdM` in Vercel. No DNS changes are needed.

Publishing checks: `npm run build` and `npm run check` (12 tests), anonymous production browser checks, and verification that the Hub and other tools still load. Third-party provider availability remains outside this app’s control.
