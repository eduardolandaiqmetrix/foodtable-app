# Image Hosting Setup

## Overview

This project supports both local and cloud image storage:

- **Development**: Images are stored locally in the `backend/uploads` directory
- **Production**: Images are hosted on Cloudinary CDN

## Local Development (Default)

No configuration needed! Images are automatically saved to:

- Menu items: `backend/uploads/menu-items/`
- Restaurant logos: `backend/uploads/logos/`

Images are served at: `http://localhost:4000/uploads/...`

## Production Setup with Cloudinary

### 1. Create a Cloudinary Account

1. Go to https://cloudinary.com
2. Sign up for a free account
3. Navigate to your Dashboard

### 2. Get Your Credentials

From your Cloudinary Dashboard, copy:

- Cloud Name
- API Key
- API Secret

### 3. Configure Environment Variables

Add to your `backend/.env`:

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### 4. Deploy

When these environment variables are set, the app automatically:

- Uploads images to Cloudinary
- Stores Cloudinary URLs in the database
- Serves images from Cloudinary CDN

## Features

### Upload Endpoints

- `POST /upload/menu-item` - Upload menu item images (max 5MB)
- `POST /upload/logo` - Upload restaurant logos (max 2MB)

### Supported Formats

- Menu items: JPG, JPEG, PNG, GIF, WebP
- Logos: JPG, JPEG, PNG, GIF, WebP, SVG

### Database Schema

```prisma
model Restaurant {
  logoUrl String? // Restaurant logo URL
}

model MenuItem {
  imageUrl String? // Menu item image URL
}
```

## Admin Interface

### Upload Menu Item Images

1. Go to Admin > Menu Items
2. Click "Add Menu Item" or "Edit" on existing item
3. Click "Choose File" in the Image section
4. Select an image and submit the form
5. Image is automatically uploaded and linked to the menu item

### Upload Restaurant Logo

1. Go to Admin > Settings
2. Scroll to "Restaurant Logo" section
3. Click "Choose File" and select your logo
4. Click "Upload Logo"
5. Logo appears on customer-facing pages

## Customer-Facing Display

- **Menu**: Menu item images appear next to item names
- **Header**: Restaurant logo displays in the menu header
- **Featured Items**: Yellow ring border highlights featured items with images

## Notes

- Local images require the backend server to serve static files
- Cloudinary images work from any domain (CDN)
- Switching from local to Cloudinary doesn't migrate existing images
- For production, use Cloudinary to avoid file system dependencies
