# Agent Guide: ai-ngx

`@wawjs/ai-ngx` holds the Angular components of the IT Kamianets AI Framework (AI ITKP): connect, projects
and sessions, chat. They show what the agent holds and send what the user does; **no logic of their own
that the agent's terminal could not also do**. Add features to the agent (`ai-core`, the CLI) first.

Status: 0.1.2 (0.1.2: `<ai-projects [model]>` for the model new sessions run on; 0.1.1: `aiConnectedGuard` injects before awaiting; space before the agent name in `<ai-projects>`). Moved from `ai-constructor-app` (its connect, projects and session pages). Projects now come
from the agent (`ai-api-schema` 0.2), not from Firestore.

## Layout

| Path | Contents |
|---|---|
| `projects/ai-ngx/public-api.ts` | The public API. |
| `projects/ai-ngx/src/lib/agent-store.ts` | `AiAgentStore`, `provideAiAgent`, `aiConnectedGuard`. |
| `projects/ai-ngx/src/lib/{connect,projects,chat}/` | The components. |
| `projects/ai-ngx/src/lib/shared.scss` | `ai-*` helper classes, used by every component (`@use '../shared'`). |
| `projects/ai-ngx/src/lib/i18n.ts` | `AI_NGX_UA`: Ukrainian for every string. |
| `projects/ai-ngx/{AI,BREAKING}.md` | Shipped with the package. |
| `test/package.test.mjs` | Checks the built package in Node. |
| `.changeset/`, `scripts/release.mjs`, `.github/` | The release from pull requests. |

## Rules

- Angular 22 like ngx-default: standalone components, signals, Signal Forms, native control flow,
  `inject()`. Use `@wawjs/ngx-ui` (`wbutton`, `winput`, `ConfirmService`) and `@wawjs/ngx-translate`.
- No Tailwind classes in templates (the host does not scan `node_modules`); style with the component SCSS
  and the ngx-default theme tokens (`var(--c-...)`, with fallbacks).
- No router links inside components: they emit outputs (`open`, `continue`) and the app navigates.
- English source strings; every new string gets its Ukrainian in `i18n.ts` (the test checks templates).
- The token stays on the device (`AiAgentStore` uses local storage) and goes only to the agent.
- WCAG AA in both themes, keyboard access, 44px targets, phone width.

## Commands and releases

- `npm test`: production build, then `node --test`. CI runs it on every push and pull request.
- Releases come only from pull requests, the way `WebArtWork/ngx-packages` does it (see `CONTRIBUTING.md`). Each
  change that ships adds a changeset (`.changeset/<topic>.md`, `'@wawjs/ai-ngx': patch|minor`, one or two sentences
  for app developers). The owner merges; the Release workflow then opens "chore(release): publish", and merging that
  one publishes `dist/ai-ngx` with `scripts/release.mjs` (npm trusted publishing over OIDC, provenance, no npm token),
  tags `@wawjs/ai-ngx@<version>` and creates the GitHub release. Agents open pull requests and never merge, tag,
  publish or create a release by hand. The trusted publisher on npmjs.com is `IT-Kamianets/ai-ngx` with `release.yml`.
- CI also checks for a changeset, runs `node scripts/release.mjs --dry-run`, and publishes a pkg.pr.new preview.
  `npm run release:dry-run` shows what would ship.
- Package files: `README.md`, `AI.md` (for coding agents) and `BREAKING.md` live in `projects/ai-ngx` and ship; write
  no `CHANGELOG.md` by hand after 22.0.0, Changesets writes it. A change to `README.md` or `AI.md` is a patch.
- Dependencies: `@wawjs/ai-client`, `@wawjs/ngx-translate` and `@wawjs/ngx-ui` are `dependencies` at exact versions (owner decision 2026-12-20, never `^`, `~` or `||`)
  (`allowedNonPeerDependencies: ["^@wawjs/"]` in `angular.json`); Angular peers use `^22.0.0`, never `>=`.
- Version: the major follows the Angular major, because the package is used by Angular only (owner decision
  2026-12-16): `22.x.y` supports Angular 22 (peers `^22.0.0`). 22.0.0 is the exception: its version was set by hand
  (a major from 0.1.2 would be 1.0.0), its `CHANGELOG.md` entry was written by hand, and merging that pull request
  publishes it directly (no changeset, so the Release workflow goes straight to `scripts/release.mjs`). After
  that, every change is a changeset and a patch or minor.

## Writing and commits

- Never use the em dash in any text: code, comments, docs or commit messages.
- Commit messages carry no Co-Authored-By or other AI attribution.

## Traps

- On Windows, build from a path with an uppercase drive letter (`C:\...`, as PowerShell gives it). From
  `c:\...` the library builder emits the declarations but then cannot find `public-api.d.ts`
  (`UNRESOLVED_ENTRY`). CI on Linux is not affected.
- A new `@wawjs/*` dependency needs `allowedNonPeerDependencies` (`^@wawjs/`) in `angular.json`, or the library
  builder refuses it. Any other dependency must be a peer or be listed there on purpose.
