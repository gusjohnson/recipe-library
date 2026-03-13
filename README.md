# Recipe Library

A personal recipe manager with cook logging, comments, and an AI assistant for recipe suggestions and enhancements.

**Tech stack:** Next.js 16, TypeScript, Tailwind CSS v4, Prisma 7, SQLite, Google Gemini

## Prerequisites

- Node.js 20+ (if using nvm: `nvm use 20`)
- A [Google Gemini API key](https://aistudio.google.com/app/apikey) (free tier works)

## Setup

1. **Clone and install dependencies**

   ```bash
   git clone <repo-url>
   cd recipe-library
   npm install
   ```

2. **Create a `.env` file** in the project root:

   ```
   DATABASE_URL="file:./dev.db"
   GEMINI_API_KEY="your-api-key-here"
   ```

3. **Set up the database**

   ```bash
   npx prisma db push
   ```

   This creates `dev.db` at the project root with the full schema.

4. **Generate the Prisma client**

   ```bash
   npx prisma generate
   ```

5. **Start the development server**

   ```bash
   npm run dev
   ```

   Then open [http://localhost:3000](http://localhost:3000).

## Running Tests

```bash
npm test
```

Tests use a separate `test.db` that is created and torn down automatically.

## macOS Launcher

On macOS you can create a double-clickable launcher by running this once after cloning:

```bash
cat > start.command << 'EOF'
#!/bin/zsh
export NVM_DIR="$HOME/.nvm"
source "$NVM_DIR/nvm.sh"
nvm use 20

cd "$(dirname "$0")"
npm run dev &

until curl -s http://localhost:3000 > /dev/null; do
  sleep 0.5
done
open http://localhost:3000

wait
EOF
chmod +x start.command
```

Then double-click `start.command` (or drag it to the Dock) to launch the app and open the browser automatically.
