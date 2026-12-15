# Changesets

Every pull request that changes what ships (`projects/ai-ngx/src/`, `public-api.ts`, `package.json`, `README.md`,
`AI.md`, `BREAKING.md`, `angular.json`, `LICENSE`) adds a changeset: a file `.changeset/<topic>.md` with the package,
`patch` (fix) or `minor` (feature), and one or two sentences for the developers of apps that use `@wawjs/ai-ngx`.
The Release workflow collects them into the pull request "chore(release): publish"; merging that pull request
publishes to npm. See `CONTRIBUTING.md`.
