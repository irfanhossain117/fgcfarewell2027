# Feni Govt. College — HSC Batch 2027 Farewell

Next.js 16 (App Router) + **Firebase Firestore** + built-in admin panel. Uses its own Firebase project (separate from the shop's MongoDB).

## Premium redesign (2026-12-04) — mobile layout copied from Fragré de Riva

The whole site was redesigned to match the perfume shop's mobile layout, so it
looks like a premium boutique site, not a generated template:

- **Palette:** warm cream canvas `#F7F2EA`, charcoal ink, Fragré gold `#A88442`
  (light) / `#D9BC84` (dark), deep navy hero + footer — the college navy kept
  as the dark surface, gold as the accent. Dark mode mirrors the shop's
  dark navy + gold.
- **Type:** Cormorant Garamond serif display headings (same as the shop),
  Hind Siliguri body/Bangla. Gold eyebrow labels with wide tracking, gold
  divider rule under section headings.
- **Phone layout (the shop's pattern):** frosted sticky top bar with the
  crest in a gold ring; a **floating pill bottom nav** (Home / Program /
  gold raised Register / Status / Menu) on phones only; full-width stacked
  pill CTAs in the hero; 2-column info cards; TrustBar-style strip under
  the hero; "How it works" 3-step cards; deep emerald-navy CTA band;
  44px tap targets and 16px inputs (no iOS zoom).
- **Kept intact:** every route, form, API, admin panel, Firebase/Firestore
  flow and all editable Site Settings text. Only `app/globals.css`,
  `app/layout.tsx` (font), the header/footer/hero markup and the new
  `app/components/BottomNav.tsx` changed.
- **Build fix found while redesigning:** `lib/mongodb.ts` + `models/` were
  dead leftovers from an old Mongo version, imported nowhere, and
  `mongoose` was not in `package.json` — so the original zip failed
  `npm run build` type-check. Both files were deleted; the live data path
  is Firebase only (see `.env.example`). `npm run build` now passes
  (17/17 routes).
White theme, Dark theme and "match device" — visitors pick with the switch in the header; the admin sets the default.

## 1. Run locally
```bash
npm install
cp .env.example .env.local      # fill FIREBASE_*, ADMIN_PASSWORD, AUTH_SECRET
npm run dev                     # http://localhost:3000   (admin: /admin/login)
```

## 2. Deploy (Vercel)
Push to GitHub → import in Vercel → add the environment variables from `.env.example` → Deploy.

## Firebase setup (one time)
1. Firebase Console → project **FGC Farewell 2027** → Build → **Firestore Database** → Create database (production mode).
2. Firestore → **Rules** → paste the contents of `firestore.rules` (blocks all browser access) → Publish.
3. Project settings → **Service accounts** → *Generate new private key*. Put `project_id`, `client_email`, `private_key` into `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (Vercel env + `.env.local`).
Collections are created automatically on first save. Never commit the private key file.

## 3. What can be edited (no code needed) — /admin
| Admin page | Edits |
|---|---|
| Overview | totals, collected amount, quick links, CSV export |
| Registrations | confirm / reject / edit any field / add cash entries / delete / search / CSV |
| Performances | approve / reject / edit / delete |
| Program schedule, Guests, Gallery | add, edit, delete, reorder (↑ ↓) |
| Notices | add, edit, delete |
| **Site settings** | site name, logo, hero text, Bangla tagline, event date/time/venue/fee/deadline, bKash/Nagad numbers, help note, department / T-shirt / food / payment / performance lists, menu links, every page heading + empty-state text, footer, default theme, theme colours, registration open/closed |

Registration closes automatically after the deadline date (Bangladesh time) or when you switch it off.

## 4. Where things live
```
app/(site)/*            public pages (home, program, register, status, performance, attendees, gallery)
app/admin/*             admin panel (login + panel)
app/api/*               register / status / performances + admin CRUD
app/components/*        UI parts
app/globals.css         ALL styling; light/dark colours are the variables at the top
lib/siteConfig.ts       default text + the list of fields shown in Site settings  ← add a field here to make it editable
lib/collections.ts      fields of registrations, guests, schedule… (admin forms)
lib/firebase.ts         Firestore connection + collection names
firestore.rules         paste into Firebase Rules (deny all client access)
proxy.ts                protects /admin
public/crest.png        college logo (replace the file or change Logo URL in settings)
```

## 5. Security notes
- Admin login = `ADMIN_PASSWORD` env var, session is a signed httpOnly cookie. Change the password in Vercel env.
- Phone numbers and Transaction IDs are never shown publicly. Status lookup needs roll + phone.
- Rate limits + hidden honeypot field on all public forms; duplicate roll / TrxID are rejected.
- The old version had open Firestore rules (`allow read, write: if true`). Replace them with `firestore.rules`: all reads/writes now go through the server (Admin SDK), so the browser needs no access at all.
