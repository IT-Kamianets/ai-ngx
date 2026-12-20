# Contributing

## Local setup

Node.js 24 or newer:

```shell
npm install
npm run build     # the library into dist/ai-ngx
npm test          # build, then check the built package in Node
```

On Windows build from a path with an uppercase drive letter (`C:\...`), see `AGENTS.md`.

## From pull request to release

Every change reaches npm the same way, as in the framework packages (`WebArtWork/ngx-packages`). Developers of apps
find each change in `CHANGELOG.md` and in its GitHub release, with a link to the pull request.

1. **Branch** from `master` (`fix/<topic>`, `feat/<topic>`, `docs/<topic>`, `chore/<topic>`).
2. **Change and test:** `npm test`. Try the change in an app with the pkg.pr.new preview build (step 5).
3. **Add a changeset:** `npm run changeset`, pick `patch` (fix) or `minor` (feature), write one or two sentences for
   app developers, and commit the file in `.changeset/` with the change. Without a terminal, write it by hand as
   `.changeset/<topic>.md`:

   ```md
   ---
   '@wawjs/ai-ngx': patch
   ---

   `<ai-chat>` keeps the queued message when the connection drops.
   ```

   `projects/ai-ngx/src/`, `public-api.ts`, `package.json`, `README.md`, `AI.md`, `BREAKING.md`, `angular.json` and
   `LICENSE` ship in the package, so a change to them needs a changeset. A change that ships nothing for apps (a
   dev dependency, a script) gets an empty one: `npx changeset --empty`. CI, tests and repository docs need none.
4. **Open the pull request** and fill in the template. The title is a conventional commit (`fix: ...`).
5. **CI** builds, runs the tests, checks that a changeset is there and shows it in the run summary, and lists the
   files the release would publish. pkg.pr.new publishes a preview build an app can install before the release.
6. **Review and merge** (squash). The changesets wait on `master`.
7. **Release pull request.** The Release workflow opens or updates "chore(release): publish": it bumps the version
   and writes `CHANGELOG.md`, every entry with its pull request link and author.
8. **Release.** Merging the release pull request publishes `dist/ai-ngx` to npm (`scripts/release.mjs`: trusted
   publishing over OIDC with provenance, no npm token in the repository), tags `@wawjs/ai-ngx@<version>` and creates
   the GitHub release.

Nobody publishes, tags or creates a GitHub release by hand. `npm run release:dry-run` shows what would ship.

## Dependencies

- Our own packages (`@wawjs/ai-client`, `@wawjs/ngx-ui`, `@wawjs/ngx-translate`) are `dependencies` of the library
  at an exact version (owner decision 2026-12-20: never `^`, `~` or `||`; `.npmrc` has `save-exact=true`), listed in
  `allowedNonPeerDependencies` (`^@wawjs/`) in `angular.json`. A lower package is released first and npm must serve it
  before a pull request raises its exact version here.
- Angular packages, `@angular/cdk` and `rxjs` are `peerDependencies` with a caret range of the Angular major, never
  `>=`.
