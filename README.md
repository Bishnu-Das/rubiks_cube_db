# CubeLib — CFOP Rubik's Cube Algorithm Library

A production-quality, database-driven Rubik's Cube algorithm library focused on the **CFOP** speedcubing method (F2L, OLL, PLL), with mathematically verified SVG cube diagrams, multi-algorithm support per case, and a full Admin Dashboard.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack React Query, Lucide Icons
- **Backend**: Node.js, Express.js, TypeScript, Zod, JWT (`jsonwebtoken`), `bcryptjs`, `multer`
- **Database**: PostgreSQL + Prisma ORM

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and configure:

```env
PORT=4000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/rubiks_cube_db?schema=public"
JWT_SECRET="replace-with-a-strong-random-secret"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="http://localhost:5173"
UPLOAD_DIR="./uploads"
ADMIN_SEED_EMAIL="admin@cubelib.local"
ADMIN_SEED_USERNAME="admin"
ADMIN_SEED_PASSWORD="AdminPassword123!"
```

Copy `frontend/.env.example` to `frontend/.env` if customizing the API URL (defaults to `/api` via Vite proxy).

## Database Setup, Migrations & Seeding

1. Create the PostgreSQL database `rubiks_cube_db`.
2. Install dependencies:
   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```
3. Generate Prisma Client and run migrations:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```
4. Seed verified CFOP data (41 F2L + 57 OLL + 21 PLL = 119 cases, idempotent):
   ```bash
   npm run prisma:seed
   ```

## Running Locally

```bash
# Terminal 1: Backend API (http://localhost:4000)
npm run dev:backend

# Terminal 2: Frontend Vite Dev Server (http://localhost:5173)
npm run dev:frontend
```

## Verification & Tests

```bash
npm run test:backend
npm run build:backend
npm run build:frontend
```

## Deployment Notes

1. Set `NODE_ENV=production`, a strong `JWT_SECRET`, and your production `DATABASE_URL` and `CORS_ORIGIN`.
2. Run `npm --prefix backend run prisma:deploy` and `npm run prisma:seed`.
3. Build both apps: `npm run build:backend && npm run build:frontend`.
4. Serve `backend/dist/index.js` with Node.js and serve `frontend/dist` via Nginx, Caddy, or a static host proxying `/api` and `/uploads` to the backend.
