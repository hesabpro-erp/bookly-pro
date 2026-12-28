# Bookly Pro — منصة حجز المواعيد

Arabic-first appointment booking platform: marketing landing page, a full operations dashboard for the platform admin, and two phone-role apps (service provider and customer). Server-rendered, RTL, zero runtime dependencies.

Built as App 17 of the 20-dashboard set, reusing the Hesab Pro shell (same layout system, auth and seeding idiom) with a crimson `#e11d48` + teal `#0e6b5f` palette.

## Run

```bash
node --version   # needs Node 22+ (uses the built-in node:sqlite)
npm start        # http://localhost:3000
```

The SQLite database is created and seeded automatically on first start (`data/bookly.db`). Delete the `data/` folder to reseed from scratch. Port comes from `PORT` (default 3000).

## Demo logins

| Role | Email | Password | Lands on |
| --- | --- | --- | --- |
| مديرة المنصة (admin) | `admin@booklypro.app` | `admin1234` | `/app` — full dashboard |
| مقدم خدمة (staff) | `staff@booklypro.app` | `staff1234` | `/m/provider` — provider phone app |
| عميل (customer) | `customer@booklypro.app` | `customer1234` | `/m/customer` — customer phone app |

Quick links for review: `/login/demo/admin`, `/login/demo/staff`, `/login/demo/customer`.

Roles are enforced on the server: the dashboard rejects the staff and customer roles, and the phone apps reject the admin. Sessions are signed cookies (`HttpOnly`, `SameSite=Lax`).

## Screens

| # | Screen | Route |
| --- | --- | --- |
| 1 | Landing page | `/` |
| 2 | Sign in | `/login` |
| 3 | Dashboard (overview) | `/app` |
| 4 | Service catalog | `/app/catalog` |
| 5 | Provider profile | `/app/profile` |
| 6 | Calendar | `/app/calendar` |
| 7 | Booking | `/app/booking` |
| 8 | Payment / deposit | `/app/payments` |
| 9 | Reschedule / cancel | `/app/reschedule` |
| 10 | Waitlist | `/app/waitlist` |
| 11 | Reminders | `/app/reminders` |
| 12 | Reviews | `/app/reviews` |
| 13 | Reports | `/app/reports` |
| 14 | Admin settings | `/app/admin` |
| 15 | Provider phone app | `/m/provider` |
| 16 | Customer phone app | `/m/customer` |

Screenshots of every screen are in `docs/screenshots/` (`01`–`16`, plus `r-*.png` responsive shots at 360, 390, 768, 1024, 1440 and 1920 wide).

## Stack

- Node 22, no dependencies — `node:http`, `node:sqlite`, `node:crypto`
- Server-side HTML rendering in `src/views/`, one file per surface (`landing`, `login`, `admin`, `mobile`, shared `layout`)
- Hand-written CSS design system in `public/styles.css`: tokens (colour scales, spacing `--s1..--s8`, radii, shadows), then the shells, then component blocks. No framework, no build step.
- Fonts served locally from `public/fonts/`

## Structure

```
server.js              routing, sessions, form handling
src/db.js              sqlite connection + auto-seed on first run
src/seed.js            demo data (services, providers, bookings, payments, reviews…)
src/auth.js            cookie sessions, password hashing, role guards
src/queries.js         all read queries behind the screens
src/format.js          Arabic date, currency (ج) and number formatting
src/views/*.js         layout, landing, login, admin, mobile
public/styles.css      design system
public/img/            photography (see credits)
scripts/screenshot.sh  regenerates docs/screenshots
```

## Data

Every screen is backed by seeded rows, and the headline numbers are computed from those rows rather than typed in:

- 2,300 customers, 725+ bookings, 58 bookings today, rating 4.9 (240 reviews: 216×5★ and 24×4★)
- 6 service providers with photos and ratings, 4 service categories (قص شعر 150 ج، مانيكير 200 ج، صيانة تكييف 350 ج، استشارة 500 ج)
- Payments, deposits, reschedules, a waitlist, reminder log and review moderation queue
- Dates are generated relative to the current day, so "today" is always today when the app runs

## Responsive

Checked at 360, 390, 768, 1024, 1440 and 1920 px. The nav collapses to a sheet below 1024, the hero stacks, KPI tiles go from three-up to a scrollable row, wide tables scroll horizontally inside their card (and collapse to stacked rows below 640), and nothing overflows the viewport at any of those widths.

## Photography

All photographs are from Pexels (free licence, no attribution required — credited here anyway), downloaded into `public/img/` and resized for the web. Nothing is hotlinked.

Pexels photo IDs: 4952620, 13138585, 6135695, 33671149, 7643802, 20302331, 16122133, 5463580, 8439657, 38194470, 18483777, 5970246, 7750124, 34930141.

## Notes

- Sidebar labels stay in English to match the approved mockup; everything else is Arabic RTL.
- The phone-role screens keep the emoji the mockup shows; every other surface uses SVG icons and real photography.
- Demo credentials are seeded in plain sight on the sign-in page, which is intentional for review.
