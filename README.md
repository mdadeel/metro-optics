# Metro Optics

Storefront and admin panel for Metro Optics, an optical wholesaler and eyewear shop in Chattogram. Customers browse the catalogue, manage prescriptions and addresses, and place cash-on-delivery orders. Staff manage products, orders and customers in a lazy-loaded admin panel.

Live site: https://metro-optics.vercel.app

## Stack

| Area | What is used |
|---|---|
| App | React 19, Vite 7, React Router 7, plain JavaScript |
| Styling | Tailwind CSS 4 (`@tailwindcss/postcss`, legacy `tailwind.config.js` via `@config`) plus page CSS in `src/styles` |
| UI | Radix primitives (shadcn-style `src/components/ui`), lucide-react and Phosphor icons, sonner toasts |
| Forms | react-hook-form + zod (`src/lib/validators.js`) |
| State | Zustand stores (`src/stores`) and React Context providers (`src/context`). Both are live; see "Known limitations". |
| Backend | Firebase Auth (email/password, Google) and Cloud Firestore. Access control lives in `firestore.rules`. |
| Hosting | Vercel (`vercel.json`: SPA rewrite, asset caching) |
| Quality | ESLint 9, Vitest + Testing Library, GitHub Actions CI, Dependabot |

## Getting started

Requires Node.js 22 (Vite 7 needs 20.19+ or 22.12+).

```bash
cp .env.example .env.local   # then fill in values, or leave Firebase empty for demo mode
npm ci
npm run dev                  # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run lint` | ESLint |
| `npm test` | Vitest, run once (`npm run test:watch` to watch) |
| `npm run build` | Runs `prebuild` (writes `public/robots.txt`, `sitemap.xml`, `llms.txt`), then `vite build` |
| `npm run preview` | Serves `dist/` |

`npm run build` needs `VITE_APP_URL` to be a public `https://` origin, for example:

```bash
VITE_APP_URL=https://metro-optics.vercel.app npm run build
```

### Environment variables

See `.env.example`. Every `VITE_` variable is compiled into the browser bundle, so it is public. Never put a secret in one. The Firebase web config is a public project identifier; security comes from `firestore.rules`.

| Variable | Purpose |
|---|---|
| `VITE_FIREBASE_*` | Firebase web app config. If `API_KEY`, `AUTH_DOMAIN` or `PROJECT_ID` is missing, the app runs in demo mode. |
| `VITE_APP_URL` | Public origin used for canonical URLs, the sitemap and `llms.txt` |
| `VITE_USE_EMULATORS` | `true` connects `npm run dev` to the local Auth (9099) and Firestore (8080) emulators |

### Demo mode and Firebase mode

- **Demo mode** (no Firebase config): products come from local data, while orders, the cart and the signed-in demo user are kept in `localStorage`. Demo logins are defined in `src/stores/useAuthStore.js`. Registration and Google sign-in need Firebase.
- **Firebase mode**: real accounts and Firestore data. A user becomes an admin when their `users/{uid}` document has `role: 'admin'`. Users cannot set that on themselves; set it in the Firebase console.

## Orders

- In Firebase mode, checkout requires sign-in. Guests see a sign-in prompt (see "Known limitations and owner decisions").
- Cash on delivery is the only payment method. Card and PayPal show as "Coming soon" until a payment provider is integrated.
- Order documents use the shape documented in `src/lib/orders.js`. Statuses are stored lowercase: `pending`, `processing`, `shipped`, `delivered`, `cancelled`. New orders always start as `pending` with a server `createdAt`.

## Firestore rules

`firestore.rules` is versioned here and deployed by hand (it is not deployed from CI):

```bash
firebase deploy --only firestore:rules
```

Summary:

- `users/{uid}`: the owner or an admin can read. A user can create only their own doc with `role: 'customer'`, and cannot change `role`.
- `orders/{id}`: the owner or an admin can read. A signed-in user can create an order only for their own uid, with `status: 'pending'`, `createdAt == request.time`, `paymentMethod: 'cash-on-delivery'`, the allowed fields only, numeric non-negative totals and 1 to 50 items. Only admins can update or delete.
- `products`, `settings`: public read, admin write. Everything else is denied.

**Prices are not verified on the server.** Item prices and totals still come from the browser and are only type- and range-checked. Until server-side pricing exists, check an order's total against the catalogue before fulfilling it.

## Project structure

```
src/
  main.jsx            entry: providers, auth store init
  App.jsx             routes (storefront, /profile, lazy /admin)
  components/         shared components, layout/, ui/ (Radix wrappers), profile/
  pages/              route pages; admin/ and profile/ subfolders
  layouts/            StoreLayout, ProfileLayout
  stores/             Zustand stores (auth, cart, orders, products, wishlist, UI)
  context/            React Context providers still used by profile/admin pages
  lib/                orders, validators, constants, SEO helpers, utils
  config/firebase.js  Firebase initialisation (Auth, Firestore)
  styles/             Tailwind entry and page/admin CSS
scripts/              build helpers (generate-seo-assets.mjs runs as prebuild)
docs/                 notes (SEO)
.github/              CI workflow and Dependabot config
```

Tests live next to the code they cover (`*.test.js` / `*.test.jsx`).

## CI

`.github/workflows/ci.yml` runs `npm ci`, `npm run lint`, `npm test` and `npm run build` on pushes to `main` and on pull requests, with read-only repository permissions. Dependabot (`.github/dependabot.yml`) proposes npm and GitHub Actions updates weekly.

## Known limitations and owner decisions

- **Guest checkout**: either require sign-in for `/checkout`, or enable Firebase Anonymous Auth and sign guests in anonymously before they order. A `TODO(owner decision)` in `src/pages/Checkout.jsx` marks the spot.
- **Server-side pricing**: a Cloud Function or API route that recomputes totals from `products`.
- **Two state layers**: Context providers and Zustand stores overlap (auth, orders, products, cart, wishlist). In demo mode, a sign-in through the store is not seen by Context-based pages until a reload. Consolidating onto one layer is planned separately.
- Site settings are saved only in the admin's browser (`localStorage`), not in Firestore.
- Currency, tax (8.25%) and shipping rules are hard-coded in `src/lib/utils.js` and `src/stores/useCartStore.js`.

`AUDIT_REPORT.md` is an earlier report. It is superseded and kept for history only.
