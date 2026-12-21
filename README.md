# KNOX — Precision Tech Tools Commercial Storefront

**Knox** is a full-stack commercial e-commerce web application built for shopping curated tech tools, studio instruments, and engineered hardware across independent global brands.

## Features

- **Architectural Grey & White Storefront**: Responsive layout tailored for mobile, tablet, and desktop screens with distinctive **KNOX** typography (`Syne`, `Space Grotesk`, `Plus Jakarta Sans`, `JetBrains Mono`).
- **Live Instant Search & Filtering**: Search products by name, brand, SKU, category, or description with instant suggestion previews, brand filtering, category tabs, and sorting.
- **Studio Product Catalog**: 12 curated tech tools across 6 brands (`VECTR`, `ARCUS`, `KINETA`, `STRATA`, `MONOLITH`, `NORDIC LAB`), each with studio photography, pricing, inventory levels, and full specification modals.
- **Persistent Shopping Cart & Checkout**: Select exact quantities from product cards or detail modals, manage quantities inside the slide-over cart drawer, and place verified orders.
- **Database-Backed Authentication**: Full Sign Up, Sign In, Sign Out, profile updates, automatic guest-to-account cart syncing, and persistent Order History.
- **Dual-Database Architecture**: Uses Node's built-in **SQLite** (`data/knox.db`) out of the box locally with zero configuration, and automatically switches to **PostgreSQL** whenever `DATABASE_URL` is configured for cloud deployment.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Lucide Icons
- **Backend**: Node.js (ESM), Express 5, Zod validation, JWT (`HttpOnly` cookies), `crypto.scrypt` password hashing
- **Database**: Built-in `node:sqlite` (local) / PostgreSQL via `pg` (production cloud)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run in development mode (Express API on `4000` + Vite frontend on `5173`):
   ```bash
   npm run dev
   ```
3. Or build and run the unified production server on `http://localhost:4000`:
   ```bash
   npm run build
   npm start
   ```

## Environment Variables

Copy `.env.example` to `.env` for production or custom local configuration:

- `PORT` — HTTP port (default `4000`)
- `JWT_SECRET` — Long random string used to sign session cookies
- `DATABASE_URL` — Optional PostgreSQL connection string (`postgres://...`). Leave empty for local SQLite (`data/knox.db`).
- `NODE_ENV` — `development` or `production`

## Deployment

Includes `render.yaml` for one-click full-stack deployment on **Render** (Node Web Service + Free PostgreSQL), and deploys equally cleanly on **Railway** or **Fly.io**.
