# Golden Qi Holdings LLC — Employee Check-in & Treatment Scheduling System

A frontend-only React application that mirrors the feature set of a full check-in /
treatment scheduling product. All data is persisted in the browser via
`localStorage`, so there is no backend or database to run.

## Features

- **Authentication & role-based access**
  - Employee and Employer roles with separate navigation and permissions
  - Session persisted in `localStorage`
- **Employee experience**
  - Live check-in / check-out with elapsed-time clock
  - Today's session list and recent check-in history
  - Personal schedule management (create / edit / delete)
  - Time-slot validation and conflict detection that prevents overlapping sessions
  - Personal attendance log with 7-day stats
- **Employer experience**
  - Operations dashboard: active employees, attendance rate, scheduled minutes,
    per-employee status, today's organization schedule, recent activity feed
  - Organization-wide schedule browser with date and employee filters
  - Employee management (add / edit / remove accounts and roles)
  - Reports with daily breakdown chart, per-employee summaries, range selector
    (7 / 30 / 90 days) and CSV export
- **Parent monitoring (camera video)**
  - Parent role with its own login and navigation
  - Dashboard listing only the parent's own authorized children and cameras
  - Live video page with connecting / live / unavailable / access-denied states
  - Recorded clips list scoped to the parent's children, with temporary signed links
  - Strict parent → child → camera authorization; every view written to the access log
  - Frontend-only demo: camera tiles and streams are simulated with fake data
- **UX**
  - Modern, responsive UI; sidebar navigation; cards and data tables
  - One-click reset of demo data

## Stack

- React 18 + React Router 6
- Vite 5 (dev server & build)
- Pure CSS (no UI library)

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:5173.

### Build for production

```bash
npm run build
npm run preview
```

## Demo accounts

All passwords are `password`.

| Role     | Username  |
| -------- | --------- |
| Employer | morgan    |
| Employee | anna      |
| Employee | ben       |
| Employee | clara     |
| Parent   | jenny     |
| Parent   | david     |

Parent `jenny` is linked to children Mia and Leo; parent `david` is linked to
Sophia. Each parent only sees cameras mapped to their own children.

You can also create or remove accounts from the **Employees** page when signed in
as an employer. Use the "Reset demo data" button in the sidebar to wipe local
storage and reseed the demo data.

## Data model (in `localStorage` under the `cis_v1:` namespace)

- `employees` — accounts with role, department, title, password
- `schedules` — treatment sessions: `{ employeeId, title, patient, notes, start, end }`
- `checkins`  — `{ employeeId, checkIn, checkOut }`
- `activity`  — recent system events / video access log
- `session`   — currently signed-in user id
- `children`  — child records for camera mapping
- `parentChild` — links a parent account to its child/children
- `cameras`   — camera/device registry: `{ name, location, status, streamSource }`
- `cameraChild` — maps a camera to the child/children it covers
- `recordings` — recorded clip metadata: `{ cameraId, childId, start, end, ... }`

## Project structure

```
src/
  context/        Auth + Data providers (single source of truth)
  pages/          Route-level pages (employee + employer)
  components/     Layout / shared UI
  utils/          storage + time helpers
  styles.css      Global styles
```
