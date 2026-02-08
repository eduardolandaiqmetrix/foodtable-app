# 🎯 START HERE - Getting Your Restaurant Platform Running

## Current Status ✅

**Good news!** Almost everything is ready:

- ✅ Backend code is complete
- ✅ Frontend code is complete
- ✅ All dependencies are installed
- ✅ Database schema is ready
- ⏳ Just need to start the database and run migrations

## 🏃 Quick Start (5 minutes)

### 1️⃣ Start the Database

You have 3 options. Pick the easiest one for you:

#### **EASIEST: Using Docker** (Recommended if you have Docker Desktop)

```bash
# Open Docker Desktop application first!

# Then run:
cd /Users/eduardo.landa/Desktop/foodtable
docker-compose up -d

# Wait a few seconds
sleep 5
```

#### **Using Postgres.app** (Good for macOS)

1. Download from https://postgresapp.com
2. Install and open it
3. Click "Initialize"
4. Edit `backend/.env` and change the DATABASE_URL line to:
   ```
   DATABASE_URL="postgresql://YOUR_MAC_USERNAME@localhost:5432/foodtable?schema=public"
   ```
   (Replace YOUR_MAC_USERNAME with your actual username)

#### **Using Homebrew**

```bash
brew install postgresql@14
brew services start postgresql@14
createdb foodtable
```

---

### 2️⃣ Setup the Database Schema

```bash
cd /Users/eduardo.landa/Desktop/foodtable/backend

# Create database tables
npx prisma migrate dev --name init

# Fill database with test data (restaurant, menu items, users)
npm run prisma:seed
```

You should see output like:

```
✓ Created restaurant: La Bella Trattoria
✓ Created users (admin, kitchen, staff)
  Email: admin@restaurant.com | Password: password123
  ...
🎉 Database seeding completed successfully!
```

---

### 3️⃣ Start the Backend Server

**Keep the same terminal**, run:

```bash
npm run start:dev
```

You should see:

```
🚀 Backend server running on http://localhost:4000
```

**✅ Leave this terminal running!**

---

### 4️⃣ Start the Frontend

**Open a NEW terminal window**, run:

```bash
cd /Users/eduardo.landa/Desktop/foodtable/frontend
npm run dev
```

You should see:

```
- Local:   http://localhost:3000
```

**✅ Leave this terminal running too!**

---

### 5️⃣ Open the Application! 🎉

1. **Open your browser** to http://localhost:3000

2. You'll see the FoodTable home page with login option

3. **Click "Staff Login"**

4. **Login as Admin:**
   - Email: `admin@restaurant.com`
   - Password: `password123`

5. **Explore the Admin Dashboard!**
   - View dashboard statistics
   - Click "Tables" to see QR codes
   - Click "View QR Code" on Table 1
   - Copy that URL to test the customer flow

---

## 🧪 Testing the Full Flow

### Test as Customer (QR Flow)

1. From admin dashboard, click "Tables"
2. Click "View QR Code" for Table 1
3. Copy the URL (looks like: `http://localhost:3000/r/xxx/t/xxx`)
4. Open that URL in a **new incognito/private window**
5. You'll see "La Bella Trattoria" menu
6. Add items to cart
7. Place an order
8. You'll see the order details

### Test as Kitchen Staff

1. Open http://localhost:3000/login (in another tab)
2. Login with:
   - Email: `kitchen@restaurant.com`
   - Password: `password123`
3. You'll see the Kitchen Display with real-time orders!
4. Try changing order status (PENDING → PREPARING → READY → SERVED)

### Test Real-Time Updates

1. Keep kitchen view open
2. In the customer window, add more items and place another order
3. Watch the kitchen view update automatically! ✨

---

## 🔑 All Test Accounts

| Role    | Email                  | Password    | Can Access                        |
| ------- | ---------------------- | ----------- | --------------------------------- |
| Admin   | admin@restaurant.com   | password123 | Dashboard, Menu, Tables, QR codes |
| Kitchen | kitchen@restaurant.com | password123 | Kitchen display, Order status     |
| Staff   | staff@restaurant.com   | password123 | Basic staff access                |

---

## ❌ Troubleshooting

### "Can't connect to database" or "Connection refused"

**Problem:** PostgreSQL isn't running

**Solution:**

```bash
# For Docker:
docker ps    # Check if container is running
docker-compose up -d    # Start it

# For Postgres.app:
# Make sure the app is open and server is running

# For Homebrew:
brew services start postgresql@14
```

### "Relation does not exist" error

**Problem:** Database tables aren't created yet

**Solution:**

```bash
cd backend
npx prisma migrate dev --name init
```

### "Port 4000 already in use"

**Problem:** Something else is using that port

**Solution:**

```bash
# Kill process on port 4000
lsof -ti:4000 | xargs kill -9

# Then restart backend
cd backend
npm run start:dev
```

### "Module not found" errors

**Problem:** Dependencies not installed

**Solution:**

```bash
# Reinstall dependencies
cd backend
npm install

cd ../frontend
npm install
```

### Docker daemon not running

**Problem:** Docker Desktop isn't started

**Solution:**

1. Open Docker Desktop application
2. Wait for it to fully start (whale icon in menu bar)
3. Then run `docker-compose up -d`

---

## 📝 What's in the Seeded Database?

After running `npm run prisma:seed`, you get:

- **1 Restaurant**: "La Bella Trattoria"
- **10 Tables**: All with unique QR codes
- **3 Users**: Admin, Kitchen, and Staff accounts
- **4 Categories**: Appetizers, Main Courses, Desserts, Beverages
- **10 Menu Items**:
  - Bruschetta ($8.99)
  - Fried Calamari ($12.99)
  - Spaghetti Carbonara ($16.99)
  - Pizza Margherita ($14.99)
  - Mushroom Risotto ($18.99)
  - Grilled Salmon ($24.99)
  - Tiramisu ($7.99)
  - Panna Cotta ($6.99)
  - Espresso ($3.50)
  - House Red Wine ($9.99)
- **2 Taxes**: Sales Tax (8.5%), Service Charge (5%)
- **1 Sample Order**: Pre-created order on Table 1

---

## 🎯 Next Steps

Once everything is running:

1. ✅ Explore the admin dashboard
2. ✅ Test the QR customer flow
3. ✅ Try the kitchen display
4. ✅ Add your own menu items
5. ✅ Generate more QR codes
6. 📚 Read the full README.md for API docs and deployment

---

## 💰 Want to Test Payments?

The Stripe integration is ready, but you need API keys:

1. Sign up at https://stripe.com (free test account)
2. Get your test keys from Dashboard → Developers → API Keys
3. Add to `backend/.env`:
   ```
   STRIPE_SECRET_KEY=sk_test_xxxxx
   ```
4. Add to `frontend/.env.local`:
   ```
   NEXT_PUBLIC_STRIPE_PUBLIC_KEY=pk_test_xxxxx
   ```
5. Restart both servers
6. Use test card: `4242 4242 4242 4242` (any future date, any CVC)

---

## 🆘 Still Having Issues?

Check that:

- ✅ PostgreSQL is running (one of the 3 options above)
- ✅ Both terminals are running (backend on 4000, frontend on 3000)
- ✅ You ran migrations: `npx prisma migrate dev`
- ✅ You seeded data: `npm run prisma:seed`
- ✅ No errors in either terminal

If you see errors, copy the error message and check the Troubleshooting section above.

---

**You're ready to go! 🚀 Enjoy your restaurant platform!**
