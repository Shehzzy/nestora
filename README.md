# Nestora: MERN Real Estate Platform

A complete property portal: buyers search homes, plots and commercial space on a list or a live map, save favourites and contact agents. Agents manage listings and enquiries from a dashboard. Admins review every listing before it goes live.

**Stack:** MongoDB · Express 5 · React 19 · Node.js · Mongoose · React Router 7 · Tailwind CSS v4 · Leaflet / React-Leaflet (OpenStreetMap) · Zod · JWT (httpOnly cookies)

## Features

**Buyers and tenants**
- Home-page search: buy or rent, area, city, type and budget
- Search filters:
  - purpose, keyword, city, type, price range, bedrooms
  - area in marla, kanal, sq ft or sq yd
  - sort order
- Filters live in the URL, so searches can be shared and bookmarked.
- **Map view:** price-pill markers on an OpenStreetMap map. Hovering a card highlights its pin, and pins have popups.
- Listing page:
  - photo gallery and key facts
  - features, description and a location map
  - agent card with call and email buttons
  - enquiry form
  - similar properties
- Prices shown the local way: **PKR 1.25 Crore**, **85 Lakh**, **1.85 Lakh /month**
- Save listings (heart button everywhere) and see your sent enquiries with their status

**Agents** (`/agent`)
- Stats: live listings, in review, total views, new enquiries
- Create and edit listings with:
  - photo URLs (reorder, choose the cover)
  - features (suggested or custom)
  - a click-to-place map pin
  - live PKR formatting
- Status workflow: mark as sold or rented, archive, or relist
- Rejected listings show the reviewer's reason, and editing resubmits them.
- Enquiries inbox with email and phone links and New / Contacted / Closed status

**Admins** (`/admin`)
- Overview: review queue, live listings, users by role, enquiries, and listings by city
- Moderation:
  - approve, or reject with a reason (one-click common reasons)
  - unpublish, archive or restore
  - feature on the home page
- Admin listings are published immediately.

## Engineering highlights

- **Moderation workflow as data:** allowed status changes per role live in one tested table (`canTransition`). For example, agents can't approve their own listings, and only sale listings can be marked sold.
- **Re-review on meaningful edits:** if an agent changes the title, description, price, photos, purpose, type or location of a live listing, it goes back to review automatically. Small edits (e.g. bedrooms) don't.
- **Safe public search:** `buildListingFilter` whitelists every parameter. It always forces `status: 'approved'`, escapes regex input and validates map bounds. Hidden listings return 404 to everyone except their owner and admins.
- **Area normalisation:** every listing stores `areaSqft`, so you can search "5–10 marla" against listings entered in kanal or sq ft. (1 marla = 225 sq ft, the common housing-society convention, and 1 kanal = 20 marla.)
- **Enquiry spam protection:** rate limited per IP, with duplicate detection (same email and listing within 10 minutes), and agents can't enquire about their own listings.
- **No image assets needed for the map:** markers are Leaflet `divIcon` price pills, which avoids the usual bundler marker-icon breakage.
- **Security:**
  - bcrypt password hashing and JWT in httpOnly SameSite cookies
  - rate-limited auth, plus Helmet headers
  - Zod validation, with image URLs restricted to `https://`
  - role-based authorisation; the agent's email and phone are only exposed on live listings
- **Unit tests** for PKR formatting, area conversion, slugs, search filter building, the status workflow and re-review rules (`npm test`).

## Getting started

Requirements: **Node.js 20.19+** and **MongoDB** (local, or a free MongoDB Atlas cluster).

```bash
npm run install:all                      # installs root, server and client
cp server/.env.example server/.env       # then edit MONGO_URI / JWT_SECRET
npm run seed                             # demo listings, agents and enquiries
npm run dev                              # API on :5000, web app on :5173
```

Open http://localhost:5173.

### Demo accounts (created by the seed)

| Role  | Email             | Password    |
| ----- | ----------------- | ----------- |
| Buyer | buyer@nestora.dev | Buyer@1234  |
| Agent | agent@nestora.dev | Agent@1234  |
| Admin | admin@nestora.dev | Admin@12345 |

The seed creates 19 listings in Lahore, Karachi and Islamabad. They cover every status:
- live and featured
- in review
- rejected
- sold and rented

It also creates enquiries and saved properties. All agents, agencies, prices and listings are fictional demo data; photos come from Unsplash. Map tiles © OpenStreetMap contributors. For production traffic, use a tile provider that fits OpenStreetMap's usage policy.

### Production build

```bash
npm run build      # builds the React app into client/dist
npm start          # Express serves the API and the built app on :5000
```

### Ideas for extending it

- Photo uploads to Cloudinary or S3, instead of pasting URLs
- Email notifications to agents for new enquiries (e.g. Resend or Nodemailer)
- Saved searches with alerts

## API

| Method | Endpoint | Access | Description |
| ------ | -------- | ------ | ----------- |
| POST | `/api/auth/register` | Public | Sign up as buyer or agent |
| POST | `/api/auth/login` · `/logout` | Public | Sign in / out (cookie) |
| GET / PATCH | `/api/auth/me` | Signed in | Current user / update profile, agency, password |
| GET | `/api/listings` | Public | Search (filters, sort, pagination; `view=map` for pins) |
| GET | `/api/listings/meta` · `/featured` | Public | City counts / featured listings |
| GET | `/api/listings/:slug` | Public* | Listing detail (*hidden ones: owner/admin only) |
| GET | `/api/listings/mine` · `/mine/stats` | Agent | Own listings with enquiry counts / stats |
| GET | `/api/listings/manage/:id` | Agent / Admin | Listing for editing |
| POST · PUT | `/api/listings` · `/:id` | Agent / Admin | Create / update |
| PATCH | `/api/listings/:id/status` | Agent / Admin | Workflow transitions |
| GET | `/api/listings/admin/all` · `/admin/stats` | Admin | Moderation list / platform stats |
| PATCH | `/api/listings/:id/featured` | Admin | Toggle featured |
| POST | `/api/enquiries` | Public (rate limited) | Contact the agent |
| GET | `/api/enquiries` | Agent / Admin | Inbox |
| GET | `/api/enquiries/sent` | Signed in | Enquiries I sent |
| PATCH | `/api/enquiries/:id` | Agent / Admin | Update status |
| GET · POST | `/api/favorites` · `/:id` | Signed in | Saved listings / toggle |

## Project structure

```
nestora/
├── server/src/
│   ├── lib/listings.js    formatting, filters, workflow (pure, tested)
│   ├── models/            User (+favorites, agency), Listing, Enquiry
│   ├── controllers/       listings, enquiries, favorites, auth
│   ├── routes/ middleware/ config/ seed/
├── server/tests/
└── client/src/
    ├── components/listings/  ListingCard, ListingMap (Leaflet), PinMap
    ├── context/              Auth, Toasts, Favorites
    └── pages/                Home, Search, ListingDetail, Saved,
                              agent/ (Dashboard, ListingEditor, Enquiries), admin/ (Overview, Listings)
```
