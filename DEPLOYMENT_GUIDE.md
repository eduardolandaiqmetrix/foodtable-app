# Deployment Guide - FoodTable App

This guide covers cost-effective deployment options for your Next.js + NestJS + PostgreSQL app with GitHub Actions CI/CD.

---

## 🌟 **Recommended Option: Railway (Easiest & Cost-Effective)**

**Monthly Cost:** ~$10-20 (includes database, backend, and file storage)
**Difficulty:** ⭐ Easy
**Migration Support:** ✅ Excellent

### Why Railway?
- All services in one platform (frontend, backend, database)
- Built-in PostgreSQL with automatic backups
- Easy Prisma migrations
- Free $5/month credit
- Simple GitHub integration
- Environment variable management
- Automatic SSL certificates

### Setup Steps:

#### 1. Prepare Your Repository

**Backend Dockerfile** (`backend/Dockerfile`):
```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Build application
RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/prisma ./prisma

EXPOSE 4000

# Run migrations and start
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main"]
```

**Frontend Build Config** (already in `next.config.js`):
```javascript
// Ensure you have:
module.exports = {
  output: 'standalone', // For Docker deployments
  // ... rest of config
}
```

#### 2. Railway Deployment

1. **Sign up** at [railway.app](https://railway.app) with GitHub
2. **Create new project** → "Deploy from GitHub repo"
3. **Add PostgreSQL database:**
   - Click "New" → "Database" → "PostgreSQL"
   - Railway will create `DATABASE_URL` automatically

4. **Deploy Backend:**
   - Click "New" → "GitHub Repo" → Select your repo
   - Root Directory: `/backend`
   - Add environment variables:
     ```
     DATABASE_URL=${{Postgres.DATABASE_URL}}
     JWT_SECRET=your-super-secret-key-change-this
     STRIPE_SECRET_KEY=your-stripe-secret
     PORT=4000
     ```
   - Deploy command: `npm run build`
   - Start command: `npm run start:prod`

5. **Deploy Frontend:**
   - Click "New" → "GitHub Repo" → Select your repo
   - Root Directory: `/frontend`
   - Add environment variables:
     ```
     NEXT_PUBLIC_API_URL=${{backend.RAILWAY_STATIC_URL}}
     ```
   - Deploy command: `npm run build`
   - Start command: `npm run start`

6. **Generate Public URLs:**
   - Go to Settings → Networking → Generate Domain
   - Do this for both frontend and backend

#### 3. GitHub Actions for Railway

Create `.github/workflows/deploy-railway.yml`:

```yaml
name: Deploy to Railway

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  deploy-backend:
    name: Deploy Backend
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Install Railway CLI
        run: npm install -g @railway/cli
      
      - name: Deploy Backend
        run: |
          cd backend
          railway up --service backend
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}

  deploy-frontend:
    name: Deploy Frontend
    runs-on: ubuntu-latest
    needs: deploy-backend
    steps:
      - uses: actions/checkout@v3
      
      - name: Install Railway CLI
        run: npm install -g @railway/cli
      
      - name: Deploy Frontend
        run: |
          cd frontend
          railway up --service frontend
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
```

**Get Railway Token:**
- Railway Dashboard → Account Settings → Tokens → Create Token
- Add to GitHub: Settings → Secrets → New repository secret → `RAILWAY_TOKEN`

#### 4. Database Migrations

**Automatic (Recommended):**
Migrations run automatically on deployment via the Dockerfile CMD.

**Manual:**
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Link to your project
railway link

# Run migration
railway run npx prisma migrate deploy

# Or connect to database
railway run npx prisma studio
```

---

## 💰 **Alternative Option 1: Vercel + Render (Free Tier Available)**

**Monthly Cost:** $0-15 (Render free tier + paid database)
**Difficulty:** ⭐⭐ Easy-Medium

### Setup:

#### Backend on Render
1. Go to [render.com](https://render.com)
2. Create **PostgreSQL Database** ($7/month or free with limitations)
3. Create **Web Service** for backend:
   - Connect GitHub repo
   - Root Directory: `backend`
   - Build Command: `npm install && npx prisma generate && npm run build`
   - Start Command: `npx prisma migrate deploy && npm run start:prod`
   - Add environment variables

#### Frontend on Vercel
1. Go to [vercel.com](https://vercel.com)
2. Import GitHub repository
3. Root Directory: `frontend`
4. Environment Variables:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.onrender.com
   ```
5. Deploy

#### GitHub Actions for Vercel + Render

`.github/workflows/deploy-vercel-render.yml`:

```yaml
name: Deploy to Vercel + Render

on:
  push:
    branches: [main]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Deploy to Render
        run: |
          curl -X POST https://api.render.com/deploy/${{ secrets.RENDER_DEPLOY_HOOK }}

  deploy-frontend:
    runs-on: ubuntu-latest
    needs: deploy-backend
    steps:
      - uses: actions/checkout@v3
      
      - name: Deploy to Vercel
        run: npx vercel --prod --token=${{ secrets.VERCEL_TOKEN }}
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
```

---

## 🚀 **Alternative Option 2: DigitalOcean App Platform**

**Monthly Cost:** ~$20-30
**Difficulty:** ⭐⭐ Medium
**Best for:** Production apps with moderate traffic

### Benefits:
- All-in-one platform
- Managed PostgreSQL
- Easy scaling
- Built-in monitoring
- S3-compatible Spaces for file storage

### Setup:

1. **Create App** at [digitalocean.com/products/app-platform](https://www.digitalocean.com/products/app-platform)
2. **Connect GitHub** repository
3. **Add Components:**

   **Database:**
   - Type: PostgreSQL (Dev $12/month, Prod $15/month)
   
   **Backend Service:**
   - Source: `/backend`
   - Build Command: `npm install && npx prisma generate && npm run build`
   - Run Command: `npx prisma migrate deploy && npm run start:prod`
   - HTTP Port: 4000
   - Instance Size: Basic ($5/month)
   
   **Frontend Service:**
   - Source: `/frontend`
   - Build Command: `npm install && npm run build`
   - Run Command: `npm run start`
   - HTTP Port: 3000
   - Instance Size: Basic ($5/month)

4. **Configure Environment Variables** (auto-linked database URL)

### GitHub Actions for DigitalOcean

`.github/workflows/deploy-do.yml`:

```yaml
name: Deploy to DigitalOcean

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Install doctl
        uses: digitalocean/action-doctl@v2
        with:
          token: ${{ secrets.DIGITALOCEAN_ACCESS_TOKEN }}
      
      - name: Deploy App
        run: doctl apps create-deployment ${{ secrets.APP_ID }} --wait
```

---

## 💎 **Alternative Option 3: Fly.io (Developer-Friendly)**

**Monthly Cost:** ~$10-15
**Difficulty:** ⭐⭐ Medium
**Best for:** Developers who want control

### Setup:

1. **Install Fly CLI:**
```bash
curl -L https://fly.io/install.sh | sh
```

2. **Launch Backend:**
```bash
cd backend
fly launch
# Select region
# Choose PostgreSQL database (included)
```

3. **Launch Frontend:**
```bash
cd frontend
fly launch
```

4. **Set Secrets:**
```bash
fly secrets set JWT_SECRET=xxx STRIPE_SECRET_KEY=xxx -a your-backend-app
fly secrets set NEXT_PUBLIC_API_URL=https://backend.fly.dev -a your-frontend-app
```

### GitHub Actions for Fly.io

`.github/workflows/deploy-fly.yml`:

```yaml
name: Deploy to Fly.io

on:
  push:
    branches: [main]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: superfly/flyctl-actions/setup-flyctl@master
      - name: Deploy Backend
        run: |
          cd backend
          flyctl deploy --remote-only
        env:
          FLY_API_TOKEN: ${{ secrets.FLY_API_TOKEN }}

  deploy-frontend:
    runs-on: ubuntu-latest
    needs: deploy-backend
    steps:
      - uses: actions/checkout@v3
      - uses: superfly/flyctl-actions/setup-flyctl@master
      - name: Deploy Frontend
        run: |
          cd frontend
          flyctl deploy --remote-only
        env:
          FLY_API_TOKEN: ${{ secrets.FLY_API_TOKEN }}
```

---

## 📊 **Cost Comparison**

| Platform | Monthly Cost | Free Tier | Difficulty | Database Migrations |
|----------|--------------|-----------|------------|-------------------|
| **Railway** | **$10-20** | $5 credit | ⭐ Easy | ✅ Excellent |
| Vercel + Render | $7-15 | Limited | ⭐⭐ Easy | ✅ Good |
| DigitalOcean | $20-30 | No | ⭐⭐ Medium | ✅ Good |
| Fly.io | $10-15 | Limited | ⭐⭐ Medium | ✅ Excellent |
| AWS (ECS+RDS) | $30-50+ | 12 months | ⭐⭐⭐⭐ Hard | ✅ Manual |

---

## 🗄️ **Database Migration Workflows**

### Creating New Migrations

```bash
# Local development
cd backend
npx prisma migrate dev --name add_new_feature

# Commit the migration
git add prisma/migrations
git commit -m "Add new feature migration"
git push
```

### Migration on Deployment

All options support automatic migrations. The Dockerfile includes:
```dockerfile
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main"]
```

### Manual Migration (if needed)

**Railway:**
```bash
railway run npx prisma migrate deploy
```

**Render:**
```bash
# Use Render Shell from dashboard
npx prisma migrate deploy
```

**Fly.io:**
```bash
fly ssh console -a your-backend-app
npx prisma migrate deploy
```

---

## 📁 **File Storage for Uploads**

Your app has image uploads. Here are options:

### Railway
- Use Railway Volumes (persistent storage)
- Or integrate Cloudinary/AWS S3

### Recommended: Cloudinary (Free Tier)
- 25GB storage free
- CDN included
- Image optimization

**Update backend** (`backend/src/upload/upload.module.ts`):
```typescript
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'foodtable',
    allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
  },
});
```

---

## 🎯 **My Recommendation**

**Start with Railway** because:
1. ✅ Easiest setup (15 minutes)
2. ✅ All services in one place
3. ✅ $5 free credit monthly
4. ✅ Automatic database backups
5. ✅ Built-in monitoring
6. ✅ Easy to add Cloudinary later
7. ✅ Perfect Prisma integration
8. ✅ Simple GitHub Actions

**When to upgrade:**
- Move to DigitalOcean when you have 1000+ users
- Move to AWS when you need complex infrastructure

---

## 🚀 **Quick Start: Railway in 15 Minutes**

```bash
# 1. Install Railway CLI
npm install -g @railway/cli

# 2. Login
railway login

# 3. Create project
railway init

# 4. Add PostgreSQL
railway add postgresql

# 5. Deploy backend
cd backend
railway up

# 6. Deploy frontend
cd ../frontend
railway up

# 7. Link database
railway link

# 8. Run migration
railway run npx prisma migrate deploy

# Done! 🎉
```

---

## 📝 **Environment Variables Checklist**

### Backend
```env
DATABASE_URL=
JWT_SECRET=
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
PORT=4000
NODE_ENV=production
```

### Frontend
```env
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
```

---

## 🔧 **Troubleshooting**

### Migration Failed
```bash
# Reset and reapply
railway run npx prisma migrate reset
railway run npx prisma migrate deploy
```

### Database Connection Issues
- Check DATABASE_URL format
- Ensure SSL is enabled: `?sslmode=require`

### Build Failures
- Check Node version (use 18+)
- Verify all dependencies are in `package.json`
- Check build logs in platform dashboard

---

Need help with any specific platform setup? Let me know!
