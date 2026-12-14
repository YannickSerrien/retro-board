# Retrospective Board

A retrospective board for the team. Participants write cards in columns. Every change appears for everyone on the board without a page refresh.

## Requirements

- Node.js 24 (see `.nvmrc`). The backend runs its TypeScript sources with Node's built-in type stripping. Older versions do not support it.
- npm 11 or later.
- Terraform 1.17.1 and AWS CLI v2, only to deploy (see Deploy).
- Docker, only to run the DynamoDB store tests.

## Install

```sh
npm install
npx playwright install chromium
```

The second command downloads the browser for the end-to-end test. You only need it to run `npm run test:e2e`.

## Run locally

```sh
npm run dev
```

The command starts two processes:

- The local WebSocket server with an in-memory board store on port 8787. Boards are lost when it stops.
- The Vite dev server on http://localhost:5173. Vite forwards the `/ws` path to the local server. The frontend therefore connects the same way locally and when deployed.

Open http://localhost:5173 and create a board. Open the board URL in a second browser window to see changes arrive live. No AWS access is needed.

## Verify

| Command                    | What it does                                                           |
| -------------------------- | ---------------------------------------------------------------------- |
| `npm run lint`             | Prettier check of the whole repository, then ESLint in every workspace |
| `npm run format`           | Rewrites files with Prettier                                           |
| `npm run typecheck`        | `tsc` in every workspace                                               |
| `npm test`                 | Protocol, Markdown export and in-memory board store tests (Vitest)     |
| `npm run test:integration` | Board store contract tests against DynamoDB Local (see below)          |
| `npm run test:e2e`         | Playwright test against the full local stack                           |
| `npm run build`            | Production build of the frontend                                       |

`npm run test:e2e` starts the local server and Vite itself. When they already run (for example from `npm run dev`), it reuses them.

With Terraform installed, `npm run fmt:check -w infra` checks the Terraform formatting and `npm run validate -w infra` validates the configuration without a backend.

## Layout

The repository uses npm workspaces:

- `shared`: the protocol (command schemas, event types, server messages and the codec), the snapshot type, the templates and the size limits. The frontend and the backend both import it.
- `backend`: the board logic, the board store, the message handler and the local WebSocket server.
  - `src/board-logic`: a pure module without network or AWS imports. `applyCommand` applies one command to a board for a participant at a given time. It returns the new board with events, or a rejection with a reason.
  - `src/board-store`: the `BoardStore` interface with an in-memory and a DynamoDB implementation. Both do version-checked saves, expire boards 30 days after the last save and track connections.
  - `src/message-handler`: decodes a command, loads the board, applies the command, saves it with a version check and sends the result through a `Transport`.
  - `src/local-server`: the Node WebSocket transport used by `npm run dev` and the tests.
  - `src/lambda`: the API Gateway transport and the Lambda entry point. It checks the secret origin header on connect.
- `frontend`: the React application (Vite). `e2e/` holds the Playwright test.
- `infra`: the Terraform root module (`terraform/`), the state bootstrap script, the deploy script and the smoke check (`scripts/`).

## DynamoDB store tests

The board store contract tests also run against DynamoDB Local:

```sh
docker run -d --rm -p 8000:8000 amazon/dynamodb-local:latest
npm run test:integration
```

Set `DYNAMODB_ENDPOINT` when the container is not on `http://localhost:8000`. Each test creates its own table.

## Deploy

The stack runs in one AWS account (eu-west-1) and is reachable only from the allowed IP addresses. The deployment settings live in `infra/deploy.env`, which git ignores. The scripts use the AWS profile from that file and ignore the `AWS_PROFILE` variable of the shell, so a shell that points at another account cannot deploy there by accident.

1. Install Terraform 1.17.1 from https://developer.hashicorp.com/terraform/install, or with `tfenv install 1.17.1`. The version is pinned in `infra/terraform/versions.tf`.
2. Install AWS CLI v2 and log in with the profile of the target account, for example `aws sso login --profile <profile>`. The profile must exist in your AWS configuration.
3. Copy `infra/deploy.env.example` to `infra/deploy.env`. Set the AWS profile, the owner tag and the allowed IP addresses.
4. Create the state bucket once per account: `npm run infra:bootstrap`. The bucket is named `retro-board-tfstate-<account ID>`. The command is safe to repeat.
5. Deploy: `npm run deploy`. The command builds the frontend and the Lambda bundle, runs `terraform apply` (it asks for confirmation), uploads the frontend with `index.html` marked no-cache and invalidates the index page.
6. Check the deployed stack from an allowed address: `npm run smoke`. The check confirms that the site returns 200, that a board can be created and joined through CloudFront, and that API Gateway rejects a direct connection without the secret header.

To change the allowed addresses, edit `TF_VAR_allowed_ip_addresses` in `infra/deploy.env` and deploy again.

## Adding a command or an event

Each command and each event lives in its own file. Every registry is typed so that TypeScript reports a missing entry.

To add a command:

1. Add a zod schema in `shared/src/protocol/commands/<name>.ts`, and add it to the list in `shared/src/protocol/commands.ts`.
2. Add a handler of type `BoardCommandHandler<'<name>'>` in `backend/src/board-logic/commands/<name>.ts`, and register it in `backend/src/board-logic/applyCommand.ts`.
3. Add protocol tests in a new file `backend/test/protocol/<feature>.test.ts`. Use `useProtocolServer()` and the helpers from `harness.ts`.

To add an event:

1. Add its type in `shared/src/protocol/events/<name>.ts`, and add it to the union in `shared/src/protocol/events.ts`.
2. Add a reducer of type `EventReducer<'<name>'>` in `frontend/src/board/events/<name>.ts`, and register it in `frontend/src/board/events/applyEvent.ts`.

A new rejection reason goes into `RejectionReason` in `shared/src/protocol/serverMessages.ts` and needs a message in `frontend/src/rejectionMessages.ts`.

## Testing approach

Tests drive the system through public boundaries only:

- Protocol tests start the local server with the in-memory store, connect real WebSocket clients and check what every client receives. They never call the board logic directly.
- The board store contract tests run one suite against every store implementation.
- One Playwright test covers the main flow in two browser contexts.
- The Lambda adapter, CloudFront routing, the WAF and the secret header check have no separate tests. The smoke check covers them.
