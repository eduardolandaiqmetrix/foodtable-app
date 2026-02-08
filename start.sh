#!/bin/bash

# FoodTable Quick Start Script

echo "🍽️  FoodTable - Quick Start"
echo "=============================="
echo ""

# Check if Docker is available
if command -v docker &> /dev/null; then
    echo "✅ Docker found"
    echo ""
    echo "Starting PostgreSQL with Docker..."
    docker-compose up -d
    
    echo ""
    echo "⏳ Waiting for PostgreSQL to be ready..."
    sleep 5
    
    # Update backend .env with Docker database URL
    cd backend
    if [ ! -f .env ]; then
        cp .env.example .env
    fi
    
    # Set the database URL for Docker
    sed -i.bak 's|DATABASE_URL=.*|DATABASE_URL="postgresql://postgres:password@localhost:5432/foodtable?schema=public"|' .env
    
    echo ""
    echo "📦 Installing backend dependencies..."
    npm install
    
    echo ""
    echo "🔧 Generating Prisma client..."
    npx prisma generate
    
    echo ""
    echo "🗄️  Running database migrations..."
    npx prisma migrate dev --name init
    
    echo ""
    echo "🌱 Seeding database..."
    npx prisma:seed || npm run prisma:seed
    
    cd ..
    
    echo ""
    echo "📦 Installing frontend dependencies..."
    cd frontend
    npm install
    cd ..
    
    echo ""
    echo "✅ Setup complete!"
    echo ""
    echo "🚀 To start the application:"
    echo ""
    echo "   Terminal 1 (Backend):"
    echo "   cd backend && npm run start:dev"
    echo ""
    echo "   Terminal 2 (Frontend):"
    echo "   cd frontend && npm run dev"
    echo ""
    echo "   Then visit: http://localhost:3000"
    echo ""
    echo "🔑 Test Credentials:"
    echo "   Admin: admin@restaurant.com / password123"
    echo "   Kitchen: kitchen@restaurant.com / password123"
    echo ""
    
else
    echo "⚠️  Docker not found"
    echo ""
    echo "Please install PostgreSQL manually:"
    echo "  - Postgres.app: https://postgresapp.com"
    echo "  - Homebrew: brew install postgresql@14"
    echo ""
    echo "Then run the setup manually. See SETUP.md for details."
fi
