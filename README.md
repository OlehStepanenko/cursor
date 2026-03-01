# User Directory (Next.js + FSD)

Modern user directory with authentication, messaging, friends, and an admin dashboard. Built with Next.js App Router, Material UI, and SQLite.

## Features

- Authentication (demo accounts) with admin role
- User list with manual creation (admin only)
- User profile page with messages (send/delete)
- Friends list and Office Dashboard
- Admin records page with quick actions and charts
- SQLite persistence with seed data

## Tech Stack

- Next.js (App Router)
- React + TypeScript
- Material UI
- SQLite (`better-sqlite3`)
- Jest + Testing Library

## Getting Started

Install dependencies:

```bash
npm install
```

Run the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo Accounts

- **Admin**: `admin@office.com` / `admin123`
- **User**: `demo@office.com` / `demo123`

## Pages

- `/` — User directory
- `/users/[id]` — User profile + messages
- `/office` — Office dashboard + friends
- `/admin` — Admin records (admin only)
- `/login` / `/register`

## Authorization Rules

- Admins can create, edit, and delete users
- All authenticated users can send messages and manage friends
- API validates auth headers and rejects unauthorized requests

## Database

The app stores data in `data/users.db` (SQLite). Seed data is added automatically on first run.

### Inspect DB

```bash
sqlite3 data/users.db
.tables
SELECT * FROM users;
SELECT * FROM messages;
SELECT * FROM friends;
```

## Tests

```bash
npm test
```

## Project Structure (FSD)

```
src/
  app/            # Next.js routes and API
  pages/          # FSD pages
  widgets/        # UI blocks (header, directory)
  features/       # Auth, friends
  entities/       # User domain
  shared/         # Shared helpers
```

## Notes

- This project uses a demo auth flow (localStorage + headers).
- For production, replace with real auth (NextAuth/Auth.js, Clerk, etc.).
