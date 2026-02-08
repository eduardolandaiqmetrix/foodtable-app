# 🍽️ FoodTable - Complete Restaurant Ordering Platform

A complete, production-ready multi-tenant QR-based restaurant ordering and payment system built with Next.js, NestJS, PostgreSQL, and Stripe.

## ✅ What's Been Built

Everything is ready to run! The application includes:

### Backend (NestJS + PostgreSQL)

- ✅ Complete REST API with all endpoints
- ✅ JWT authentication for staff/admin/kitchen
- ✅ Prisma ORM with full database schema
- ✅ Socket.IO for real-time kitchen updates
- ✅ Stripe payment integration
- ✅ Multi-tenant support
- ✅ Database seeds with test data

### Frontend (Next.js + React)

- ✅ Customer QR code flow (scan → menu → cart → order → pay)
- ✅ Admin dashboard (manage menu, categories, tables)
- ✅ Kitchen display system (real-time order updates)
- ✅ Responsive design with Tailwind CSS
- ✅ State management with Zustand
- ✅ Real-time updates with Socket.IO client

## 🚀 Features

- **Customer QR Flow**: Scan table QR codes, browse menu, place orders with notes/allergies
- **Kitchen Display**: Real-time order updates with Socket.IO
- **Admin Dashboard**: Manage menu items, categories, taxes, and tables
- **Payment Processing**: Stripe integration for secure payments
- **Multi-tenancy**: Support for multiple restaurants
- **Real-time Updates**: Socket.IO for live order notifications

## 📋 Tech Stack

### Backend

- **NestJS** - Node.js framework
- **Prisma** - ORM for PostgreSQL
- **PostgreSQL** - Database
- **Socket.IO** - Real-time communication
- **JWT** - Authentication
- **Stripe** - Payment processing
- **bcrypt** - Password hashing

### Frontend

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Zustand** - State management
- **TanStack Query** - Data fetching
- **Socket.IO Client** - Real-time updates
- **Stripe.js** - Payment UI

## � Quick Start

### Prerequisites

The project is already set up! You just need:

- **PostgreSQL** database (see options below)
- Node.js 18+ is already installed ✅
- Dependencies are already installed ✅

### Step 1: Start PostgreSQL

Choose **ONE** option:

#### Option A: Docker (Recommended - Easiest)

```bash
# Make sure Docker Desktop is running, then:
cd /Users/eduardo.landa/Desktop/foodtable
docker-compose up -d

# Wait 5 seconds for database to initialize
sleep 5
```

#### Option B: Postgres.app (macOS)

1. Download from https://postgresapp.com
2. Install and open the app
3. Click "Initialize" to create a server
4. Update `backend/.env`:
   ```
   DATABASE_URL="postgresql://yourusername@localhost:5432/foodtable?schema=public"
   ```

#### Option C: Homebrew

```bash
brew install postgresql@14
brew services start postgresql@14
createdb foodtable
```

### Step 2: Setup Backend Database

```bash
cd backend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env

# Edit .env with your database credentials
# DATABASE_URL="postgresql://user:password@localhost:5432/foodtable?schema=public"
# JWT_SECRET="your-secret-key"
# STRIPE_SECRET_KEY="sk_test_..."
# STRIPE_WEBHOOK_SECRET="whsec_..."
# FRONTEND_URL="http://localhost:3000"
# PORT=4000

# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Seed the database with test data
npm run prisma:seed

# Start the backend server
npm run start:dev
```

The backend will start on `http://localhost:4000`

### 3. Frontend Setup

Open a new terminal:

```bash
cd frontend

# Install dependencies
npm install

# Set up environment variables
# .env.local is already created with default values:
# NEXT_PUBLIC_API_URL=http://localhost:4000
# NEXT_PUBLIC_STRIPE_PUBLIC_KEY=pk_test_...

# Start the frontend development server
npm run dev
```

The frontend will start on `http://localhost:3000`

## 🔑 Test Credentials

After running the seed script, you'll have these test accounts:

### Staff Login

- **Admin**: admin@restaurant.com / password123
- **Kitchen**: kitchen@restaurant.com / password123
- **Staff**: staff@restaurant.com / password123

### Test Restaurant

- **Name**: La Bella Trattoria
- **Tables**: 10 tables with QR codes
- **Menu**: 10 pre-configured items across 4 categories

### Getting QR Code URLs

1. Login as admin at `http://localhost:3000/login`
2. Go to "Tables" section
3. Click "View QR Code" for any table
4. Or check the seed output for the first table's QR URL

The QR code URL format is:

```
http://localhost:3000/r/{restaurantId}/t/{qrToken}
```

## 📱 Using the Application

### Customer Flow (QR Code)

1. Scan or navigate to a table's QR code URL
2. Browse the menu by category
3. Add items to cart with optional notes/allergies
4. Review cart and place order
5. View order status and pay with Stripe

### Kitchen View

1. Login with kitchen credentials
2. View all active orders in real-time
3. Update order status:
   - PENDING → PREPARING → READY → SERVED

### Admin Dashboard

1. Login with admin credentials
2. View dashboard statistics
3. Manage menu categories
4. Add/edit menu items
5. Manage tables and generate QR codes

## 🗄️ Database Schema

### Key Models

- **Restaurant**: Multi-tenant restaurant information
- **Table**: Physical tables with QR tokens
- **MenuCategory**: Organized menu sections
- **MenuItem**: Individual menu items with pricing
- **Tax**: Configurable tax rates
- **Order**: Customer orders linked to tables
- **OrderItem**: Individual items in an order
- **User**: Staff/Admin/Kitchen accounts

### Tax Calculation

- Taxes are snapshotted at order time
- Multiple taxes per item supported
- Both inclusive and exclusive taxes
- Tax values stored in `OrderItemTax` for audit trail

## 🔌 API Endpoints

### Public (No Auth)

- `GET /menu/:restaurantId` - Get restaurant menu
- `GET /menu/qr/:restaurantId/:qrToken` - Validate QR token
- `GET /orders/table/:tableId` - Get or create order for table
- `POST /orders/:orderId/items` - Add item to order
- `POST /payment/checkout/:orderId` - Create Stripe checkout session

### Protected (JWT Required)

#### Kitchen

- `GET /kitchen/orders` - Get active orders

#### Admin

- `GET /admin/categories` - List categories
- `POST /admin/categories` - Create category
- `PATCH /admin/categories/:id` - Update category
- `GET /admin/menu-items` - List menu items
- `POST /admin/menu-items` - Create menu item
- `PATCH /admin/menu-items/:id` - Update menu item
- `GET /admin/taxes` - List taxes
- `POST /admin/taxes` - Create tax
- `GET /admin/tables` - List tables
- `POST /admin/tables` - Create table
- `GET /admin/tables/:tableId/qr` - Generate QR code

### Auth

- `POST /auth/login` - Login with email/password

## 🌐 Socket.IO Events

### Namespace: `/kitchen`

**Client → Server:**

- `join` - Join restaurant room

**Server → Client:**

- `order.created` - New order created
- `order.updated` - Order status updated
- `order.closed` - Order paid and closed

## 💳 Stripe Integration

### Setup

1. Create a Stripe account at https://stripe.com
2. Get your API keys from the Dashboard
3. Add keys to backend `.env`:
   - `STRIPE_SECRET_KEY` - Secret key (sk*test*...)
   - `STRIPE_WEBHOOK_SECRET` - Webhook signing secret

### Testing Payments

Use Stripe test cards:

- **Success**: 4242 4242 4242 4242
- **Decline**: 4000 0000 0000 0002

Any future expiry date and any 3-digit CVC.

## 📂 Project Structure

```
foodtable/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # Database schema
│   │   └── seed.ts             # Database seeding
│   ├── src/
│   │   ├── auth/               # Authentication module
│   │   ├── admin/              # Admin CRUD operations
│   │   ├── kitchen/            # Kitchen display
│   │   ├── menu/               # Public menu API
│   │   ├── order/              # Order management
│   │   ├── payment/            # Stripe integration
│   │   └── prisma/             # Prisma service
│   └── package.json
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── admin/          # Admin dashboard
    │   │   ├── kitchen/        # Kitchen view
    │   │   ├── login/          # Login page
    │   │   └── r/[restaurantId]/ # Customer QR flow
    │   ├── lib/
    │   │   └── api.ts          # Axios instance
    │   └── store/
    │       ├── authStore.ts    # Auth state
    │       ├── cartStore.ts    # Shopping cart
    │       └── sessionStore.ts # QR session
    └── package.json
```

## 🧪 Development

### Database Commands

```bash
# Generate Prisma client after schema changes
npm run prisma:generate

# Create a new migration
npm run prisma:migrate

# Reset database and reseed
npm run prisma:migrate reset

# Open Prisma Studio (DB GUI)
npm run prisma:studio

# Seed database
npm run prisma:seed
```

### Running in Production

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

## 🚢 Deployment

### Backend (Railway/Fly.io)

1. Create PostgreSQL database
2. Set environment variables
3. Run migrations: `npx prisma migrate deploy`
4. Deploy NestJS app

### Frontend (Vercel)

1. Connect GitHub repository
2. Set environment variables:
   - `NEXT_PUBLIC_API_URL`
   - `NEXT_PUBLIC_STRIPE_PUBLIC_KEY`
3. Deploy automatically on push

## 🔒 Security Notes

- All staff endpoints protected with JWT
- Customer orders tied to QR tokens (anonymous)
- Passwords hashed with bcrypt
- Multi-tenant data isolation
- CORS configured for frontend domain

## 📝 Todo / Future Enhancements

- [ ] Staff user management UI
- [ ] Order history and analytics
- [ ] Email receipts
- [ ] SMS notifications
- [ ] Multiple payment methods
- [ ] Tip handling
- [ ] Table reservation system
- [ ] Loyalty programs

## 🐛 Troubleshooting

### Backend won't start

- Check PostgreSQL is running
- Verify DATABASE_URL in .env
- Run `npm run prisma:generate`

### Frontend can't connect to backend

- Verify backend is running on port 4000
- Check NEXT_PUBLIC_API_URL in .env.local
- Check CORS settings in backend

### Database errors

- Reset and reseed: `npm run prisma:migrate reset`
- Check Prisma logs in terminal

## 📄 License

MIT

## 👥 Support

For issues or questions, please refer to the application specification document.

---

**Built with ❤️ for restaurants everywhere**
