# Changelog

## 22.0.1

### Patch Changes

- [#4](https://github.com/IT-Kamianets/ai-ngx/pull/4) [`c5952b4`](https://github.com/IT-Kamianets/ai-ngx/commit/c5952b4442299c4777ce463a1ec05f52f215d536) Thanks [@CrackerakiUA](https://github.com/CrackerakiUA)! - Dependencies are pinned to exact versions (`@wawjs/ai-client` 0.1.1, `@wawjs/ngx-ui` and `@wawjs/ngx-translate` 22.0.17, `tslib` 2.9.1). Angular stays a peer range.

## 22.0.0

### Major Changes

- The version now follows the Angular major: `22.0.0` supports Angular 22 (Angular peers `^22.0.0`). Install
  `@wawjs/ai-ngx@^22.0.0`; a `^0.1.2` range does not match it. See `BREAKING.md`.
- `@wawjs/ai-client`, `@wawjs/ngx-translate` and `@wawjs/ngx-ui` are dependencies now, installed with the package.
- The package ships `AI.md` for coding agents and `BREAKING.md`.
- Releases come from pull requests with Changesets and npm trusted publishing (with provenance).
