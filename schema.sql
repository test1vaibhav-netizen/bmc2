-- ============================================================================
-- Bun Makkhan Chai — Bareilly | Production Supabase Schema (PostgreSQL + Realtime)
-- Run this entire file once in Supabase SQL Editor (Project -> SQL Editor -> New Query)
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Live Outlet State (singleton row id = 'bareilly-main')
create table if not exists public.outlet_state (
  id text primary key default 'bareilly-main',
  happy_hour_active boolean not null default false,
  sold_out_ids text[] not null default '{}',
  flash_drop jsonb not null default '{"active":false}'::jsonb,
  daily_counter_code text not null default '4821',
  daily_table_token text not null default '',
  geofence_enforced boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.outlet_state (id) values ('bareilly-main')
on conflict (id) do nothing;

-- 2. Live Dine-In & Takeaway Orders
create table if not exists public.orders (
  id text primary key,
  table_number text not null default '04',
  guest_name text not null default 'Guest',
  guest_phone text default '',
  order_type text not null default 'dine-in' check (order_type in ('dine-in', 'takeaway')),
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(10,2) not null default 0,
  cgst numeric(10,2) not null default 0,
  sgst numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  payment_mode text not null default 'UPI',
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'cash_due')),
  razorpay_order_id text,
  razorpay_payment_id text,
  status text not null default 'Pending' check (status in ('Pending', 'Preparing', 'Ready', 'Served', 'Cancelled')),
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_table_status on public.orders (table_number, status);

-- 3. Table Help / Service Requests (Water, Tissue, Bill, Call Waiter)
create table if not exists public.table_requests (
  id uuid primary key default gen_random_uuid(),
  table_number text not null,
  request_type text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. Adda Lounge: Opt-In Table Mood Beacons
create table if not exists public.table_presence (
  table_number text primary key,
  nickname text not null default 'Chai Lover',
  mood text not null default 'Open to Gup Shup ☕',
  opted_in boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 5. Adda Lounge: Double Opt-In Mutual Chai Sparks
create table if not exists public.chai_sparks (
  id uuid primary key default gen_random_uuid(),
  from_table text not null,
  to_table text not null,
  note text default '',
  created_at timestamptz not null default now(),
  unique (from_table, to_table)
);

-- 6. Adda Lounge: Digital Chai Wall Notes
create table if not exists public.wall_notes (
  id uuid primary key default gen_random_uuid(),
  table_number text not null,
  text text not null check (char_length(text) <= 140),
  color text not null default 'yellow',
  cheers integer not null default 1,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. Adda Lounge: Snapchat-Style 1-Time View Chai Snaps
create table if not exists public.wall_snaps (
  id uuid primary key default gen_random_uuid(),
  table_number text not null,
  caption text not null default '' check (char_length(caption) <= 90),
  storage_path text,
  photo_url text,
  photo_key text default 'chai',
  duration_sec integer not null default 5 check (duration_sec in (5, 8)),
  viewed_by text[] not null default '{}',
  reactions jsonb not null default '{"🔥":0,"☕":1,"💛":0,"😂":0}'::jsonb,
  is_deleted boolean not null default false,
  expires_at timestamptz not null default (now() + interval '4 hours'),
  created_at timestamptz not null default now()
);

-- 8. Adda Lounge: Courtyard Jukebox Votes & Song Dedications
create table if not exists public.jukebox_events (
  id uuid primary key default gen_random_uuid(),
  song_id text not null,
  song_title text not null,
  from_table text not null,
  to_table text,
  dedication_note text default '',
  votes integer not null default 1,
  created_at timestamptz not null default now()
);

-- 9. Adda Pass Loyalty Guests
create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text unique not null,
  birthday text default '',
  code text unique not null,
  points integer not null default 50,
  stamps text[] not null default '{"Kadak Chai"}',
  visits integer not null default 1,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.outlet_state enable row level security;
alter table public.orders enable row level security;
alter table public.table_requests enable row level security;
alter table public.table_presence enable row level security;
alter table public.chai_sparks enable row level security;
alter table public.wall_notes enable row level security;
alter table public.wall_snaps enable row level security;
alter table public.jukebox_events enable row level security;
alter table public.guests enable row level security;

-- Public read policies (guests see menu state, live social lounge, and their orders)
create policy "Public read outlet_state" on public.outlet_state for select using (true);
create policy "Public read orders" on public.orders for select using (true);
create policy "Public insert orders" on public.orders for insert with check (true);
create policy "Public read table_requests" on public.table_requests for select using (true);
create policy "Public insert table_requests" on public.table_requests for insert with check (true);
create policy "Public all table_presence" on public.table_presence for all using (true) with check (true);
create policy "Public all chai_sparks" on public.chai_sparks for all using (true) with check (true);
create policy "Public read wall_notes" on public.wall_notes for select using (is_deleted = false);
create policy "Public insert wall_notes" on public.wall_notes for insert with check (true);
create policy "Public update wall_notes cheers" on public.wall_notes for update using (true);
create policy "Public read wall_snaps" on public.wall_snaps for select using (is_deleted = false and expires_at > now());
create policy "Public insert wall_snaps" on public.wall_snaps for insert with check (true);
create policy "Public read jukebox" on public.jukebox_events for select using (true);
create policy "Public insert jukebox" on public.jukebox_events for insert with check (true);
create policy "Public read guests" on public.guests for select using (true);
create policy "Public insert guests" on public.guests for insert with check (true);

-- Note: Privileged mutations (outlet_state updates, order status updates, wall moderation,
-- snap self-destruct deletion) are performed via Vercel Serverless API routes using
-- SUPABASE_SERVICE_ROLE_KEY after verifying the HMAC-signed Staff session token.

-- ============================================================================
-- REALTIME PUBLICATION
-- ============================================================================
alter publication supabase_realtime add table
  public.outlet_state,
  public.orders,
  public.table_requests,
  public.table_presence,
  public.chai_sparks,
  public.wall_notes,
  public.wall_snaps,
  public.jukebox_events;

-- ============================================================================
-- STORAGE BUCKET FOR 1-TIME CHAI SNAPS
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('chai-snaps', 'chai-snaps', true)
on conflict (id) do nothing;

create policy "Public read chai-snaps" on storage.objects
for select using (bucket_id = 'chai-snaps');

create policy "Public upload chai-snaps" on storage.objects
for insert with check (bucket_id = 'chai-snaps');
