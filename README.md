# RuthyGlow

Nail studio site: bookings, ready-made press-on nails, pre-orders and an admin dashboard.
The plan and design rules are in [PLAN.md](PLAN.md).

## Run it

```bash
cp .env.example .env.local   # first time only, then fill it in
npm install
npm run db:up                # PostgreSQL in Docker, port 5434
npm run db:migrate
npm run db:seed              # starter content and the first admin; never overwrites existing data
npm run dev
```

Open http://localhost:3000. The dashboard is at `/admin`, with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env.local`.

| Command | What it does |
| --- | --- |
| `npm test` | Order, booking, payment and access tests, on a separate `ruthyglow_test` database |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm run build` | Production build. The database must be running: catalogue pages are prerendered from it |
| `npm run db:generate` | New migration after editing `server/db/schema.ts` |

## Where things are

- `features/<name>`: everything about one part of the shop (orders, bookings, catalog, payments, ...)
  - `components/`: its screens and forms
  - `hooks/`: one hook per API call, for example `useOrder`, `useSaveProduct`
  - `api/<name>.api.ts`: the axios calls the hooks use
  - `server/`: `controller.ts` (routes), `service.ts` (rules, database), `model.ts` (validation), `queries.ts` (cached reads for public pages; dashboard edits expire them)
  - `types.ts`: types taken from the server code, so both sides always agree
- `components/`: shared pieces (`ui` is shadcn/ui, `site`, `admin`, `shared`). `hooks/` and `lib/`: shared helpers
- `lib/http.ts`: the axios client for our API. `lib/query-keys.ts`: the names of all cached lists
- `server/`: database, sign-in, and `app.ts`, which joins the controllers

Lists: every list request is one page (`page`, `limit`, `q`, `sort`, `dir` and the feature's filters, see `lib/list.ts`).
`server/lib/paginate.ts` does the search, filters and order in the database; `hooks/use-table.ts` and
`components/admin/data-table.tsx` show it.

Forms: React Hook Form with shadcn fields (`components/shared/form-fields.tsx`). The Zod rules are in each feature's
`schemas.ts`, and the API checks requests with the same ones.

To add an API call: route in the feature's `server/controller.ts`, function in its `api` file, hook in `hooks`, then use the
hook in a component. `npm run lint` refuses `fetch`, and refuses axios or TanStack Query inside a component.

## Editing the site

Everything a visitor reads or sees comes from the dashboard: page text and photos (**Pages and text**), products,
collections, services, gallery, reviews, opening hours, prices for delivery and the booking deposit.
The sections and their original text are listed in `features/content/registry.ts`. Add a field there and it appears in the editor.
Short interface words, such as button and form labels, are in the code.

## Mobile Money (Fapshi)

Set `FAPSHI_API_USER`, `FAPSHI_API_KEY` and `FAPSHI_WEBHOOK_SECRET`, and restart. Checkout then offers Mobile Money
first, and bookings ask for the deposit set in the dashboard. Without keys, orders go to WhatsApp and no deposit is asked.
On the Fapshi dashboard, set the webhook to `https://<your-domain>/api/payments/fapshi/webhook` with the same secret.
Use `FAPSHI_ENV=live` for real payments. A link that is not paid within 24 hours cancels the order or booking and
releases the items or the time. To add another gateway, implement `features/payments/server/providers/types.ts`.

## Email and receipts (Resend)

Set `RESEND_API_KEY` and `MAIL_FROM` (an address on a domain verified in Resend). Customers get emails for new orders,
new bookings, receipts, confirmed visits, shipped orders, cancellations and password reset. The studio email in settings
gets new orders, bookings, payments and messages. Receipts are at `/receipt/order/<ref>` and `/receipt/booking/<ref>`
once a payment, or a booking, is confirmed.

## Signing in

People sign in or open an account with their email (a 6-number code) or with Google. Name, phone number and a password can be
added later under My account. While developing without Resend, codes are printed in the terminal.
For Google, create an OAuth client at https://console.cloud.google.com/apis/credentials with the redirect address
`<your site>/api/auth/callback/google`, then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` and restart.

## Photos (Cloudinary)

Set `CLOUDINARY_URL` (Cloudinary console, Settings, API Keys) and restart. The dashboard then sends photos straight
from the browser to Cloudinary's `ruthyglow` folder with a one-time signature; the secret stays on the server. Big photos are
made smaller first. Pages ask Cloudinary for the right size and file type through `components/shared/photo.tsx`, so
use that instead of `next/image`. Removing a photo from a product does not delete it from Cloudinary.

## Before going live

- Run `npm run db:migrate` on the live database before each deploy that adds a migration; the build reads from it
- Set `NEXT_PUBLIC_SITE_URL` and `BETTER_AUTH_URL` to the real domain before building
- Set `RESEND_API_KEY` and `MAIL_FROM`, or no email is sent, including password reset
- Set `CLOUDINARY_URL`, or keep `storage/uploads` on a disk that survives deploys: it holds photos added without Cloudinary
- Run behind a proxy that sets `x-forwarded-for`; the form limits depend on it
