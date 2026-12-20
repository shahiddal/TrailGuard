# TrailGuard

TrailGuard is a hiking trip planner for organizing outdoor adventures, preparing for trips, and keeping important trip information in one place.

## Project Overview

TrailGuard combines a React web client with an Express API and MongoDB persistence. Users can plan hiking trips, prepare checklists, record notes and journal entries, manage emergency contacts, and share trips.

## Key Features

- **User Authentication** — Register, log in, and access protected trip information.
- **Hiking Trip Planning** — Create, view, edit, and delete trip plans.
- **Packing Checklist** — Track items needed for a trip.
- **Weather Notes** — Keep weather-related notes with trip details.
- **Emergency Contacts** — Manage contacts for outdoor safety.
- **Trip Journal** — Record and manage journal entries for trips.
- **Trip Sharing** — Invite other users to shared trips and manage invitations.
- **Responsive UI** — Layouts adapt to desktop, tablet, and mobile screens.
- **Light/Dark Theme** — Switch between light and dark appearance.

## Technology Stack

- MongoDB with Mongoose
- Node.js and Express.js
- React.js and Vite
- Tailwind CSS
- Playwright Core for browser-based end-to-end tests

## Project Folder Structure

```text
TrailGuard/
├── client/                 # React frontend and Vite configuration
│   ├── public/             # Static assets
│   └── src/                # Pages, components, API clients, and context
├── server/                 # Express API, models, routes, and controllers
│   └── tests/              # Server API tests
├── e2e/                    # Browser end-to-end test runner and suites
│   ├── lib/                # Test server, database, and runner configuration
│   └── suites/             # UI flow, contacts, journal, and theme suites
└── README.md
```

## Installation and Setup

### Requirements

- Node.js and npm
- A MongoDB deployment that you own or are authorized to use
- Microsoft Edge for the end-to-end browser tests (or Google Chrome)

Use your own MongoDB connection. Do not use production credentials or a production database for local development or tests.

Install dependencies from each project folder:

```bash
cd server
npm install

cd ../client
npm install

cd ../e2e
npm install
```

Configure the environment variables listed below in your local environment files. Keep those files private and never commit real credentials.

## Environment Variables

The server reads its settings from the environment:

| Variable | Purpose |
|---|---|
| `MONGO_URI` | Your MongoDB connection string |
| `JWT_SECRET` | A strong, private signing secret for authentication tokens |
| `PORT` | Optional server port; defaults to `5000` |

The client uses:

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API base URL, for example `http://localhost:5000/api` for local development |

Example variable names and placeholders only:

```dotenv
MONGO_URI=<your-own-mongodb-connection-string>
JWT_SECRET=<your-own-strong-random-secret>
PORT=5000
VITE_API_URL=http://localhost:5000/api
```

Never put real secrets in this README or commit them to version control.

## Running Client and Server

Start the API in one terminal:

```bash
cd server
npm run dev
```

`npm start` starts the server without the development watcher.

Start the React client in another terminal:

```bash
cd client
npm run dev
```

Vite normally serves the client at `http://localhost:5173`; the server defaults to port `5000`. Set `VITE_API_URL` to the API base URL used by the client.

## Running Tests

### Server tests

```bash
cd server
npm test
```

The server test suite requires `MONGO_URI` and `JWT_SECRET`. It explicitly selects the `trailguard_test` database and drops that test database before and after the suite. Ensure the MongoDB connection you provide is one you control and that its `trailguard_test` database is safe to reset.

### End-to-end tests

```bash
cd e2e
npm test
```

Run one suite by name:

```bash
npm test -- contacts
```

The E2E runner starts a test API and Vite server on ports `5055` and `5199`, uses the `trailguard_test` database, and deletes that test database after the run. Those ports must be free. It requires Microsoft Edge by default; set `E2E_BROWSER=chrome` to use Google Chrome. Screenshots and other test artifacts are written under `e2e/artifacts/`.

## Future Improvements

Potential areas for future development:

- Add trip map and route-planning integrations.
- Expand automated accessibility and cross-browser checks.
- Add configurable trip reminders and offline-friendly trip access.
- Improve deployment and operational documentation.
