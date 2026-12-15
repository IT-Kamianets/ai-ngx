# AI usage guide for @wawjs/ai-ngx

Context for Codex, Claude Code, Cursor and other coding agents in an Angular 22 project that depends on
`@wawjs/ai-ngx`.

## What it is

Angular components of the IT Kamianets AI Framework: connect to an agent, browse its projects and sessions, and
chat with it (streamed replies, tool calls, approvals, stop). The agent holds the data and the logic; the components
only show it and send what the user does. They talk to the agent through `@wawjs/ai-client`. Installing
`@wawjs/ai-ngx` also installs `@wawjs/ai-client`, `@wawjs/ngx-ui` and `@wawjs/ngx-translate`.

## Agent instructions

Copy these notes into the project's `AGENTS.md` or `CLAUDE.md`:

```md
- This Angular 22 project uses `@wawjs/ai-ngx` for the pages that talk to an AI agent: `<ai-connect>`,
  `<ai-projects>` and `<ai-chat>`. Import from `@wawjs/ai-ngx`; they are standalone components.
- Register the connection once in `app.config.ts`: `provideAiAgent({ storageKey: '<app id>', defaultUrl?, connectPath? })`.
  `AiAgentStore` then holds the saved connection (this device's `localStorage` only), `client()`, `info()`,
  `connect()`, `resume()`, `disconnect()` and `forget()`.
- Guard every route that talks to the agent with `aiConnectedGuard`. A reload resumes the saved connection;
  without one it redirects to `connectPath?next=<url>` (default `/connect`).
- `<ai-connect (connected) (continue) [tokenRequired]>`: address (http(s) or a site path such as `/agents/my-agent`)
  and token. `<ai-projects [client] [agentName] [sessionPath] [model] (open)>`: projects and sessions, `open`
  emits the session id; `reload()` refreshes it. `<ai-chat [client] [sessionId] [agentName] (loaded) (turnEnded)>`:
  one session.
- Components never navigate: handle `open` and `continue` and call the router yourself.
- Pass `agent.client()!` from `AiAgentStore` as `[client]`. Do not build an `AgentClient` per component.
- Strings are English in the source. Add `AI_NGX_UA` to the Ukrainian dictionary of `@wawjs/ngx-translate`:
  `translations: { ua: { ...AI_NGX_UA, ...ua } }`.
- Never send the agent token anywhere but to the agent, and never log it.
- The package major is intended to follow the Angular major; it is `0.x` today.
```

## Public API

- `provideAiAgent(config)`, `AI_AGENT_CONFIG`, `AiAgentConfig`, `AiAgentStore`, `aiConnectedGuard`.
- `AiConnectComponent` (`ai-connect`), `AiProjectsComponent` (`ai-projects`), `AiChatComponent` (`ai-chat`).
- `isAgentAddress(value)`: accepts http(s) addresses and site paths, refuses `//host` and bare `host:port`.
- `groupSessions(projects, sessions)` and `ProjectGroup`: projects sorted by name with newest sessions first, and
  the sessions of unknown projects kept as unsorted. `PROJECT_NAME_MAX` is 120.
- `AI_NGX_UA`: Ukrainian for every string the components show.

## Styling and host app

- The components use the `ngx-default` theme tokens (`var(--c-...)`, with fallbacks), `wbutton`, `winput` and
  `ConfirmService` of `@wawjs/ngx-ui`, and the Material Symbols icon font. No Tailwind classes are used, so the
  host does not need to scan `node_modules`.
- Targets are 44px and the colors meet WCAG AA in both themes.

## Traps

- `@wawjs/ai-client` is a normal dependency now, so there is no need to install it next to this package. A host
  that imports `@wawjs/ai-client` itself keeps one copy as long as its range matches (`^0.1.1`).
- The saved connection survives only where `localStorage` works; in blocked storage the app works for the run.
- `aiConnectedGuard` injects before its first `await`; copy that rule into any guard of your own that reads
  `AiAgentStore`.
- Components are standalone: add them to `imports`, not to a module.
