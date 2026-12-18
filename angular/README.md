# Angular project board

Run the Angular frontend from this directory with Node.js 24.15 or newer on the 24.x line.

```sh
npm ci
npm start
```

Open http://localhost:4200. Enter `admin` for both the username and password to use the seeded demo. For an API account, run the companion NestJS backend on port 3000. The development server proxies `/api/**` there. Configure the API base URL and optional browser-side demo role in `src/environment.ts`.

The overview, project boards, users, teams, activity and settings mirror the React workspace. Angular reactive forms handle editing. NGXS actions commit changes through Dexie transactions, and a live query updates the store after commits across browser tabs. Board records and preferences are stored per browser origin. React and Angular on different development ports each get their own demo data.

```sh
npm test
npm run build
```

Deploy `dist/board/browser/` with an `index.html` fallback for Angular routes. Route `/api` to the backend for API sign-in.
