# glanced-web

Desktop web UI for [Glanced](https://github.com/icco/glanced) cards at <https://glanced.timeclimbers.com>. It reads and changes cards through [glanced-api](https://github.com/icco/glanced-api), which also serves the sign-in and account pages on the same host.

## Run locally

```sh
export NODE_AUTH_TOKEN="$(gh auth token)"
printf '%s\n' '//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}' >> ~/.npmrc
pnpm install --frozen-lockfile
node e2e/mock-api.ts &
GLANCED_API_URL=http://127.0.0.1:18081 pnpm dev
```

The mock API in `e2e/mock-api.ts` keeps cards in memory and accepts any session token. Sign-in pages live in glanced-api, so set a `glanced_session` cookie with any value on `localhost:8080` to see the board. To point at a real glanced-api instead, set `GLANCED_API_URL` to its base URL and sign in there.

| Variable          | Purpose                                     |
| ----------------- | ------------------------------------------- |
| `GLANCED_API_URL` | glanced-api base URL (required)             |
| `PORT`            | Server port for `pnpm start` (default 8080) |
| `MOCK_API_PORT`   | Mock API port (default 18081)               |

## Commands

| Command           | Purpose                                                       |
| ----------------- | ------------------------------------------------------------- |
| `pnpm dev`        | Development server on port 8080                               |
| `pnpm check`      | ESLint, strict type checking, and formatting checks           |
| `pnpm lint:fix`   | Fix lint and import order                                     |
| `pnpm format`     | Format files and sort Tailwind classes                        |
| `pnpm test`       | Unit tests                                                    |
| `pnpm test:e2e`   | Playwright tests against a production build and the mock API  |
| `pnpm build`      | Production build with standalone output                       |
| `pnpm start`      | Local production server (`PORT`, default 8080)                |
| `pnpm test:smoke` | Start production server and check routes and security headers |

Run `pnpm exec playwright install chromium` once before `pnpm test:e2e`.

## Docker

```sh
export NODE_AUTH_TOKEN="$(gh auth token)"
docker build --secret id=npm_token,env=NODE_AUTH_TOKEN -t glanced-web .
docker run --rm -p 8080:8080 -e GLANCED_API_URL=http://host.docker.internal:18081 glanced-web
```

## GitHub Packages

The committed `.npmrc` sends only the `@icco` scope to GitHub Packages. The token line belongs in `~/.npmrc`, because a committed one overrides Dependabot's own sign-in. Locally, use a GitHub token with `read:packages`. Never commit the token.

Actions use `GITHUB_TOKEN`, so this repository needs **Read** Actions access in the `@icco/react-common` package settings. Dependabot uses the same access and needs no secret.
