# glanced-web

Desktop web UI for [Glanced](https://github.com/icco/glanced) cards at <https://glanced.timeclimbers.com>. It reads and changes cards through [glanced-api](https://github.com/icco/glanced-api), which also serves sign-in and account pages on the same host.

```sh
export NODE_AUTH_TOKEN="$(gh auth token)"
pnpm install --frozen-lockfile
pnpm dev
```

## Commands

| Command           | Purpose                                                       |
| ----------------- | ------------------------------------------------------------- |
| `pnpm dev`        | Development server on port 8080                               |
| `pnpm check`      | ESLint, strict type checking, and formatting checks           |
| `pnpm lint:fix`   | Fix lint and import order                                     |
| `pnpm format`     | Format files and sort Tailwind classes                        |
| `pnpm build`      | Production build with standalone output                       |
| `pnpm start`      | Local production server (`PORT`, default 8080)                |
| `pnpm test:smoke` | Start production server and check routes and security headers |

## GitHub Packages

The committed `.npmrc` sends only the `@icco` scope to GitHub Packages and reads credentials from `NODE_AUTH_TOKEN`. Locally, use a GitHub token with `read:packages`. Never commit the token.

Actions use `GITHUB_TOKEN`, so this repository needs **Read** Actions access in the `@icco/react-common` package settings. Dependabot needs a `GH_PACKAGES_TOKEN` secret with `read:packages`.

Docker installs read the token from a BuildKit secret:

```sh
export NODE_AUTH_TOKEN="$(gh auth token)"
docker build --secret id=npm_token,env=NODE_AUTH_TOKEN -t glanced-web .
```
