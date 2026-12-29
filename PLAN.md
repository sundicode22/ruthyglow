# RuthyGlow: build plan

Nail studio website: **book** a service, **buy** ready-made (press-on) nails, **pre-order** upcoming
sets, and run all of it from one admin dashboard. Look and feel follows `design/`.

## 1. Design rules (from `design/`)

| Element | Rule |
| --- | --- |
| Type | Helvetica-style grotesque, regular weight, tight tracking. Bold only for the logo |
| Headings | Two tones: near-black first line, grey second line, with a small `/Section` label above |
| Colour | Plain white page, icy blue only for main buttons, small cards and the footer. Photos carry the colour |
| Shape | Photo tiles with ~16px corners, pill buttons, pill tags |
| Layout | One continuous white page: no page background, boxes or gaps between sections. Heading on the left, short right-aligned text and action on the right |
| Admin | Same font, colours and corners. shadcn `sidebar-07` shell, `dashboard-01` data table |

## 2. Stack

Next.js 16 (Cache Components) · Elysia at `/api` · Better Auth (email + password) · Drizzle ·
local PostgreSQL (Docker, port 5434) · TanStack Query + Table · shadcn/ui · axios.

```
app/(site)      public pages          server/db        schema, client, seed
app/(auth)      sign in / up / reset  features/<name>  api, hooks, components, server/{controller,service,model}
app/admin       dashboard             server/lib       auth guard, errors, mail, uploads
app/api         mounts Elysia         lib, hooks       axios client, formats, seo
```

Controllers only handle HTTP and validation. Services hold the rules and database work.

## 3. Main flows

**Order.** Product → size → cart → checkout → order saved and stock reserved in one transaction →
WhatsApp opens with the order written out → confirmation page. Prices always come from the database.

**Pre-order.** Same path. The product has an expected ship date, a limited number of slots and an
optional deposit %. The checkout shows what is due now and what is due later.

**Booking.** Service → date → free time slot → details → booking saved (no double booking, enforced in
the database transaction) → WhatsApp confirmation → admin confirms.

**Payment.** Fapshi (MTN MoMo / Orange Money) for orders, pre-order deposits and booking deposits, once its keys are in
`.env.local`. WhatsApp can stay as a second option. Webhooks are sent once only, so status is also checked when the
customer returns. A new gateway is one more file in `features/payments/server/providers`.

## 4. Pages

- **Public:** home, services, service detail, book, booking confirmation, shop, product, pre-orders,
  cart, checkout, order confirmation, gallery, about, contact, FAQ, size guide, search, privacy, terms,
  delivery and returns, 404
- **Account:** sign in, sign up, forgot / reset password, overview, orders, bookings, profile
- **Admin:** overview, orders, pre-orders, bookings, products, categories, services, gallery, reviews,
  customers, messages and subscribers, page visits, settings

## 5. SEO

Unique title, description and canonical per page · generated share images · `sitemap.xml` ·
`robots.txt` · web manifest · structured data (NailSalon, WebSite, Product with InStock / PreOrder,
Service, Breadcrumb, FAQ) · prerendered catalogue pages · `noindex` for account, checkout and admin.
Sample reviews are never put in structured data.

## 6. Tasks

- [x] 0. Read design, Next 16 docs, Fapshi docs; start local database
- [x] 1. Dependencies, shadcn components, theme, font, photos
- [x] 2. Database schema, migration, seed
- [x] 3. Better Auth, Elysia app, modules
- [x] 4. Typed client, query hooks, cart
- [x] 5. Public pages
- [x] 6. Booking, cart, checkout, pre-order, confirmation
- [x] 7. Sign in and customer account
- [x] 8. Admin dashboard
- [x] 9. SEO and page-visit tracking
- [x] 10. Checks: types, lint, build, API flow tests, screenshots on desktop and mobile

### Second round

- [x] 11. Logo, icons and email logo
- [x] 12. Page text and photos editable in the dashboard, with checks and a reset
- [x] 13. Home page: announcement, how it works, collections, why us, in the box, questions, visit us, closing banner
- [x] 14. Every control from shadcn/ui
- [x] 15. Checkout and booking in steps, with order progress
- [x] 16. Fapshi for orders and booking deposits; unpaid links release stock and times
- [x] 17. Receipts on screen, in print and by email
- [x] 18. Email with Resend

### Third round

- [x] 19. Cloudinary for photos, with signed uploads from the browser
- [x] 20. Photo uploader: drop, paste, progress, retry, order

### Fourth round

- [x] 21. Feature folders for screens, hooks, API calls and server code
- [x] 22. A custom hook for every API call, axios as the only HTTP client, both enforced by lint

### Fifth round

- [x] 23. Preloaded product pages, page and section motion
- [x] 24. Every form with React Hook Form, Zod and shadcn fields; same rules on the server
- [x] 25. Sign in with Google or an email code; details and password later
- [x] 26. shadcn selects, date, date range and time pickers
- [x] 27. Pages, search, filters and order on the server for every list
- [x] 28. Photos of Black women's hands across products, services, gallery and pages
