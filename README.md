# vibejs.org

The website and documentation of [vibe.js](https://github.com/vibejs/vibejs), built with vibe.js itself: `.vibe` components, the vibe.js router and a static build.

vibe.js: npm scope `@usevibejs`, CLI `vibejs` (never `vibe`). Not monday.com Vibe (`@vibe/*`), not the `@vibe.js/*` packages (a different project), not the npm packages `vibejs` or `vibe.js`.

## Layout

| Path            | What it holds                                                                                |
| --------------- | -------------------------------------------------------------------------------------------- |
| `ui/src/`       | The site: the home page, the docs reader and their components.                               |
| `content/`      | The docs pages as Markdown, with `pages.json` (titles and the sidebar). Served under `/v0/`. |
| `build/`        | Build-time tooling: the Markdown renderer and the `.vibe` grammars of the VS Code extension. |
| `scripts/`      | `sync-docs.ts` regenerates `content/` from a vibejs checkout; `prerender.ts` writes HTML.    |
| `ui/public/v0/` | `llms.txt` and `llms-full.txt`.                                                              |

Docs pages are rendered and highlighted at build time. Every address in `sitemap.xml` is an HTML file with its own title, description and canonical address, and docs and error pages hold their full text, so they read without JavaScript. In the browser the app draws the same page again and takes over. The search index is a separate file that loads when search first opens. Error codes keep the URLs that released packages print: `https://vibejs.org/v0/errors/VIBE####`.

## Commands

| Command                            | What it does                                                   |
| ---------------------------------- | -------------------------------------------------------------- |
| `pnpm dev`                         | Serves the site with hot reload.                               |
| `pnpm check`                       | Type-checks (templates included), lints, format-checks, tests. |
| `pnpm build`                       | Builds the static site into `ui/dist`.                         |
| `pnpm preview`                     | Serves the built site.                                         |
| `pnpm sync-docs <vibejs checkout>` | Regenerates `content/` and `llms*.txt` from a built checkout.  |

Requires Node.js `^24.15.0 || >=26` and pnpm.

## Deploying

The build is a folder of static files, `ui/dist`. The host must serve `/v0/ecosystem` from `v0/ecosystem.html`, answer unknown paths with status 404 and the nearest `404.html`, and follow `_redirects`. Both hosts below do.

- **Cloudflare Workers:** `.github/workflows/deploy.yml` checks, builds and deploys every push to `main` with `wrangler.jsonc`. By hand: `pnpm build`, then `pnpm exec wrangler deploy`.
- **Cloudflare Pages:** build command `pnpm build`, output directory `ui/dist`.

The workflow needs one repository secret, `CLOUDFLARE_API_TOKEN`; without it the run fails before it builds anything. Create the token in the Cloudflare dashboard with these permissions:

| Scope   | Permission       | Access | Limit it to                      |
| ------- | ---------------- | ------ | -------------------------------- |
| Account | Workers Scripts  | Edit   | the account that owns the Worker |
| Account | Account Settings | Read   | the same account                 |
| Zone    | Workers Routes   | Edit   | the zone `vibejs.org`            |

No account id is needed: wrangler uses the only account the token can see. If the token can see more than one, add `account_id` to `wrangler.jsonc`.

## License

MIT
