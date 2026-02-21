# Odoo Gujarat Vidyapith Hackathon

Full-stack web application built with **React**, **Express.js**, and **PostgreSQL** (Neon cloud).

## Tech Stack

| Layer     | Technology            |
|-----------|-----------------------|
| Frontend  | React (Vite)          |
| Backend   | Express.js / Node.js  |
| Database  | PostgreSQL (Neon)     |

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18+ installed

### 1. Clone & Install

```bash
git clone <repo-url>
cd odoo-gujarat-vidyapith-hackathon

# Install all dependencies
cd server && npm install
cd ../client && npm install
cd ..
```

### 2. Set Up Environment Variables

```bash
# Copy the example and fill in your Neon database credentials
cp server/.env.example server/.env
```

Edit `server/.env` and add your Neon PostgreSQL connection string:
```
PORT=5000
DATABASE_URL=postgresql://username:password@ep-xxxx.neon.tech/neondb?sslmode=require
```

> 💡 Get a free PostgreSQL database at [neon.tech](https://neon.tech)

### 3. Run the App

```bash
# From the project root — starts both frontend and backend
npm run dev
```

Or run them separately:
```bash
# Terminal 1 — Backend
cd server && npm run dev

# Terminal 2 — Frontend
cd client && npm run dev
```

### 4. Open in Browser

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000

## Project Structure

```
├── server/          ← Express.js backend
│   ├── src/
│   │   ├── index.js ← Server entry point + API routes
│   │   └── db.js    ← PostgreSQL connection pool
│   ├── .env.example ← Environment template
│   └── package.json
├── client/          ← React frontend (Vite)
│   ├── src/
│   │   ├── App.jsx  ← Main app component
│   │   └── ...
│   └── package.json
└── package.json     ← Root scripts (runs both with concurrently)
```