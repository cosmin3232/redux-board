# Project Management Board

A React and TypeScript workspace for tracking tasks, organizing teams, and seeing how projects are progressing. It showcases how **Redux Toolkit, RTK Query, and IndexedDB** work together when a single change affects several related records.

## Demo sign-in

- **Username** `admin`
- **Password** `admin`

The demo account gives you full access to the browser-based workspace, including Activity and delete actions.

## What you can do

- **Run a project board** with drag-and-drop between To Do, In Progress, In Review, and Done. Switch between Board, List, and Analytics for the same project.
- **Work with tasks** in a side panel. Edit details, assign an owner, add tags, and inspect subtasks. Use the card menu to copy tasks or move them between projects.
- **Manage your workspace** from the Projects and Users views. Create projects and teams, edit user profiles inline, and manage team and project memberships.
- **Track progress** with date-filtered overview metrics, a project progress list, and a task-status chart for each project.
- **Set your preferences** for light or dark mode, date locale, and the sidebar’s default state. The demo admin role also exposes recent activity and delete actions.

## Run locally

Use Node.js 24.15+ on the 24.x line and npm. Run these commands from the directory containing this README.

```sh
npm ci
npm run dev
```

Open the URL Vite prints and sign in with the [demo account](#demo-sign-in). A fresh browser database is seeded with demo records.

### Sign in through an API

To sign in with server credentials, configure the companion NestJS app’s starter account and run it on port 3000. In development, Vite forwards `/api` requests to that port.

You can also point the frontend at any API that implements this contract. The sign-in request sends `{"identifier":"…","password":"…"}` as JSON to `POST /auth/login` under the API base URL. A successful response contains `{"accessToken":"…"}`. The client stores that token in localStorage and adds it to authenticated HTTP requests as a bearer token.

Set either option in `.env.local` as needed, then restart Vite.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | Base URL for the sign-in API and authenticated HTTP requests |
| `VITE_DEMO_USER_TYPE` | `user` | Set to `admin` to preview Activity and delete actions. This browser-side demo role is independent of the authenticated account. |

Workspace data and activity history live in IndexedDB and stay in the current browser profile. The demo admin signs in locally and has no API bearer token.

## How state flows

1. **Load.** RTK Query reads workspace records from IndexedDB and dispatches them to the task, project, team, and user slices. Query hooks expose loading and error state.
2. **Read.** Redux entity adapters store records by ID. Selectors resolve relationships and derive board columns, project totals, and overview metrics for the UI.
3. **Write.** Mutations call services that commit changes and reconcile relationships in a Dexie transaction. A shared Redux action then updates the affected slices together. For example, reassigning a task updates its owner and both users’ assigned-task lists.

| Directory | What to look for |
| --- | --- |
| [`src/app/`](src/app/) | Store, routing, session, and providers |
| [`src/domain/`](src/domain/) | Entity types, commands, and rules |
| [`src/features/`](src/features/) | Views and feature-specific slices, adapters, selectors, and endpoints |
| [`src/infrastructure/`](src/infrastructure/) | API client, services, IndexedDB persistence, and demo data |
| [`src/shared/`](src/shared/) | Reusable components, shadcn/ui primitives, hooks, and utilities |

## Stack

React, TypeScript, and Vite · Redux Toolkit, RTK Query, and Reselect · React Router · Dexie and IndexedDB · shadcn/ui and Tailwind CSS · dnd-kit · TanStack Table · React Hook Form and Zod · Recharts

## Checks and deployment

```sh
npm test         # Run Vitest tests with fake-indexeddb
npm run lint     # Check source with Oxlint
npm run build    # Type-check and build to dist/
npm run preview  # Preview the production build locally
```

Deploy `dist/` to a static host with a fallback to `index.html` for routes such as `/projects/:projectId`. Route `/api` separately to your sign-in server, or set `VITE_API_BASE_URL` before building to use a hosted API.
