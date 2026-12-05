# @wawjs/ai-ngx

Angular components of the [IT Kamianets AI Framework](https://ai.itkamianets.com) (AI ITKP) on
[`@wawjs/ai-client`](https://github.com/IT-Kamianets/ai-client): connect to an agent, browse its projects and
sessions, and chat with it (streamed replies, tool calls, approvals, stop). The agent holds the data and the
logic; these components only show it.

> Status: **0.1.1**, for `ai-api-schema` 0.2 and Angular 22. Built for apps on
> [ngx-default](https://github.com/IT-Kamianets/ngx-default) (`@wawjs/ngx-ui`, `@wawjs/ngx-translate`, theme
> tokens, the Material Symbols icon font).

## Install

```bash
npm install @wawjs/ai-ngx @wawjs/ai-client
```

## Use

```ts
// app.config.ts
import { provideAiAgent, AI_NGX_UA } from '@wawjs/ai-ngx';

providers: [
	provideAiAgent({ storageKey: 'my-app', defaultUrl: 'http://127.0.0.1:53011' }),
	provideTranslate({ translations: { ua: { ...AI_NGX_UA, ...ua }, en: {} } }),
];

// routes: guard the pages that talk to the agent
{ path: 'projects', canActivate: [aiConnectedGuard], loadComponent: ... }
```

```html
<ai-connect (connected)="router.navigate(['/projects'])" (continue)="router.navigate(['/projects'])">
	Start the agent with <code>my-agent --serve</code>.
</ai-connect>

<ai-projects [client]="agent.client()!" [agentName]="agent.info()?.agent?.name ?? ''" (open)="router.navigate(['/session', $event])" />

<ai-chat [client]="agent.client()!" [sessionId]="id()" [agentName]="name" (loaded)="title.set($event.title ?? '')" />
```

| Piece | What it does |
|---|---|
| `provideAiAgent({ storageKey, defaultUrl?, connectPath? })`, `AiAgentStore` | The saved connection (this device's storage only), `client()`, `info()`, `connect()`, `resume()`, `disconnect()`, `forget()`. |
| `aiConnectedGuard` | Lets a page open once the agent answered; a reload resumes the saved connection, otherwise it goes to `connectPath?next=...`. |
| `<ai-connect>` | Address (http(s) or a site path such as `/agents/my-agent`) and token, then the agent card with model and tools. Inputs: `tokenRequired`. Outputs: `connected`, `continue`. Content: a hint on how to start the agent. |
| `<ai-projects>` | Projects and sessions from the agent: create, rename, delete (sessions stay), new session, move, delete a session. Inputs: `client`, `agentName`, `sessionPath`, `model` (new sessions run on it; empty for the agent's default). Output: `open` (session id). Method: `reload()`. |
| `<ai-chat>` | One session: transcript, streaming, tool calls, approvals (Deny, Always for this session, Approve), Stop or Esc, queued message. Inputs: `client`, `sessionId`, `agentName`. Outputs: `loaded` (the session), `turnEnded`. |
| `AI_NGX_UA` | Ukrainian for every string the components show. |

## License

MIT

## Development

This repository is the workspace of the package: `projects/ai-ngx/` holds the library. `npm test` builds it
(`@angular/build:library`, strict templates) and checks the built package with `node --test`.
Release: bump `projects/ai-ngx/package.json`, `npm test`, then publish `dist/ai-ngx`.
