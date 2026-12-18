# Cartonio Activity 6

Cartonio is a local class demo with a browser-based MVC front end, an Express API, and a persistent SQLite database.

## Run locally

1. Install Node.js 22.13 or newer.
2. In the project folder, run `npm install`.
3. Copy `.env.example` to `.env`. Change `SESSION_SECRET` before sharing the app beyond a local class demo.
4. Run `npm start` and open `http://localhost:3000`.

The first start creates `data/cartonio.sqlite`, creates the schema, seeds the vehicle fleet, and creates the demo accounts with `scrypt` password hashes. The seeded account passwords are read only when each user is first created.

| Account | Email | Password |
| --- | --- | --- |
| Renter | `renter@cartonio.local` | `MatiRide123!` |
| Staff | `staff@cartonio.local` | `MatiStaff123!` |

Change the demo credentials in `.env` before the database is first created. To start over with a clean local database, stop the server, remove `data/cartonio.sqlite` (and its SQLite `-shm`/`-wal` sidecar files if present), then start the server again. This also removes saved estimates and bookings.

## Database schema

`database/schema.sql` defines:

- `vehicles`: the Mati City fleet and PHP base/driver rates.
- `users`: renter/staff accounts and password hashes.
- `estimates`: saved estimate input and itemized totals; guest estimates have a nullable user ID.
- `bookings`: authenticated booking requests, linked to the account, vehicle, and saved estimate.

The seed catalog is in `data/vehicles.js`. SQLite access and first-run seeding are in `database/database.js`. The database file is local generated data and is excluded by `.gitignore`.
Vehicle photos live in `img/` and are served by Express at `/img/`; the database adds/updates image paths on startup for existing fleet records.

## Project structure

```text
Cartonio/
├── auth/passwords.js             # scrypt password hashing and verification
├── controllers/                  # API handlers and rental validation
├── data/vehicles.js              # initial fleet seed
├── database/
│   ├── database.js               # SQLite connection, queries, and seeding
│   └── schema.sql                # tables, constraints, and indexes
├── js/
│   ├── controllers/              # browser event flow and API coordination
│   ├── models/                   # browser data and fetch helpers
│   ├── views/                    # DOM rendering and Intl formatting
│   └── main.js                   # front-end entry point
├── middleware/requireAuth.js     # session-protected route guard
├── routes/                       # Express route declarations
├── index.html
├── server.js
└── styles.css
```

## API overview

- `GET /api/vehicles` reads the fleet from SQLite; optional `?category=Motorcycle` filters it.
- `POST /api/estimates` validates and saves a rental estimate. `GET /api/estimates` lists the signed-in user's estimates; staff can view all.
- `POST /api/auth/register` creates a renter account and signs the renter in. Registration accepts a name, email, and password; staff accounts cannot be created through this endpoint.
- `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me` manage the login session.
- Logins return the `renter` or `staff` role. The front end shows renters the fleet estimator and their own bookings; staff see the booking/fleet management dashboard.
- `POST /api/bookings` saves an authenticated booking request and `GET /api/bookings` lists the renter's bookings. Staff accounts can view all bookings.
- `PATCH /api/bookings/:id/status` lets staff approve, reject, or update booking status; `PATCH /api/vehicles/:id/availability` lets staff update fleet availability. Both actions are staff-only.

The browser and API share the same origin. Express sessions use an HTTP-only, same-site cookie; the demo session store is in memory, so users sign in again after a server restart. This setup is for local learning, not production deployment.