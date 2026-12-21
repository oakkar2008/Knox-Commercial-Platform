# Knox

Full-stack e-commerce web application for browsing and buying tech tools across multiple brands.

## Stack

- **Frontend:** React, TypeScript, Vite
- **Backend:** Node.js, Express, Zod, JWT cookies
- **Database:** SQLite locally (`data/knox.db`) or PostgreSQL via `DATABASE_URL`

## Folder Structure

```text
knox/
├── public/
│   ├── favicon.svg
│   └── images/products/
├── server/
│   ├── db/            # database connection and seed scripts
│   ├── middleware/    # session auth middleware
│   ├── routes/        # auth, products, cart, orders API routes
│   ├── utils/         # password hashing and JWT helpers
│   └── index.js       # Express server entry point
└── src/
    ├── api/           # frontend API client and guest cart helpers
    ├── components/    # UI components
    ├── styles/        # base, layout, and store stylesheets
    └── types/         # shared TypeScript interfaces
```

## Run Locally

```bash
npm install
npm run dev
```

- Frontend dev server: `http://localhost:5173`
- Backend API server: `http://localhost:4000`

### Production Build

```bash
npm run build
npm start
```

Open `http://localhost:4000` to view the full app.

## Environment Variables

See `.env.example`:

- `PORT` (default `4000`)
- `JWT_SECRET` (random secret string for session cookies)
- `DATABASE_URL` (optional PostgreSQL connection string for deployment)
- `NODE_ENV` (`development` or `production`)
