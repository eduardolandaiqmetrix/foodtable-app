# QR Restaurant Platform - Quick Start Guide

## Prerequisites Setup

You need PostgreSQL installed. Choose one option:

### Option 1: Postgres.app (Easiest for macOS)

1. Download from https://postgresapp.com
2. Install and start the app
3. The default credentials are:
   - Host: localhost
   - Port: 5432
   - Database: postgres (or create 'foodtable')
   - User: your macOS username
   - Password: (none)

### Option 2: Homebrew

```bash
brew install postgresql@14
brew services start postgresql@14
```

### Option 3: Docker (Works on all platforms)

```bash
docker run --name foodtable-postgres -e POSTGRES_PASSWORD=password -e POSTGRES_DB=foodtable -p 5432:5432 -d postgres:14
```

## After PostgreSQL is Running

1. **Update Backend .env file** with your database connection:

```bash
cd backend
# Edit .env file with your actual database credentials
# Example for Docker: DATABASE_URL="postgresql://postgres:password@localhost:5432/foodtable?schema=public"
# Example for Postgres.app: DATABASE_URL="postgresql://yourusername@localhost:5432/foodtable?schema=public"
```

2. **Run Database Migrations**:

```bash
cd backend
npm run prisma:migrate
npm run prisma:seed
```

3. **Start Backend**:

```bash
cd backend
npm run start:dev
```

4. **Start Frontend** (in new terminal):

```bash
cd frontend
npm run dev
```

5. **Access the Application**:

- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- Login with: admin@restaurant.com / password123

## Test the QR Flow

After seeding, check the terminal output for a test QR URL like:

```
http://localhost:3000/r/{restaurantId}/t/{qrToken}
```

Or:

1. Login as admin
2. Go to "Tables"
3. Click "View QR Code" for Table 1
4. Use that URL to test the customer flow

## Troubleshooting

### "Connection refused" error

- Make sure PostgreSQL is running
- Check the DATABASE_URL in backend/.env
- Try connecting manually: `psql -h localhost -U postgres`

### "Relation does not exist" error

- Run: `cd backend && npm run prisma:migrate reset`
- This will reset and reseed the database

### Port already in use

- Backend (4000): Kill process with `lsof -ti:4000 | xargs kill -9`
- Frontend (3000): Kill process with `lsof -ti:3000 | xargs kill -9`

## Quick Commands Reference

```bash
# Backend
cd backend
npm run start:dev          # Start development server
npm run prisma:studio      # Open database GUI
npm run prisma:seed        # Reseed database

# Frontend
cd frontend
npm run dev                # Start development server
npm run build              # Build for production
```

See README.md for complete documentation.
