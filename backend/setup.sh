#!/bin/bash

# BillMind AI - Backend Setup Script

echo "🚀 Setting up BillMind AI Backend..."

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.9+ first."
    exit 1
fi

echo "✅ Python found: $(python3 --version)"

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    echo "⚠️  PostgreSQL is not installed or not in PATH."
    echo "Please install PostgreSQL first: https://www.postgresql.org/download/"
    exit 1
fi

echo "✅ PostgreSQL found"

# Create virtual environment
echo "📦 Creating virtual environment..."
python3 -m venv venv

# Activate virtual environment
echo "🔌 Activating virtual environment..."
source venv/bin/activate

# Install dependencies
echo "📥 Installing dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp .env.example .env
    
    # Generate SECRET_KEY
    SECRET_KEY=$(openssl rand -hex 32)
    
    # Update .env with generated secret key
    sed -i "s/your-secret-key-here-change-this-in-production/$SECRET_KEY/" .env
    
    echo "⚙️  .env file created. Please update the following:"
    echo "   - DATABASE_URL (PostgreSQL connection string)"
    echo "   - GEMINI_API_KEY (Your Gemini API key)"
    echo ""
    echo "Opening .env file for editing..."
    ${EDITOR:-nano} .env
else
    echo "✅ .env file already exists"
fi

echo ""
echo "🎉 Backend setup complete!"
echo ""
echo "Next steps:"
echo "1. Make sure PostgreSQL is running"
echo "2. Create database: psql -U postgres -c 'CREATE DATABASE billmind;'"
echo "3. Update .env file with your credentials"
echo "4. Run the backend: uvicorn main:app --reload"
echo ""
echo "Happy coding! 🚀"
