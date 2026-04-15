# TextbookFinder

A web application that helps university students find and download free textbooks. Built by the UWB Startup Club.

---

## Project Structure

```
TextbookFinder/
├── frontend/          # React + Vite application
│   ├── src/
│   │   ├── App.jsx    # Main application component
│   │   ├── App.css    # Component styles
│   │   └── main.jsx   # React entry point
│   ├── public/        # Static assets (favicon, icons)
│   ├── index.html     # HTML shell
│   ├── vite.config.js # Vite config with dev proxy
│   └── package.json   # Frontend dependencies
│
├── backend/           # Express server (local development)
│   ├── server.js      # Express API server (port 5000)
│   ├── textbooks.json # Curated OpenStax textbook catalog
│   └── package.json   # Backend dependencies
│
├── api/               # Vercel serverless functions (production)
│   ├── download.js    # GET /api/download?ia= → PDF URL
│   ├── textbooks.js   # GET /api/textbooks?subject= → curated list
│   └── textbooks.json # Curated catalog bundled for Vercel
│
├── vercel.json        # Vercel build + routing configuration
└── README.md
```

---

## How It Was Engineered

### Frontend — React + Vite

The UI is a single-page React application bundled with Vite. It manages navigation with local state (no router) across three views:

- **Home / Shelf view** — book rows grouped by major (Computer Science, Mathematics, Physics, etc.), a "Filter by Major" jump-link bar, and a "Recently Viewed" shelf persisted in `localStorage`.
- **Major page** — a full-grid view of up to 100 books for a chosen major.
- **Book detail view** — cover image, metadata, subjects, description, and a PDF download link when one is available.

All book data is fetched live from the **Open Library API** (`openlibrary.org/search.json`) and cover images from the **Open Library Covers CDN**. No book data is stored on the server.

### Backend — Node.js + Express / Vercel Serverless

The backend exposes two API routes:

1. **`GET /api/download?ia=<identifier>`** — given an Internet Archive identifier attached to an Open Library record, this endpoint queries the Internet Archive Metadata API (`archive.org/metadata/<id>`), finds a PDF file in the item's file list, and returns a direct download URL. This proxy is necessary because the Internet Archive does not send CORS headers that would allow browsers to call it directly.

2. **`GET /api/textbooks?subject=<subject>`** — returns a curated list of 10 free OpenStax textbooks with known-good Internet Archive identifiers. Results can be filtered by subject via the query parameter.

In **development**, these routes are served by a local Express server running on port 5000. The Vite dev server is configured to proxy all `/api/*` requests to `http://localhost:5000`, so the frontend code never needs to change between environments.

In **production** (Vercel), the same logic lives in the `api/` folder as serverless functions. Vercel auto-discovers and deploys them alongside the static frontend build.

### Deployment — Vercel

`vercel.json` tells Vercel how to handle the monorepo layout:

- **Build command**: `cd frontend && npm install && npm run build`
- **Output directory**: `frontend/dist`
- **API routing**: `/api/*` requests are routed to the serverless functions in `api/`
- **SPA fallback**: all other paths rewrite to `index.html` so the React app handles navigation

---

## Features

- **Full-text book search** powered by Open Library — search by title, author, ISBN, or subject
- **Browse by major** — curated shelves for Computer Science, Mathematics, Physics, Chemistry, Biology, Engineering, Economics, and Psychology
- **"See All" major pages** — expanded grid view with up to 100 results per subject
- **PDF download links** — when a book has an Internet Archive copy, a direct "Download PDF" button appears on the detail page
- **Book detail view** — cover image, authors, first published year, publisher, subject tags, and description
- **Recently Viewed shelf** — last 10 opened books, persisted across sessions in `localStorage`, with individual remove and clear-all controls
- **Sort and filter** on search results — sort by newest/oldest, filter by subject tag

---

## Running Locally

You need **Node.js 18+** and **npm** installed.

### 1. Install frontend dependencies

```bash
cd frontend
npm install
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Start the backend (terminal 1)

```bash
cd backend
npm start
# Express API running on http://localhost:5000
```

### 4. Start the frontend dev server (terminal 2)

```bash
cd frontend
npm run dev
# Vite dev server running on http://localhost:5173
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

The Vite dev server proxies all `/api/*` requests to the Express backend automatically, so PDF download lookups work without any extra configuration.

### Alternative — Vercel CLI

If you have the [Vercel CLI](https://vercel.com/docs/cli) installed, you can run the entire stack with a single command from the project root:

```bash
vercel dev
```

This mirrors the production environment exactly (frontend + serverless API functions) and does not require the Express backend to be running separately.

---

## Deploying to Vercel

1. Push the project to a GitHub repository.
2. Import the repository in the [Vercel dashboard](https://vercel.com/new).
3. Leave the **Root Directory** as `/` — `vercel.json` handles the build and routing.
4. Click **Deploy**.

Vercel will build the frontend from `frontend/`, serve static files from `frontend/dist/`, and deploy the two API routes from `api/` as serverless functions.
