---
'@wawjs/ai-ngx': patch
---

Installing `@wawjs/ai-ngx` now brings `@wawjs/ai-client`, `@wawjs/ngx-ui` and `@wawjs/ngx-translate` automatically (they are `dependencies`, no longer peers), and the Angular peer ranges are bounded to `^22.0.0` instead of `>=22.0.0`. The package ships `AI.md` for coding agents and `BREAKING.md`. Releases now come from pull requests with Changesets.
