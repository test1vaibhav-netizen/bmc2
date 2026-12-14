# Bun Makkhan Chai — Bareilly (Full-Stack Production Package)

Everything needed to deploy **Bun Makkhan Chai · Rampur Garden, Bareilly** live on **Vercel + Supabase + Razorpay + Gemini 2.5 Flash** in under 10 minutes.

## What's Included
- **`public/index.html`** (~419 KB, 85% lighter than inline preview) — Full 106-dish Zomato-style menu, official circular logo + upgraded header, 2.5D Courtyard POS Map, Story Booth, 1-Time Chai Snaps, Flash Drops, Adda Lounge, Verified UPI Checkout, 5% GST Breakdown, 80mm Thermal KOT & GST Bill Print, Rampur Garden Geofence Guardrail, and Staff Wall/Snaps Moderation.
- **`public/images/`** — All **106 custom studio WebP dish photos** + official circular logo (`logo.webp`) + category/hero assets, lazy-loaded with 1-year immutable CDN caching.
- **`public/qr-print-sheet.html`** (`/qr-cards`) — Ready-to-print A4 sheet of all **12 branded Table QR Tent Cards** (`TABLE 01` – `TABLE 12`).
- **`supabase/schema.sql`** — Complete PostgreSQL schema + Row-Level Security (RLS) + Supabase Realtime publication + `chai-snaps` Storage bucket.
- **`api/*.js`** — Zero-dependency Node 20+ Vercel serverless endpoints:
  - `/api/config` — Public runtime config (GSTIN, FSSAI, geofence, Supabase public URL, Razorpay Key ID).
  - `/api/chat` — Rate-limited **Gemini 2.5 Flash** Chai AI proxy (keeps your Gemini key 100% server-side).
  - `/api/staff-auth` & `/api/staff-action` — Server-side Staff PIN verification with signed HMAC-SHA256 bearer tokens for order updates, Flash Drops, Quick-86, and Wall/Snaps moderation.
  - `/api/create-payment`, `/api/verify-payment`, `/api/razorpay-webhook` — End-to-end **Razorpay UPI** checkout & HMAC signature verification.
  - `/api/snap-consume` — View-once tracking for Snapchat-style 1-Time Chai Snaps.
  - `/api/whatsapp-notify` — Optional WhatsApp Business Cloud API automated *"Order Ready"* alerts.
  - `/api/health` — Live integration diagnostics.

## 10-Minute Bareilly Launch Checklist
1. **Supabase (2 mins):** Create a free project at `supabase.com` → open **SQL Editor** → paste & run `supabase/schema.sql` → copy `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
2. **Vercel Deploy (3 mins):** Upload this folder to GitHub or run `npx vercel --prod` from this directory.
3. **Set Environment Variables in Vercel (3 mins):** Copy keys from `.env.example` into Vercel Project Settings → Environment Variables (`SUPABASE_*`, `GEMINI_API_KEY`, `STAFF_PIN`, `STAFF_SECRET`, `RAZORPAY_*`, `OUTLET_GSTIN`, `OUTLET_FSSAI`), then redeploy.
4. **Verify Live Integrations (1 min):** Visit `https://your-domain.vercel.app/api/health` to confirm all integrations show `true`.
5. **Print Table QRs (1 min):** Open `https://your-domain.vercel.app/qr-cards`, verify your live domain, and click **🖨️ Print A4 Sheet**.
