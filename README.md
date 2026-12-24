# Knox

Full-stack e-commerce web application for workspace hardware, studio audio, and electronics bench instruments.

## Features

- **Interactive Home Page & Storefront**: Minimal welcome stage (`/`) with a pointer-reactive HTML5 `<canvas>` background and smooth slide-over authentication drawer, paired with the full catalog storefront (`/store`).
- **42 Hardware Products Across 6 Makers**: Local studio product photography, live search suggestions, category and brand filters, price range filtering, and saved wishlist items.
- **Email, Google & Telegram Authentication**: Email/password login and registration, Google and Telegram sign-in flows, and account linking/unlinking from Account Settings.
- **Optimistic Cart & Multi-Method Checkout**: Instant client-side cart updates backed by SQLite (local) or PostgreSQL (production), with guest cart merge on login and checkout support for Mastercard, Visa, PayPal, and Cash on Delivery.
- **Account & Store Preferences**: Profile photo upload (with default silhouette avatar), default shipping address, Light / Dark / System theme, and multi-currency formatting (`USD`, `EUR`, `GBP`, `THB`, `MMK`).
- **Admin Console**: Role-protected dashboard (`requireAdmin`) for store metrics, product CRUD, order fulfillment status updates, and registered customer directory.

## Project Structure

```text
knox/
├── public/
│   ├── favicon.svg
│   └── images/products/        # 42 product photographs
├── server/
│   ├── db/                     # SQLite / PostgreSQL adapter, catalog data, seeder
│   ├── middleware/             # JWT cookie session & admin role guards
│   ├── routes/                 # auth, oauth, products, cart, orders, payments, admin
│   ├── utils/                  # scrypt password hashing & token helpers
│   └── index.js                # Express server entry point
└── src/
    ├── api/                    # typed API client & optimistic cart helpers
    ├── context/                # theme, currency, motion, and wishlist state
    ├── pages/                  # HomePage & StorePage
    ├── components/
    │   ├── auth/               # AuthSlideOver, SocialAuthButtons, ProviderIcons
    │   ├── common/             # InteractiveCanvas, UserAvatar
    │   ├── layout/             # Header, MenuDrawer, Footer
    │   ├── modals/             # AccountSettings, GeneralSettings, About, Admin, Product
    │   └── store/              # HeroBanner, ProductCard, CartDrawer, PaymentBrandIcons
    ├── styles/                 # base, home, layout, store, admin stylesheets
    └── types/                  # TypeScript interfaces
```

## Local Setup

```bash
npm install
npm run dev
```

- Frontend dev server: `http://localhost:5173`
- Backend API server: `http://localhost:4000`

## Production Build

```bash
npm install --include=dev && npm run build
npm start
```

---

Developer: **Oakkar Thet Kyaw Oo**
