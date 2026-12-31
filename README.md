# TERRANOVA Web

**React + Vite frontend for TERRANOVA, a smart EV charging platform: a public landing page, a driver portal for finding, booking and paying for charging slots, and an operator admin console.**

[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![React Router 7](https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white)](https://reactrouter.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-OpenStreetMap-199900?logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Deployed on Vercel](https://img.shields.io/badge/Vercel-live-000000?logo=vercel&logoColor=white)](https://terranova-frontend-wheat.vercel.app)

**Live demo:** <https://terranova-frontend-wheat.vercel.app> (the backend runs on a free Render instance, so the first request after idle can take about a minute)
**Backend:** [terranova-backend](https://github.com/shraddha1727/terranova-backend) (Java 17, Spring Boot 3.5, MongoDB)

## Contents

- [Overview](#overview)
- [Tech stack](#tech-stack)
- [Key engineering decisions](#key-engineering-decisions)
- [Screenshots](#screenshots)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Demo credentials](#demo-credentials)
- [Routes](#routes)
- [Payments](#payments)
- [Motion and accessibility](#motion-and-accessibility)
- [Dev proxy](#dev-proxy)
- [Auth flow](#auth-flow)
- [Project structure](#project-structure)
- [Brand](#brand)
- [Deployment](#deployment)
- [Limitations and roadmap](#limitations-and-roadmap)
- [Author](#author)

## Overview

Finding a free EV charger, reserving it for a specific window, paying and then proving at the
station that the slot is yours is still a fragmented experience, and operators have little
visibility into how their points are used. TERRANOVA Web is the browser client for a platform
that joins those pieces up. Drivers search stations on an OpenStreetMap map, book 30 to 240
minute slots against live availability, pay with Razorpay, a wallet or a demo gateway, check in
with a QR code and watch a live charging session. Operators get a separate admin console for
stations, points, bookings, users, payments, complaints, feedback and revenue reports. The app
is a single React 19 SPA that talks to the Spring Boot API over axios with JWT auth, and every
page degrades gracefully when the API is unreachable.

The TERRANOVA website is one React app with three parts:

- **Landing page** (`/`): the public marketing site, with live network stats and a live station map.
- **Customer portal** (`/app/*`): where EV drivers find stations, book slots, pay (mock gateway), manage bookings, rate stations, raise complaints and edit their profile.
- **Admin dashboard** (`/admin/*`): the operator console for stations, charging points, bookings, users, payments, complaints, feedback and reports.

Drivers and admins sign in on the same page, `/login`, which has an **EV driver / Admin** toggle.

It talks to the Spring Boot backend in [terranova-backend](https://github.com/shraddha1727/terranova-backend). Endpoint paths, field names and enums are mirrored from the backend's DTOs into `src/lib/api.js` and `src/lib/constants.js`.

## Tech stack

| Concern | Library |
|---|---|
| Build / dev server | Vite 8 + React 19 (JavaScript) |
| Routing | react-router-dom 7 |
| HTTP | axios (JWT interceptor) |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`), theme tokens in `src/index.css` |
| Charts | recharts |
| Maps | react-leaflet + leaflet, using OpenStreetMap tiles (free, no API key) |
| Icons | lucide-react |
| Fonts | Space Grotesk (headings) + Inter (body), from Google Fonts |
| QR | `qrcode.react` to render check-in codes, `html5-qrcode` to scan them in the admin console |
| Lint | oxlint |

## Key engineering decisions

- **Role-based routing with a single guard (`src/admin/ProtectedRoute.jsx`).** One component
  protects both `/app/*` (role `USER`) and `/admin/*` (role `ADMIN`). Signed-out visitors are
  redirected to the matching login mode with the requested path in router state so they return
  to it after signing in; a signed-in account with the wrong role is sent to its own home
  instead of an error page.
- **Session handling in one axios instance (`src/lib/api.js`).** A request interceptor attaches
  the `Bearer` token from `localStorage`; a response interceptor clears the session on `401` and
  redirects to `/login?mode=user|admin&expired=1` based on the area the user was in. Login,
  register and change-password are explicitly excluded, so a wrong password never logs someone
  out. `errorMessage()` turns the backend's contract-format errors (including per-field
  `details`) into a single readable string used by every page.
- **Razorpay Checkout loaded on demand (`src/lib/razorpay.js`).** `checkout.js` is injected only
  when a user picks Razorpay, with a memoised loading promise so concurrent calls share one
  script tag. `openRazorpayCheckout()` wraps the SDK callbacks in a promise that resolves with the
  order/payment/signature triple for server-side verification and rejects with a typed
  `CheckoutDismissed` error, which the pay page uses to keep the slot held and offer a retry.
- **Payment options driven by the server.** `GET /payments/config` decides whether Razorpay is
  offered; the pay page falls back to the wallet, or to the demo gateway when the wallet balance is
  too low, so the same build works with or without gateway keys.
- **Booking rules shared with the UI (`src/portal/bookingRules.js`).** The 15-minute payment
  window and 30-minute cancellation cut-off live in one module used by countdowns, buttons and
  dialogs, so the client never offers an action the server will refuse. Slot pickers disable
  booked and past slots from `/points/{id}/availability`, and a `409` on booking refreshes
  availability instead of failing silently.
- **Lazy-loaded routes and explicit code splitting (`src/App.jsx`, `vite.config.js`).** Every
  page outside the landing page is a `React.lazy` chunk behind `Suspense`; heavy dependencies
  used only by lazy routes (recharts, react-leaflet, leaflet) are pre-bundled through
  `optimizeDeps` so the dev server does not reload mid-session.
- **Offline-tolerant pages.** The landing page shows fallback stats and an offline map overlay,
  admin pages render error states with a retry button, and polling (unread count every 30 s,
  live sessions every 3 to 5 s) is scoped to the components that need it.

## Screenshots

Screenshots coming soon.

<!-- add images under docs/screenshots and reference them here -->

## Getting started

```bash
git clone https://github.com/shraddha1727/terranova-frontend.git
cd terranova-frontend
npm install
cp .env.example .env        # optional; the default already points to localhost:8080
npm run dev                 # http://localhost:5173
```

Start the backend on `http://localhost:8080` so live data shows up. If the API is unreachable, every page still loads:

- The landing page shows fallback stats and an "offline" overlay on the map.
- The admin pages show error states with a **Try again** button.

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8080/api` | Base URL of the TERRANOVA API, with no trailing slash |

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server on port 5173 (this origin is allowed by the backend's CORS config) |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint with oxlint |

## Demo credentials

| Role | Email | Password | Login mode |
|---|---|---|---|
| EV driver (USER) | `shraddha@terranova.com` | `shraddha123` | `/login` (EV driver) |
| Administrator (ADMIN) | `admin@terranova.com` | `admin123` | `/login?mode=admin` (Admin) |

The backend seeds both accounts. The login page has a fill button for each.

- **Admin mode** requires role `ADMIN`. A USER account is rejected with a clear message and nothing is stored.
- **Driver mode** accepts USER accounts and goes to `/app`. If an ADMIN signs in here, they are sent to `/admin` with an info toast.
- New drivers can sign up at `/register`.

## Routes

### Public
| Route | Page |
|---|---|
| `/` | Landing page: hero, live stats (`GET /public/stats`), features, how it works, live station map (`GET /stations`, popups link to booking), for operators, mobile app, FAQ, footer. The nav shows **Log in / Sign up**, or **Go to dashboard** when signed in. |
| `/login` | Shared sign-in with an EV driver / Admin toggle (`?mode=admin` preselects Admin) |
| `/register` | Driver sign-up (`POST /auth/register`): client-side validation plus server `details` errors shown per field. On success the driver is signed in and sent to `/app`. |
| `/admin/login` | Redirects to `/login?mode=admin` |

### Customer portal (role USER)
| Route | Page |
|---|---|
| `/app` | Home: greeting, next booking (with **Pay now** and countdown if payment is pending), stats (bookings, upcoming, total spent), nearby/featured stations (uses geolocation when permission is granted) |
| `/app/stations` | Find stations: OSM map plus list, search (`q`), city chips, availability-coloured pins, "Use my location" (sorts by `distanceKm`) |
| `/app/stations/:id` | Station details: map, prices, hours, amenities, rating, charging points, reviews, OSM **Directions**, **Book** |
| `/app/book/:stationId?point=` | Booking: point, then date (next 7 days), then 30-minute start slots (booked and past slots disabled via `/points/{id}/availability`; opening hours respected), then duration (30-240 minutes in 15-minute steps, capped at the next booking or closing time), with a live amount, then `POST /bookings`. On a 409 it shows a message and refreshes availability. |
| `/app/pay/:bookingId` | Checkout with a 15-minute countdown. There are three options (see **Payments** below): **Razorpay** (test mode), **Terranova Wallet** (disabled with a top-up link if the balance is too low), and **Demo payment** (mock UPI / card with a "simulate failure" toggle). Retry after failure or dismissal. |
| `/app/bookings/:id/confirmed` | Confirmation receipt (transaction ref, method, amount), with a print button |
| `/app/bookings` | My bookings: Upcoming / Past / All tabs, with Pay now and Cancel (confirm dialog, server message on refusal, refund note on success) |
| `/app/bookings/:id` | Booking details:<br>• a check-in QR (`checkInCode`) with its time window and a demo **Check in myself** button on CONFIRMED bookings<br>• a link to the live session when CHECKED_IN or CHARGING<br>• **Download invoice** (PDF fetched with the Bearer header) once paid or refunded<br>• transactions, pay, cancel, receipt, rate station, report an issue |
| `/app/payments` | Payment history (`/payments/my`) with totals |
| `/app/wallet` | Terranova Wallet: balance card, transactions, top-up (₹200 / ₹500 / ₹1,000 / custom, between ₹100 and ₹10,000) via Razorpay or the demo top-up. `?topup=<amount>&return=<path>` jumps back to a pending payment. |
| `/app/bookings/:id/session` | Live charging session: start (optional starting battery % and capacity), polled every 3 s, animated state-of-charge ring, kWh / kW / elapsed / time left, Stop, then a completion summary with the invoice |
| `/app/notifications` | All notifications, an unread filter and mark all read. A bell in the portal nav polls the unread count every 30 s and opens a dropdown; clicking a notification marks it read and opens its booking. |
| `/app/support` | Rate a station (stars plus comments), raise a complaint (station optional), list of my complaints with admin responses |
| `/app/profile` | Edit name, phone and vehicle (`PUT /auth/me`); change password (a wrong current password shows an inline error and keeps you signed in); log out |

### Admin dashboard (role ADMIN)
| Route | Page |
|---|---|
| `/admin/dashboard` | KPI cards, bookings-by-status donut, 14-day revenue area chart, recent bookings |
| `/admin/stations` | Station table with search and status filter; create/edit modal with a Leaflet location picker and amenities tag input; status change; delete (a 409 explains that the station should be deactivated instead) |
| `/admin/stations/:id` | Station drawer for managing charging points: add, edit, change status, delete |
| `/admin/bookings` | Paged bookings with status (including CHECKED_IN and CHARGING), station and date-range filters; status update with confirmation; details drawer showing the check-in code, the session and an invoice download |
| `/admin/users` | Paged users with search and role filter; activate/deactivate toggle |
| `/admin/payments` | Paged payments with status filter and totals |
| `/admin/complaints` | Complaints with status filter; respond modal (status + admin response) |
| `/admin/feedback` | Reviews with star ratings, rating distribution, rating and station filters |
| `/admin/checkin` | Check-in by camera QR scan (`html5-qrcode`; handles a missing camera, denied permission and pages that are not https) or by typing the code → `POST /admin/bookings/checkin`. Shows the resulting booking or the server's reason for refusing. |
| `/admin/sessions` | Live charging sessions (`/admin/sessions/active`, polled every 5 s), with combined power and energy |
| `/admin/reports` | Revenue bar/line chart with date-range picker and presets, utilization chart and table, CSV exports |

## Payments

`GET /payments/config` decides which options the pay page offers:

- **Razorpay** (preferred). Checkout.js is loaded on demand. The flow is `POST /payments/razorpay/order`, then Razorpay Checkout opens with prefilled details and the brand colour `#1E5B4F`, then `POST /payments/razorpay/verify`. Closing the checkout window keeps the slot held. When `razorpayEnabled` is `false` the option is shown disabled with a note, and the page defaults to Wallet, or to Demo if the wallet balance is too low.
- **Terranova Wallet**: `POST /payments/wallet`. Refunds for wallet payments go back to the wallet.
- **Demo payment**: `POST /payments/mock` with UPI or CARD, with an optional simulated failure.

Wallet top-ups work the same way: Razorpay (`/wallet/topup/order` then `/wallet/topup/verify`) or the demo top-up (`/wallet/topup/mock`).

## Motion and accessibility

The landing page fades sections in as they scroll into view (IntersectionObserver), shows an animated charging graphic and has a scrolling trust strip. When `prefers-reduced-motion: reduce` is set, the scroll animation is skipped and all CSS animations and transitions are effectively switched off.

## Dev proxy

`vite.config.js` proxies `/api` to `VITE_PROXY_TARGET` (default `http://localhost:8080`) and strips `Origin`. This is useful when the dev server runs on a port that the backend's CORS list doesn't include.

In Git Bash, start it with `MSYS_NO_PATHCONV=1`, otherwise `/api` is rewritten into a Windows path:

```bash
MSYS_NO_PATHCONV=1 VITE_API_URL=/api npx vite --port 5174
```

## Auth flow

- There is one session at a time. The JWT is stored in `localStorage` (`tn_token`) along with the user (`tn_user`).
- An axios request interceptor adds `Authorization: Bearer <token>` to every request.
- `<ProtectedRoute role="USER|ADMIN">` guards `/app/*` and `/admin/*`:
  - Signed-out visitors go to the matching login mode and come back to the page they asked for after signing in.
  - A signed-in account with the wrong role is sent to its own home: a USER opening `/admin/*` lands on `/app`, an ADMIN opening `/app/*` lands on `/admin/dashboard`.
- On a `401` (expired or invalid token) the session is cleared and the browser goes to `/login?mode=user|admin&expired=1`, depending on the area.
  - Login, register and change-password errors never end the session.

## Project structure

```
src/
├── main.jsx                 # providers: ErrorBoundary → Router → Auth → Toasts
├── App.jsx                  # routes (admin pages are lazy-loaded)
├── index.css                # Tailwind v4 theme tokens + component classes
├── lib/
│   ├── api.js               # axios instance, interceptors, typed endpoint helpers, errorMessage()
│   ├── AuthProvider.jsx     # login (optional required role) / register / updateUser / logout
│   ├── contexts.js          # AuthContext, ToastContext, useAuth(), useToast(), RoleMismatchError
│   ├── useGeolocation.js    # browser location (silent when already permitted)
│   ├── useNow.js            # ticking clock for countdowns
│   ├── useAsync.js          # small data-fetching hook (loading/error/reload)
│   ├── constants.js         # enums from the API contract, chart colors
│   ├── format.js            # ₹ (en-IN) currency, dates, durations
│   └── csv.js               # client-side CSV Blob download
├── components/
│   ├── Logo.jsx
│   ├── ui/                  # Modal, Drawer, ConfirmDialog, Toasts, badges, skeletons, empty/error states, pagination, stars, TagInput, ErrorBoundary
│   ├── map/                 # Leaflet helpers (SVG marker icons) + LocationPicker
│   └── landing/             # Nav, Hero, PhoneMockup, StatsStrip, Features/HowItWorks, StationsSection, Marketing (operators, app, FAQ, CTA, footer)
├── pages/                   # Landing, NotFound, auth/ (AuthShell, Login, Register)
├── portal/                  # customer portal
│   ├── PortalLayout.jsx     # top nav (desktop) + bottom tab bar (mobile) + account menu
│   ├── components.jsx       # StationCard, BookingCard, AvailabilityPill, Countdown
│   ├── bookingRules.js      # 15-min pay window, 30-min cancel cutoff
│   └── pages/               # Home, Stations, StationDetail, Book, Pay, Confirmed, Bookings, BookingDetail, CancelBookingDialog, Payments, Support, Profile
└── admin/
    ├── AdminLayout.jsx      # collapsible sidebar (drawer on mobile) + top bar
    ├── ProtectedRoute.jsx   # role-aware guard used by both /app and /admin
    ├── components.jsx       # KpiCard, ChartCard, ChartTooltip, filters, Field, IconBtn
    └── pages/               # Dashboard, Stations (+ StationFormModal, StationDrawer), Bookings, Users, Payments, Complaints, Feedback, Reports
```

## Brand

| Token | Value |
|---|---|
| Primary green | `#1E5B4F` (`brand-600`) |
| Dark green | `#123A33` (`brand-800`) |
| Lime accents | `#B6F09C` (`lime-soft`), `#7ED957` (`lime-bright`) |
| Background | off-white `#F6F7F3` (`paper`) |
| Text | near-black `#0F1A17` (`ink`) |

## Deployment

The app is deployed on Vercel at <https://terranova-frontend-wheat.vercel.app>. `vercel.json`
rewrites every path to `/index.html` so client-side routes work on refresh. Set `VITE_API_URL`
in the Vercel project to the Render backend URL (with the `/api` suffix and no trailing slash);
the backend's `CORS_ALLOWED_ORIGINS` must include the Vercel origin.

## Limitations and roadmap

- **Cold starts.** The backend runs on Render's free tier, so the first request after idle can take about a minute; the UI shows loading states but does not yet explain the delay.
- **JWT in `localStorage`.** Tokens are readable by any script on the page. Moving to an httpOnly cookie would need matching changes on the backend.
- **No automated tests.** Pages are verified manually; component tests (Vitest + Testing Library) for the booking flow and `ProtectedRoute` are the first candidates.
- **Polling, not push.** Notifications and live sessions poll on an interval. Server-sent events or WebSockets would reduce traffic and latency.
- **Razorpay test mode only.** The checkout flow uses test keys; live mode is a configuration change on the backend.
- **Plain JavaScript.** The codebase is JSX without TypeScript; the API helpers in `src/lib/api.js` are the natural place to start adding types.

## Author

Built by [Shraddha](https://github.com/shraddha1727).
