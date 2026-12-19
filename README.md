# ⚡ ChargeSmart – Smart EV Charging Booking System

A full-stack **MERN** application where EV owners register, log in, add their vehicles and **book a charging slot** at a station. The system prevents double-booking, checks connector compatibility and shows an estimated energy/cost before confirming.

## Problem it solves
Drivers waste time queuing at chargers that are occupied or incompatible with their car. ChargeSmart lets them see which chargers are free for a chosen time window, pick one that fits their vehicle's connector, and reserve it.

## Features
- **Authentication** – register / login with JWT, bcrypt-hashed passwords, protected routes
- **Vehicles** – add/remove EVs (name, plate, connector type)
- **Stations & chargers** – browse stations, filter by city, see connector type, power (kW) and price per kWh
- **Smart availability** – per-charger availability for any date/duration window
- **Booking** – conflict detection (no overlapping slots; back-to-back allowed), connector-compatibility check, 15 min – 4 h duration limits, future-only start
- **Cost estimate** – kWh (assumes ~90 % efficiency) and cost shown before confirming
- **My bookings** – list and cancel upcoming bookings
- **Admin API** – create stations and chargers (role-protected)
- Validation (`express-validator`), central error handler, consistent JSON errors

## Tech stack
MongoDB + Mongoose · Express.js · React 18 (Vite, React Router) · Node.js · JWT · Jest + Supertest

## Architecture
```
ev-charging-system/
├── server/
│   └── src/
│       ├── config/       db connection
│       ├── models/       User (+vehicles), Station, Charger, Booking
│       ├── controllers/  auth, station, booking logic
│       ├── routes/       route definitions + request validation rules
│       ├── middleware/   auth (JWT, admin), validate, error handler
│       ├── utils/        booking rules (pure, unit-tested), seed script
│       ├── app.js        Express app (used by tests)
│       └── server.js     entry point
│   └── tests/            unit + API integration tests
└── client/
    └── src/
        ├── api.js        fetch wrapper (adds JWT, normalises errors)
        ├── context/      AuthContext
        ├── components/   Navbar, ProtectedRoute
        └── pages/        Stations, StationDetail (booking flow), MyBookings, Vehicles, AuthPage
```

### REST API
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | – | Create account |
| POST | `/api/auth/login` | – | Login, returns JWT |
| GET | `/api/auth/me` | user | Current user |
| POST / DELETE | `/api/auth/vehicles[/:id]` | user | Add / remove vehicle |
| GET | `/api/stations?city=` | – | List stations with chargers |
| GET | `/api/stations/:id` | – | Station detail |
| GET | `/api/stations/:id/availability?start=&end=` | – | Chargers free in window |
| POST | `/api/stations`, `/api/stations/:id/chargers` | admin | Create station / charger |
| POST | `/api/bookings` | user | Create booking |
| GET | `/api/bookings/mine` | user | My bookings |
| PATCH | `/api/bookings/:id/cancel` | user | Cancel booking |

## Setup
**Prerequisites:** Node.js 18+, MongoDB running locally (or a MongoDB Atlas URI).

```bash
git clone <your-repo-url> && cd ev-charging-system
npm run install:all                      # installs server + client deps
cp server/.env.example server/.env       # then edit MONGO_URI / JWT_SECRET if needed
npm run seed                             # demo stations, chargers and users
```

## Run
Open two terminals:
```bash
npm run dev:server    # API  -> http://localhost:5000
npm run dev:client    # UI   -> http://localhost:5173
```
Demo logins (after seeding): `demo@evcharge.test / demo123` (has 2 CCS2 vehicles) · `admin@evcharge.test / admin123`.

## Tests
```bash
npm test
```
- `booking.util.test.js` – slot validation, overlap logic, cost estimate (no DB needed)
- `api.test.js` – register/login/auth guard, vehicles, stations, booking conflicts, connector mismatch, availability, cancellation, authorization. Uses an in-memory MongoDB (downloaded on first run) or set `TEST_MONGO_URI` to use your own database (it **drops** that database, so use a throwaway one).

## Screenshots
_Add screenshots / a short demo link here (login, station list, booking flow, my bookings)._

## Known limitations
- Booking conflict check is a query-then-insert; under very high concurrency two simultaneous requests could race. A production fix is a transaction or a unique slot-lock collection.
- Past confirmed bookings are not automatically marked `completed` (would need a scheduled job).
- Pricing is a simple estimate (power × time × 90 % efficiency × price); no payments.
- Admin features are API-only (no admin UI); no password reset / email verification.
- JWT is stored in `localStorage` (simple, but httpOnly cookies are safer).

## AI development experience – Code0
> **Fill this section in with your own real experience.** Reviewers want to see what *you* did with Code0 and what *you* verified, so write only what actually happened. Suggested structure for each of 3–5 entries:

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|---|---|---|---|
| 1 | _e.g. Designed the Booking schema & overlap query_ | _prompt you gave and what it produced_ | _e.g. tested back-to-back slots and overlaps by hand / in Jest_ | _kept / changed X_ |
| 2 | _e.g. Generated JWT auth middleware_ | | | |
| 3 | _e.g. Debugged a bug (CORS, date/timezone, etc.)_ | | | |
| 4 | _e.g. Wrote API tests_ | | | |
| 5 | _e.g. Refactored controllers / README_ | | | |

Install: https://marketplace.visualstudio.com/items?itemName=frigga.code0
