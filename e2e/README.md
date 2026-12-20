# TrailGuard end-to-end tests

Browser tests that drive the real React app against the real Express API.

## Run

```bash
cd e2e
npm install        # first time only (installs playwright-core)
npm test           # all suites
npm test -- journal   # only suites whose name contains "journal"
```

Needs Microsoft Edge (always installed on Windows). To use Google Chrome
instead: `set E2E_BROWSER=chrome` (PowerShell: `$env:E2E_BROWSER="chrome"`).

## What it does

1. Starts the API from `server/app.js` on port **5055**, connected to the
   **`trailguard_test`** database (it refuses to run on any other database).
2. Starts the client with Vite on port **5199**, pointed at that API.
3. Runs the suites in `suites/`, then stops both servers and **deletes the
   `trailguard_test` database**.

It never uses the production database, never changes `server/.env` or
`client/.env`, and does not touch your normal dev servers on 5000 / 5173.
Ports 5055 and 5199 must be free.

Screenshots are saved in `e2e/artifacts/` (a `fail.png` is saved when a suite
crashes).

## Suites

| Suite | What it checks |
|---|---|
| `ui-flow` | Register, login, trips, packing checklist, weather notes, edit/delete, 404, logout |
| `auth-redirects` | Login/register redirects, auto-login after register, guest and protected routes (mocked API) |
| `theme` | Light / Dark on every page, saved after reload, mobile menu (mocked API) |
| `contacts` | Emergency Contacts: add, edit, delete, validation, duplicates, error states, responsive |
| `journal` | Trip Journal: add, edit, delete, validation, entries outside changed trip dates, responsive |

Backend API tests live in `server/tests` (`cd server && npm test`).
