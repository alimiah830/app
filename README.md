# Travel Agency Office Management System

A full-stack office management system for travel agencies with invoicing, branch management, tasks, and double-entry accounting.

## Prerequisites

- **Node.js** 18+ ([nodejs.org](https://nodejs.org))
- **PostgreSQL** 14+ ([postgresql.org/download](https://www.postgresql.org/download/))
- **npm** (included with Node.js)

## Quick Start

### 1. Database Setup

```powershell
psql -U postgres -f 01-database-schema.sql
```

### 2. Backend

```powershell
cd backend
copy .env.backend.example .env
npm install
npm start
```

Server runs at `http://localhost:5000`.

### 3. Frontend

Open a second terminal:

```powershell
cd frontend
copy .env.frontend.example .env
npm install
npm start
```

App opens at `http://localhost:3000`.

### 4. Login

- **Email:** `admin@travel.com`
- **Password:** `password`

## Project Structure

```
├── 01-database-schema.sql   # PostgreSQL schema + seed data
├── 02-backend-server.js     # (in backend/) Express API
├── 03-frontend-app.jsx      # Reference copy of React UI
├── 04-SETUP-GUIDE.md        # Detailed setup instructions
├── queries.sql              # Useful SQL queries
├── backend/                 # Node.js API server
└── frontend/                # React client
```

## API Overview

All protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login |
| GET/POST | `/api/branches` | Branches |
| GET/POST | `/api/invoices` | Invoices |
| GET/PUT | `/api/invoices/:id` | Invoice detail / update |
| GET | `/api/accounts?type=` | Chart of accounts |
| GET/POST | `/api/journal-entries` | Journal entries |
| GET/POST/PUT | `/api/tasks` | Tasks |
| GET | `/api/dashboard/summary` | Dashboard stats |

## Troubleshooting

**Port 5000 in use:**
```powershell
$env:PORT=5001; npm start
```

**Database connection failed:** Ensure PostgreSQL is running and `.env` `DATABASE_URL` is correct.

**Can't install dependencies:** Delete `node_modules` and `package-lock.json`, then run `npm install` again.

## License

MIT
