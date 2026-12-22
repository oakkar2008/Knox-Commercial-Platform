# Knox

Full-stack commercial web platform for workspace hardware, studio audio, and electronics diagnostic tools.

## Key Features

- **Home Portal & Commercial Storefront**: Split Home page (`/` — Log in / Create account, guest store access, store overview, and interactive pointer-reactive `<canvas>` background) plus full Commercial Storefront (`/store`).
- **42 Hardware Products Across 6 Brands**: Bundled product photography, technical specs, discount badges, saved wishlist items, and live search with instant suggestions.
- **3-Line Menu (`☰`) & User Settings**:
  - **Account Settings**: Profile photo upload (with Google-style default silhouette fallback), phone number, default shipping address, delivery bio/notes, password change, and order history.
  - **General Settings**: Light / Dark / System theme mode, multi-currency display (`USD`, `EUR`, `GBP`, `THB`, `MMK`), compact grid density, and interactive motion preferences.
  - **About Us**: Store overview, warranty, and fulfillment information.
- **Persistent Cart & Stripe Checkout**: Guest cart auto-syncs to SQLite / PostgreSQL upon login; supports built-in Stripe Test Mode card validation and hosted Stripe Checkout (`STRIPE_SECRET_KEY`).
- **Role-Based Admin Console**: Live store revenue & order metrics, full Product CRUD, and customer Order Status management.

## Project Structure

```text
knox/
├── public/
│   ├── favicon.svg
│   └── images/products/        # 42 bundled product photographs
├── server/
│   ├── db/                     # SQLite / PostgreSQL adapter, catalogData, seeder
│   ├── middleware/             # JWT session & admin role guards
│   ├── routes/                 # auth, products, cart, orders, payments, admin
│   ├── utils/                  # scrypt password hashing & cookie helpers
│   └── index.js                # Express server entry point
└── src/
    ├── api/                    # typed API client & guest cart storage
    ├── context/                # theme, currency, motion, and wishlist context
    ├── pages/                  # HomePage & StorePage
    ├── components/
    │   ├── common/             # InteractiveCanvas, UserAvatar
    │   ├── layout/             # Header, MenuDrawer, slim Footer
    │   ├── modals/             # AccountSettings, GeneralSettings, About, Admin, Auth, Product
    │   └── store/              # HeroBanner, ProductCard, CartDrawer
    ├── styles/                 # base, home, layout, store, admin stylesheets
    └── types/                  # shared TypeScript interfaces
```

## Local Development

```bash
npm install
npm run dev
```

- Frontend dev server: `http://localhost:5173`
- Backend API server: `http://localhost:4000`

### Production Build

```bash
npm install --include=dev && npm run build
npm start
```
