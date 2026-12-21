# Knox

Full-stack e-commerce web application for browsing and purchasing tech tools across multiple brands, built with React, TypeScript, Express, SQLite/PostgreSQL, Stripe Test Mode checkout, and a role-based Admin Dashboard.

## Features

- Live product search with instant suggestions, category tabs, and collapsible brand & price filters
- Product detail modal with technical specs, inventory count, and quantity selector
- Persistent shopping cart (syncs guest cart into database on Sign In / Sign Up)
- Checkout with Stripe Test Mode card validation (plus hosted Stripe Checkout when `STRIPE_SECRET_KEY` is set)
- User authentication (`scrypt` password hashing + `HttpOnly` JWT cookie sessions) and Order History
- Admin Dashboard (`admin` role) with live store stats, full Product CRUD (Create / Edit / Delete), and Order Status management

## Folder Structure

```text
knox/
├── public/
│   ├── favicon.svg
│   └── images/products/
├── server/
│   ├── db/            # SQLite / PostgreSQL adapter and seed scripts
│   ├── middleware/    # auth & admin role middleware
│   ├── routes/        # auth, products, cart, orders, payments, admin
│   ├── utils/         # password hashing and JWT helpers
│   └── index.js       # Express entry point
└── src/
    ├── api/           # frontend API client and guest cart helpers
    ├── components/    # Header, Hero, ProductCard, CartDrawer, AdminModal, etc.
    ├── styles/        # base, layout, store, and admin CSS modules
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

Open `http://localhost:4000`.

## Demo Credentials & Test Cards

- **Demo Admin Login:** `admin@knox-store.com` / `AdminKnox2026!`
- **Stripe Test Card (Success):** `4242 4242 4242 4242` (any future expiry + 3-digit CVC)
- **Stripe Test Card (Decline):** `4000 0000 0000 0002`

## Environment Variables

See `.env.example`:

- `PORT` — HTTP port (default `4000`)
- `JWT_SECRET` — Random secret string for signing session cookies
- `DATABASE_URL` — Optional PostgreSQL URL (leave empty to use local SQLite in `data/knox.db`)
- `STRIPE_SECRET_KEY` — Optional Stripe test key (`sk_test_...`) to enable hosted Stripe Checkout
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — Optional override for default seeded admin login
