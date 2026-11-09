# Retro Board

A retrospective board for the team. Participants write cards in columns. Every change appears for everyone on the board without a page refresh. The full specification is in `.scratch/retro-board/spec.md`.

## Requirements

- Node.js 24 (see `.nvmrc`). The backend runs its TypeScript sources with Node's built-in type stripping. Older versions do not support it.
- npm 11 or later.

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

| Command             | What it does                                                           |
| ------------------- | ---------------------------------------------------------------------- |
| `npm run lint`      | Prettier check of the whole repository, then ESLint in every workspace |
| `npm run format`    | Rewrites files with Prettier                                           |
| `npm run typecheck` | `tsc` in every workspace                                               |
| `npm test`          | Protocol and board store tests (Vitest)                                |
| `npm run test:e2e`  | Playwright test against the full local stack                           |
| `npm run build`     | Production build of the frontend                                       |

`npm run test:e2e` starts the local server and Vite itself. When they already run (for example from `npm run dev`), it reuses them.

## Layout

The repository uses npm workspaces:

- `shared`: the protocol (command schemas, event types, server messages and the codec), the snapshot type, the templates and the size limits. The frontend and the backend both import it.
- `backend`: the board logic, the board store, the message handler and the local WebSocket server.
  - `src/board-logic`: a pure module without network or AWS imports. `applyCommand` applies one command to a board for a participant at a given time. It returns the new board with events, or a rejection with a reason.
  - `src/board-store`: the `BoardStore` interface and its in-memory implementation, with version-checked saves and connection tracking.
  - `src/message-handler`: decodes a command, loads the board, applies the command, saves it with a version check and sends the result through a `Transport`.
  - `src/local-server`: the Node WebSocket transport used by `npm run dev` and the tests.
- `frontend`: the React application (Vite). `e2e/` holds the Playwright test.
- `infra`: reserved for the Terraform module and the deploy scripts. It has no sources or scripts yet, so the root scripts skip it.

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
