# 🚀 Quick Command Reference

## First Time Setup

```bash
# 1. Start PostgreSQL with Docker
docker-compose up -d

# 2. Setup backend database
cd backend
npx prisma migrate dev --name init
npm run prisma:seed

# 3. Start backend (Terminal 1)
npm run start:dev

# 4. Start frontend (Terminal 2 - new window)
cd ../frontend
npm run dev
```

## Daily Development

```bash
# Terminal 1 - Backend
cd backend
npm run start:dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

## Database Management

```bash
cd backend

# View database in browser GUI
npx prisma studio

# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Reseed database with test data
npm run prisma:seed

# Create new migration after schema changes
npx prisma migrate dev --name description_of_change

# Regenerate Prisma client after schema changes
npx prisma generate
```

## Troubleshooting Commands

```bash
# Check if PostgreSQL is running (Docker)
docker ps

# Start PostgreSQL (Docker)
docker-compose up -d

# Stop PostgreSQL (Docker)
docker-compose down

# View PostgreSQL logs (Docker)
docker-compose logs -f

# Restart PostgreSQL (Docker)
docker-compose restart

# Kill process on port 4000 (backend)
lsof -ti:4000 | xargs kill -9

# Kill process on port 3000 (frontend)
lsof -ti:3000 | xargs kill -9

# Reinstall dependencies
cd backend && npm install
cd ../frontend && npm install

# Clear Next.js cache
cd frontend
rm -rf .next
npm run dev
```

## Testing

```bash
# Open application
open http://localhost:3000

# Open backend API
open http://localhost:4000

# View backend health
curl http://localhost:4000

# Test login endpoint
curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@restaurant.com","password":"password123"}'
```

## Production Build

```bash
# Backend
cd backend
npm run build
npm run start:prod

# Frontend
cd frontend
npm run build
npm start
```

## Quick Access URLs

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:4000
- **Prisma Studio**: Run `npx prisma studio` from backend/

## Environment Files

```bash
# Backend environment
backend/.env

# Frontend environment
frontend/.env.local
```

## Login Credentials

```
Admin:
- Email: admin@restaurant.com
- Password: password123
- Access: Full dashboard, menu management, tables

Kitchen:
- Email: kitchen@restaurant.com
- Password: password123
- Access: Kitchen display, order status

Staff:
- Email: staff@restaurant.com
- Password: password123
- Access: Basic staff functions
```

## Common Workflows

### Add New Menu Item

1. Login as admin at http://localhost:3000/login
2. Go to Menu section
3. Click "Add Menu Item"
4. Fill in details and save

### View QR Code

1. Login as admin
2. Go to Tables section
3. Click "View QR Code" next to any table
4. Use URL for customer testing

### Test Customer Order Flow

1. Get QR code URL from admin panel
2. Open in incognito/private browser window
3. Browse menu and add items
4. Place order
5. Check kitchen view to see it appear

### Monitor Kitchen Orders

1. Login as kitchen staff
2. View real-time orders
3. Update status: PENDING → PREPARING → READY → SERVED
4. Orders update automatically via WebSocket

## Tips

- Keep both terminals running (backend + frontend)
- Use incognito windows for testing customer flow
- Check both terminal outputs for errors
- Prisma Studio is great for viewing database
- PostgreSQL must be running for everything to work

## Getting Help

1. Check START_HERE.md for setup
2. Check README.md for full documentation
3. Check terminal output for error messages
4. Verify PostgreSQL is running
5. Verify correct ports (3000, 4000)
