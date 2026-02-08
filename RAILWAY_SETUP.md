# 🚂 Railway Deployment Setup Guide

Follow these steps to deploy your FoodTable app to Railway.

---

## 📋 Prerequisites

- GitHub account with your code pushed
- Credit/debit card for Railway (they offer $5 free credit monthly)
- 15-20 minutes of time

---

## 🚀 Step-by-Step Setup

### **Step 1: Create Railway Account**

1. Go to [railway.app](https://railway.app)
2. Click **"Login"** → Sign in with GitHub
3. Authorize Railway to access your repositories
4. Add payment method (required even for free tier)
   - Don't worry: You get $5 free credit/month
   - Only charged if you exceed free tier

---

### **Step 2: Create New Project**

1. Click **"New Project"**
2. Select **"Deploy from GitHub repo"**
3. Choose your `foodtable` repository
4. Railway will create an empty project

---

### **Step 3: Add PostgreSQL Database**

1. In your project, click **"New"** button
2. Select **"Database"** → **"Add PostgreSQL"**
3. Railway automatically creates:
   - Database instance
   - `DATABASE_URL` environment variable
   - Connection pooling enabled
4. Wait ~30 seconds for database to provision

✅ **Database is ready!**

---

### **Step 4: Deploy Backend Service**

1. Click **"New"** button → **"GitHub Repo"**
2. Select your repository again
3. Click **"Add Variables"** → **"Add Service"**
4. Configure the service:

   **Settings to configure:**
   - Service Name: `backend`
   - Root Directory: `/backend`
   - Build Command: (leave default or set to `npm run build`)
   - Start Command: (automatic from Dockerfile)

5. **Add Environment Variables:**
   
   Click **"Variables"** tab and add:
   
   ```
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   PORT=4000
   NODE_ENV=production
   ```

   **For Stripe (add these when ready):**
   ```
   STRIPE_SECRET_KEY=sk_test_...
   ```

6. **Important:** Go to **Settings** → **Networking**
   - Click **"Generate Domain"** 
   - Copy the URL (e.g., `backend-production-xxxx.up.railway.app`)
   - Save this for the frontend!

7. Click **"Deploy"** and wait 2-3 minutes

✅ **Backend is deploying!**

---

### **Step 5: Deploy Frontend Service**

1. Click **"New"** → **"GitHub Repo"** 
2. Select your repository again
3. Configure the service:

   **Settings:**
   - Service Name: `frontend`
   - Root Directory: `/frontend`
   - Build Command: `npm run build`
   - Start Command: `npm run start`

4. **Add Environment Variables:**
   
   Click **"Variables"** tab and add:
   
   ```
   NEXT_PUBLIC_API_URL=https://YOUR-BACKEND-URL-FROM-STEP4.up.railway.app
   ```
   
   Replace with your actual backend URL from Step 4!

5. **Generate Public Domain:**
   - Go to **Settings** → **Networking**
   - Click **"Generate Domain"**
   - This is your public URL! (e.g., `foodtable-production-xxxx.up.railway.app`)

6. Click **"Deploy"**

✅ **Frontend is deploying!**

---

### **Step 6: Run Database Migrations**

Your migrations run automatically on backend deployment, but you can run them manually:

**Option A: Automatic (Recommended - Already Done!)**
The Dockerfile includes: `npx prisma migrate deploy` on startup.

**Option B: Manual via Railway CLI**

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login

# Link to your project
railway link

# Select your backend service
railway service

# Run migration
railway run npx prisma migrate deploy

# (Optional) Seed database
railway run npx prisma db seed
```

**Option C: Via Railway Dashboard**

1. Go to backend service
2. Click **"Deployments"** tab
3. Click on latest deployment
4. View logs to confirm migrations ran successfully
5. Look for: `✓ Prisma Migrate applied X migrations`

---

### **Step 7: Verify Deployment**

1. **Check Backend:**
   - Open backend URL: `https://your-backend.up.railway.app`
   - You should see: `{"message":"FoodTable API is running"}`

2. **Check Frontend:**
   - Open frontend URL: `https://your-frontend.up.railway.app`
   - You should see your app loading!

3. **Test Database:**
   ```bash
   railway run npx prisma studio
   ```
   - Opens database browser in your browser
   - You can view/edit data

---

### **Step 8: Configure GitHub Actions (Optional but Recommended)**

This enables automatic deployments on every push to main/master.

1. **Get Railway Token:**
   - Go to [railway.app/account/tokens](https://railway.app/account/tokens)
   - Click **"Create New Token"**
   - Name it: `GitHub Actions`
   - Copy the token (save it safely!)

2. **Add to GitHub Secrets:**
   - Go to your GitHub repository
   - Click **Settings** → **Secrets and variables** → **Actions**
   - Click **"New repository secret"**
   - Name: `RAILWAY_TOKEN`
   - Value: Paste the token from step 1
   - Click **"Add secret"**

3. **Commit and Push:**
   ```bash
   git add .
   git commit -m "Add Railway deployment"
   git push origin main
   ```

4. **Verify:**
   - Go to **Actions** tab in GitHub
   - You should see deployment running!

✅ **Auto-deployments enabled!**

---

## 🎨 **Step 9: Configure File Uploads (Image Storage)**

Your app uploads logos and menu images. Railway provides volumes, but I recommend Cloudinary (free tier):

### **Option A: Cloudinary (Recommended - Free 25GB)**

1. Sign up at [cloudinary.com](https://cloudinary.com)
2. Get credentials from dashboard
3. Add to Railway backend environment variables:
   ```
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=your-api-key
   CLOUDINARY_API_SECRET=your-api-secret
   ```

4. Update backend code (I can help with this later)

### **Option B: Railway Volumes**

1. Go to backend service → **Volumes** tab
2. Click **"New Volume"**
3. Mount path: `/app/uploads`
4. This persists your uploads folder

---

## 📊 **Monitoring & Costs**

### **View Usage:**
- Railway Dashboard → **Usage** tab
- See bandwidth, compute hours, database storage

### **Expected Costs:**
- **Free tier:** $5 credit/month
- **Typical usage:** $10-20/month for small-medium traffic
- **Cost breakdown:**
  - PostgreSQL: ~$5/month
  - Backend service: ~$5/month
  - Frontend service: ~$5/month
  - Total: ~$15/month (minus $5 credit = $10/month)

### **Cost Optimization Tips:**
1. Use Cloudinary for images (saves storage)
2. Enable railway sleep for dev environments
3. Monitor usage in dashboard

---

## 🔧 **Common Tasks**

### **View Logs:**
```bash
railway logs --service backend
railway logs --service frontend
```

Or in dashboard: Service → **Deployments** → Click deployment → View logs

### **Run Database Commands:**
```bash
# Prisma Studio (database GUI)
railway run npx prisma studio

# Generate new migration locally, then deploy
cd backend
npx prisma migrate dev --name add_new_feature
git add . && git commit -m "Migration" && git push
```

### **Rollback Deployment:**
1. Go to service → **Deployments**
2. Find previous working deployment
3. Click **⋯** → **Redeploy**

### **Database Backup:**
Railway backs up automatically, but to export:
```bash
railway run pg_dump $DATABASE_URL > backup.sql
```

---

## ✅ **Deployment Checklist**

- [ ] Railway account created
- [ ] PostgreSQL database added
- [ ] Backend service deployed with env vars
- [ ] Backend public URL generated
- [ ] Frontend service deployed with backend URL
- [ ] Frontend public URL generated  
- [ ] Database migrations ran successfully
- [ ] Tested both frontend and backend URLs
- [ ] GitHub Actions token added (optional)
- [ ] File storage configured (Cloudinary or Volume)

---

## 🆘 **Troubleshooting**

### **"Connection refused" error**
- Check DATABASE_URL has `?sslmode=require` at the end
- Railway Postgres requires SSL

### **Migrations failed**
```bash
railway run npx prisma migrate reset
railway run npx prisma migrate deploy
```

### **Frontend can't connect to backend**
- Verify `NEXT_PUBLIC_API_URL` is correct
- Check backend has public domain generated
- Ensure backend is deployed successfully

### **Build failed**
- Check logs in Railway dashboard
- Verify Node version (18+)
- Ensure all dependencies in package.json

### **Images not loading**
- Setup Cloudinary or Railway volume
- Check CORS settings in backend

---

## 🎉 **You're Done!**

Your app is now live on Railway! 

**Next Steps:**
1. Share your frontend URL with users
2. Setup custom domain (optional)
3. Configure Stripe for payments
4. Add monitoring (Railway has built-in metrics)

Need help with any step? Just ask!

---

## 📞 **Quick Commands Reference**

```bash
# Install CLI
npm install -g @railway/cli

# Login
railway login

# Link project
railway link

# Deploy manually
railway up

# View logs
railway logs

# Run commands
railway run <command>

# Open Prisma Studio
railway run npx prisma studio

# SSH into service
railway shell
```

---

**Pro Tip:** Bookmark your Railway dashboard for quick access to logs and deployments!
