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
| `test/package.test.mjs` | Checks the built package in Node. |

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

- `npm test`: production build, then `node --test`. CI runs it on every push.
- Published to npm as `@wawjs/ai-ngx` from `dist/ai-ngx` when the owner asks for a release; no tags or
  GitHub releases. `@wawjs/ai-client` is a peer dependency.

## Writing and commits

- Never use the em dash in any text: code, comments, docs or commit messages.
- Commit messages carry no Co-Authored-By or other AI attribution.

## Traps

- On Windows, build from a path with an uppercase drive letter (`C:\...`, as PowerShell gives it). From
  `c:\...` the library builder emits the declarations but then cannot find `public-api.d.ts`
  (`UNRESOLVED_ENTRY`). CI on Linux is not affected.
- `@wawjs/ai-client` must stay a peer dependency: the library builder refuses other dependencies.
