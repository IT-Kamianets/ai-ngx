# Breaking changes

Each major version (the Angular major) lists here what apps must change.

## 22.0.0

The version now follows the Angular major: `22.x.y` supports Angular 22. It was `0.1.2`, so a version range written
for 0.x (`^0.1.2`) does not match it; install `@wawjs/ai-ngx@^22.0.0`.

- The Angular peers are `^22.0.0` (they were `>=22.0.0`). Angular 21 and older are not supported.
- `@wawjs/ai-client`, `@wawjs/ngx-translate` and `@wawjs/ngx-ui` are now `dependencies` (they were peers), so npm
  installs them with `@wawjs/ai-ngx`. An app that already lists them keeps one copy as long as the major matches.

The next breaking change waits for the next Angular major and is listed here with the steps.
