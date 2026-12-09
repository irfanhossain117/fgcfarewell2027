# Feni Govt. College — HSC Batch 2027 Farewell

Next.js 16 (App Router) + **Firebase Firestore** + built-in admin panel. Firebase Firestore is the only database used by this project.

## Premium redesign (2026-12-04) — mobile layout copied from Fragré de Riva

The whole site was redesigned to match the perfume shop's mobile layout, so it
looks like a premium boutique site, not a generated template:

- **Palette:** Navy `#0F2A44`, rich gold `#C9A227`, deep gold `#8A6D1B`,
  cream `#FAF6EF`, white `#FFFFFF`, ink `#1B2432`, and slate `#475069`.
  The public website stays on this fixed palette; the admin panel retains its
  separate theme control.
- **Type:** Cormorant Garamond serif display headings (same as the shop),
  Hind Siliguri body/Bangla. Gold eyebrow labels with wide tracking, gold
  divider rule under section headings.
- **Phone layout (the shop's pattern):** frosted sticky top bar with the
  crest in a gold ring; a **floating pill bottom nav** (Home / Program /
  gold raised Register / Status / Menu) on phones only; full-width stacked
  pill CTAs in the hero; 2-column info cards; TrustBar-style strip under
  the hero; "How it works" 3-step cards; deep navy CTA band;
  44px tap targets and 16px inputs (no iOS zoom).
- **Kept intact:** every route, form, API, admin panel, Firebase/Firestore
  flow and event-management features. Public branding, page copy, navigation,
  departments and visual theme are fixed in code; only essential event and
  registration controls remain editable in the admin panel.
- **Farewell footer:** a navy, FDR-inspired three-column footer with college
  identity, departments and quick links, followed by the Feni Government
  College HSC Batch 2027 Farewell Organising Committee copyright and designer
  credit. No shop contact, social or policy links are shown; Fragré de Riva
  appears only as the linked attribution in the designer credit.
- **Database:** MongoDB/Mongoose leftovers have been removed. The live data path uses Firebase Admin + Firestore only (see `.env.example`).
The public website always loads the fixed Navy / Gold / Cream palette. The public theme switch is disabled so saved browser theme preferences cannot alter the design; the admin panel keeps its separate theme control.

## Photos, videos & hero background (added 2026-12-04)

- **Gallery upload (Admin → Gallery photos & videos):** drag & drop photos/videos (or whole folders) onto the box, or press *Choose files* / *Choose folder*. Each file becomes a gallery item; add a caption with *Edit*, reorder with ↑ ↓, delete with the bin (the uploaded file is removed too). You can still paste any image link, video file link or **YouTube / Vimeo link** instead of uploading.
- **Photos** are shrunk in the browser (max 2000 px) and uploaded through the server. **Videos** (MP4 / WebM / MOV, up to 200 MB) go straight from the browser to Firebase Storage.
- **College logo, header identity and hero background** are static assets/content. Only essential event details, payment information and registration availability are editable under Admin → Event settings.
- **Firebase Storage:** Console → Build → Storage → *Get started* (new projects may ask for the Blaze plan; the free quota is plenty for a farewell site). Set `FIREBASE_STORAGE_BUCKET` if your bucket name does not end in `.firebasestorage.app`. Paste `storage.rules` into Storage → Rules.
- **Without Storage:** photos up to ~850 KB (after shrinking — almost every photo) are kept in Firestore and served from `/api/media/<id>`, so photo upload works on the free plan. Videos need Storage — or use a YouTube link.
- **Video upload fails with “Could not reach Firebase Storage”?** The bucket needs a CORS rule (the app tries to add one itself). Run once: `gsutil cors set cors.json gs://YOUR-BUCKET` with `[{"origin":["*"],"method":["PUT","GET","HEAD"],"responseHeader":["Content-Type"],"maxAgeSeconds":3600}]` saved as `cors.json`.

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
| **Event settings** | event date/time/countdown, venue, registration fee/deadline, bKash/Nagad numbers, committee help note, registration open/closed and closed notice. College identity, page copy, menu, departments, form options, footer and theme are static. |

Registration closes automatically after the deadline date (Bangladesh time) or when you switch it off.

## 4. Where things live
```
app/(site)/*            public pages (home, program, register, status, performance, attendees, gallery)
app/admin/*             admin panel (login + panel)
app/api/*               register / status / performances + admin CRUD
app/components/*        UI parts
app/globals.css         ALL styling; light/dark colours are the variables at the top
lib/siteConfig.ts       static public content + allowlisted Event settings fields
lib/collections.ts      fields of registrations, guests, schedule… (admin forms)
lib/firebase.ts         Firestore + Storage connection + collection names
lib/registration.ts     transactional registration locks, private tickets + one-time check-in
lib/audit.ts            protected activity log helpers
lib/security.ts         same-origin checks for admin mutations
lib/rateLimit.ts        shared Firestore-backed abuse protection
lib/storage.ts          server side of photo / video uploads
lib/uploadClient.ts     browser side of uploads (shrinks photos, shows progress)
app/components/admin/MediaUpload.tsx   the drag & drop box
firestore.rules         paste into Firebase Rules (deny all client access)
proxy.ts                protects /admin
public/crest.png        fixed college logo
```

## 5. Security and registration integrity

- **Unique private ticket:** every new registration receives a cryptographically random 128-bit `FGC27-...` ticket code. The ticket is stored server-side and has its own Firestore record. It is shown only to the registrant after submission / status lookup and to the admin panel; it is not displayed in the public attendee directory. The ticket can be printed or saved as PDF using the browser print dialog from both the registration success screen and Check Status.
- **Duplicate prevention:** one active registration is allowed for each roll + department pair, and a Transaction ID cannot be reused by another retained registration (including one marked Rejected). The checks and save now run inside one Firestore transaction with server-side uniqueness locks. Admin manual registration and admin edits use the same lock-aware code path.
- **Verified performance proposals:** only a confirmed registration can submit a performance proposal. The private ticket must belong to that exact registered name, roll and department; a ticket can have only one active proposal (a rejected proposal may be resubmitted).
- **One-time event check-in:** the admin Registrations screen can issue tickets to older records and check in a confirmed ticket once. Before pressing **Check in**, committee staff must compare the student's name and roll with their original physical college ID. Re-used tickets are rejected by the server.
- **Important identity limitation:** a unique ticket prevents duplicate ticket creation and repeat check-in, but it cannot prove who filled out the online form. This project currently has no SMS OTP provider or college-verified student roster. To verify the person before registration, configure phone OTP or import a college-verified roster and issue private single-use invitation codes. Do not treat the ticket code alone as proof of identity.
- **Private data:** public attendee pages no longer expose roll numbers. Phone numbers, sender numbers and Transaction IDs are not returned by the public status API. Status lookup requires roll + the registered mobile number, is rate-limited by both IP and roll, and never returns phone / sender / Transaction ID.
- **Abuse protection:** registration, status, performance and admin login endpoints use rate limits stored in Firestore so limits are shared across serverless instances, with a local fallback during database outages. Public forms also retain the hidden honeypot field.
- **Audit trail:** the protected Activity log records registration creation / edits / deletion, ticket issue / check-in, performance proposals, admin sign-in/out and site setting changes. Core registration actions write the event in the same Firestore transaction as the change.
- **Admin security:** the admin session is a signed, `httpOnly`, `Secure` (production), `SameSite=Strict` cookie with an 8-hour lifetime. State-changing admin endpoints reject cross-origin requests. Admin login requires a 14+ character password and a 32+ character `AUTH_SECRET`.
- **Security headers:** the app sends `nosniff`, frame protection, strict referrer policy, a restrictive Permissions Policy and HSTS in production.
- **Firestore / Storage rules:** publish `firestore.rules` and `storage.rules`; both deny all browser-side reads and writes. All database access must go through the server-side Firebase Admin SDK.
- **Rate-limit cleanup:** in Firebase Console → Firestore → Time-to-live, create a TTL policy on the `_security_rate_limits` collection using the `expiresAt` field. Requests continue to be rate-limited without TTL, but expired limiter documents otherwise remain stored.

Before deployment, copy `.env.example` to `.env.local` and set real credentials. Generate a strong signing secret with `openssl rand -hex 32`. Never commit `.env.local`, service-account JSON, passwords, or private keys.
