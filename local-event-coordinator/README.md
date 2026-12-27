# Local Event & Vendor Logistics Coordinator

**Built by [Warring Digital Solutions](https://warringdigitalsolutions.com)**  
Production Domain: `https://events.warringdigitalsolutions.com`

A full-stack, mobile-first multi-vendor event logistics SaaS built with **Next.js (App Router, TypeScript, Tailwind CSS, Lucide icons)**, **Supabase (Auth, PostgreSQL, RLS, Realtime)**, **Google Gemini API**, and **Stripe Billing**, configured for deployment via **GitHub → Cloudflare Pages**.

---

## Features

### Phase 1: Core Workspace & Shared Views
- **Landing Page (`/`) & Auth (`/login`)**: Hero overview, Free vs. Pro pricing cards, and Supabase Magic Link + Email/Password authentication.
- **Host Events List (`/events`)**: Responsive grid of events with Free-tier limit enforcement (1 active event on Free, unlimited on Pro) and clean upgrade prompts.
- **Host Dashboard (`/events/[id]`)**: Real-time synced tabbed workspace:
  1. **Day-Of Run-of-Show Timeline**: Full CRUD with live status toggles (`Pending` → `In Progress` → `Done`).
  2. **Vendors & Checklists**: Vendor roster, arrival windows, power-needed badges, copyable zero-login magic links, and per-vendor setup checklists.
  3. **Floorplan**: Interactive touch-friendly venue floor/table planner.
  4. **Share & Export**: Vendor magic-link directory + Run-of-Show mobile & print views.
- **Zero-Login Vendor Magic-Link View (`/v/[share_token]`)**: Backed by secure `SECURITY DEFINER` PostgreSQL RPCs (`get_vendor_view` & `toggle_vendor_checklist_item`). Vendors see ONLY their arrival window, venue address (with Google Maps link), power requirement, optional Pro host business branding, and interactive setup checklist that syncs live to the host dashboard.
- **Run-of-Show Print/Share View (`/events/[id]/run-of-show`)**: Chronological day-of schedule + vendor arrival/contact sheet with `@media print` styling.

### Phase 2: Interactive Floorplan & AI Notes Parser
- **Interactive Venue Floor/Table Planner**: Responsive SVG canvas backed by `events.floorplan_json`, using React Pointer Events (`onPointerDown/Move/Up`) for smooth iPhone/iPad & desktop drag-and-drop, 20px snap-to-grid toggle, 9 preset item types (`round_table`, `rect_table`, `dessert_table`, `backdrop_arch`, `buffet`, `dj_booth`, `gift_table`, `power_outlet`, `entry_door`), compact item inspector (label, rotate 90°, link vendor, setup notes, delete), and debounced auto-save with live "Saving..." / "Saved" indicator.
- **AI-Assisted "Paste Your Notes" Parser (`POST /api/parse-notes`)**: Uses Google Gemini (`responseMimeType: "application/json"`) to extract vendors, timeline items, checklists, and logistics conflict alerts (overlapping arrivals, setup before venue/tables arrive, missing power notes) with checkbox preview and batch import into Supabase.

### Phase 3: Stripe Billing & Feature Gating
- **Checkout (`POST /api/stripe/checkout`)**, **Customer Portal (`POST /api/stripe/portal`)**, and **Webhook Sync (`POST /api/webhooks/stripe`)** using Edge-compatible Web Crypto signature verification (`constructEventAsync`).
- **Settings & Billing (`/settings/billing`)**: Plan status, active event usage meter, Upgrade/Manage Billing buttons, and Pro custom business name branding editor.

---

## Setup Guide

### 1. Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | `https://events.warringdigitalsolutions.com` (or `http://localhost:3000` locally) |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only service role key (used by `/api/webhooks/stripe`) |
| `GEMINI_API_KEY` | Google AI Studio / Gemini API key |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_live_...` or `sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret (`whsec_...`) |
| `STRIPE_PRICE_ID_PRO` | Stripe recurring monthly Price ID (`price_...`) for Pro plan |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (`pk_live_...` or `pk_test_...`) |

### 2. Supabase Database Setup
1. Open your Supabase project's **SQL Editor**.
2. Paste and execute the entire contents of [`supabase/schema.sql`](./supabase/schema.sql).
3. In **Authentication → URL Configuration**:
   - Set **Site URL** to `https://events.warringdigitalsolutions.com`.
   - Add Redirect URLs:
     - `https://events.warringdigitalsolutions.com/auth/callback`
     - `http://localhost:3000/auth/callback`

### 3. Stripe Setup
1. Create a recurring monthly product & price in Stripe for the **Pro** plan and copy its `price_...` ID to `STRIPE_PRICE_ID_PRO`.
2. Enable the **Stripe Customer Portal** in Stripe Dashboard → Settings → Billing → Customer Portal.
3. Add a Webhook endpoint pointing to:
   - `https://events.warringdigitalsolutions.com/api/webhooks/stripe`
   - Events to listen for:
     - `checkout.session.completed`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
4. Copy the signing secret (`whsec_...`) to `STRIPE_WEBHOOK_SECRET`.

### 4. Local Development
```bash
npm install
npm run dev
```

### 5. Deploy via GitHub → Cloudflare Workers (`@opennextjs/cloudflare`)
1. Push this repository to GitHub.
2. In **Cloudflare Dashboard → Workers & Pages → Create → Workers → Connect to Git**, select the repository.
3. Configure build settings:
   - **Build command**: `npm run cf:build`
   - **Deploy command**: `npx wrangler deploy`
   - `wrangler.toml` is already pre-configured with `main = ".open-next/worker.js"`, `[assets] directory = ".open-next/assets"`, and `compatibility_flags = ["nodejs_compat"]`.
4. Add all environment variables from `.env.example` under **Settings → Variables and Secrets**.
5. Under **Settings → Domains & Routes**, add custom domain `events.warringdigitalsolutions.com`.
