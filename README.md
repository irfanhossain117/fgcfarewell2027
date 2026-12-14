# FGC Farewell 2027

Next.js 16 + Firebase (Firestore and Storage). Runs on free tiers (Vercel Hobby + Firebase Spark).

## Setup
1. `cp .env.example .env.local` and fill it in (Firebase service account, `ADMIN_PASSWORD`, `AUTH_SECRET`).
2. Deploy `firestore.rules` and `storage.rules` (deny all direct client access; the server uses the Admin SDK).
3. `npm install && npm run dev`, then open `/admin`.

## Theme: "Lal Iṭ" (red brick)
Colours come from the college: brick red `#A8292B` (main building), crest sky-blue `#12A0DC` / deep `#0A2E45`, chalk background `#F3F7FA`. Fonts: Fraunces, Figtree, Hind Siliguri (Bengali). The arched window is the repeated shape. Public site is always light; only admin has dark mode. Tokens are at the top of `app/globals.css`.

## Verification (all free)
- **College list** (`/admin/roster`): paste the official students (roll, name, department). Once saved, only listed rolls can register; name mismatches are flagged. Empty list = open registration.
- **Payments**: bKash/Nagad need a sender number and an 8–16 character alphanumeric Transaction ID. Each Transaction ID, roll+department and ticket is single-use (Firestore transactions).
- **Ticket**: short number like `FGC-7K4Q-9M2X` (easy to type, works from a screenshot with no internet). The QR is optional: Admin → Event settings → Ticket.
- **ID card photo**: optional at registration; kept privately in Firestore, visible only to admins.
- **Photo albums** (`/albums`): Admin → Photo albums, paste a Google Drive folder link (shared as "Anyone with the link can view"). Photos stay in Drive, so no storage server is needed.
- **Form lists**: departments, sections and gender options are edited in Admin → Event settings.
- **Door check-in** (`/admin/verify`): the QR opens that ticket's check-in page after admin login; one check-in per ticket.
- **Bots**: rate limits, honeypot, minimum-time check.
- **Admin**: signed session cookie, same-origin checks, audit log.
