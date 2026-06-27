# Travel Agency System — Setup Guide

Complete setup instructions for Windows (PowerShell). Mac/Linux users can substitute `cp` for `copy`.

## Prerequisites

1. Install [Node.js LTS](https://nodejs.org)
2. Install [PostgreSQL](https://www.postgresql.org/download/windows/)
3. Install [Cursor IDE](https://www.cursor.sh) (optional, for development)

During PostgreSQL installation, note your postgres superuser password.

## Step 1: Create Database

Open PowerShell in the project root (`d:\webapp`):

```powershell
psql -U postgres -f 01-database-schema.sql
```

This creates:
- User: `travel_user` / password: `secure_password_123`
- Database: `travel_agency`

If `psql` is not in PATH, use the full path, e.g.:
```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -f 01-database-schema.sql
```

## Step 2: Backend Setup

```powershell
cd backend
copy .env.backend.example .env
notepad .env
```

Verify `.env` contains:
```env
PORT=5000
DATABASE_URL=postgresql://travel_user:secure_password_123@localhost:5432/travel_agency
JWT_SECRET=your-secret-key-here
```

Install and start:
```powershell
npm install
npm start
```

Expected output: `Server running on port 5000`

Keep this terminal open.

## Step 3: Frontend Setup

Open a **second** terminal:

```powershell
cd frontend
copy .env.frontend.example .env
npm install
npm start
```

Browser opens at `http://localhost:3000`.

## Step 4: Verify Login

1. Go to `http://localhost:3000`
2. Login with `admin@travel.com` / `password`
3. Create a branch, invoice, and task
4. Confirm data in database:

```powershell
psql -U travel_user -h localhost -d travel_agency
```

```sql
\dt
SELECT * FROM branches;
SELECT * FROM invoices;
SELECT * FROM tasks;
\q
```

## Environment Files

| File | Location | Purpose |
|------|----------|---------|
| `.env.backend.example` | `backend/` | Backend config template |
| `.env` | `backend/` | Your backend secrets (gitignored) |
| `.env.frontend.example` | `frontend/` | Frontend config template |
| `.env` | `frontend/` | API URL (gitignored) |

## Docker Alternative (PostgreSQL only)

If you prefer Docker for PostgreSQL:

```powershell
docker run --name travel-postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16
```

Then run the schema (adjust connection if needed):
```powershell
$env:PGPASSWORD="postgres"
psql -U postgres -h localhost -f 01-database-schema.sql
```

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `psql` not found | Add PostgreSQL `bin` folder to PATH |
| Port 5000 in use | `$env:PORT=5001; npm start` in backend |
| Port 3000 in use | `$env:PORT=3001; npm start` in frontend |
| Database connection error | Check PostgreSQL service is running (Services app) |
| npm install fails | Delete `node_modules`, run `npm install` again |

## Production Deployment (Future)

For production:
1. Set strong `JWT_SECRET`
2. Use HTTPS
3. Set `REACT_APP_API_URL` to your production API URL
4. Build frontend: `npm run build`
5. Serve static files via nginx or similar
6. Use a managed PostgreSQL instance

## Default Seed Data

- Admin user: `admin@travel.com` / `password`
- Sample branch: Main Office (MAIN)
- Chart of accounts: Cash, Accounts Receivable, Revenue, Expenses
