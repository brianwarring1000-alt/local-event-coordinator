-- ============================================================================
-- Local Event & Vendor Logistics Coordinator
-- Branded by Warring Digital Solutions (https://warringdigitalsolutions.com)
-- Supabase PostgreSQL Schema, RLS Policies, Triggers, Secure RPCs & Realtime
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  business_name text not null default '',
  stripe_customer_id text,
  plan_tier text not null default 'free' check (plan_tier in ('free', 'pro')),
  subscription_status text not null default 'none' check (
    subscription_status in ('active', 'trialing', 'past_due', 'canceled', 'none')
  ),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_stripe_customer_id
  on public.profiles(stripe_customer_id)
  where stripe_customer_id is not null;

-- Events
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  event_date date not null,
  venue_name text not null default '',
  venue_address text not null default '',
  host_phone text not null default '',
  is_archived boolean not null default false,
  floorplan_json jsonb not null default '{"canvas":{"width":1200,"height":800,"grid_size":20,"unit_label":"ft"},"items":[]}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_events_owner_id on public.events(owner_id);
create index if not exists idx_events_event_date on public.events(event_date);

-- Event Vendors
create table if not exists public.event_vendors (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  role text not null default '',
  contact_phone text not null default '',
  arrival_window_start text not null default '',
  arrival_window_end text not null default '',
  power_needed boolean not null default false,
  checked_in boolean not null default false,
  checked_in_at timestamptz,
  share_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create index if not exists idx_event_vendors_event_id on public.event_vendors(event_id);
create index if not exists idx_event_vendors_share_token on public.event_vendors(share_token);

-- Timeline Items (Run-of-Show)
create table if not exists public.timeline_items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  vendor_id uuid references public.event_vendors(id) on delete set null,
  title text not null,
  start_time text not null default '',
  end_time text not null default '',
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'done')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_timeline_items_event_id on public.timeline_items(event_id);
create index if not exists idx_timeline_items_vendor_id on public.timeline_items(vendor_id);

-- Checklist Items
create table if not exists public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  vendor_id uuid references public.event_vendors(id) on delete set null,
  label text not null,
  is_completed boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_checklist_items_event_id on public.checklist_items(event_id);
create index if not exists idx_checklist_items_vendor_id on public.checklist_items(vendor_id);

-- ============================================================================
-- 2. TRIGGERS: AUTO-CREATE PROFILE & ENFORCE FREE TIER EVENT LIMIT
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, business_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'business_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Database-level enforcement of Free tier 1 active event limit
create or replace function public.enforce_free_tier_event_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan_tier text;
  v_sub_status text;
  v_active_count int;
begin
  -- Allow inserting archived events or unarchiving check separately
  if new.is_archived = true then
    return new;
  end if;

  select plan_tier, subscription_status
  into v_plan_tier, v_sub_status
  from public.profiles
  where id = new.owner_id;

  if v_plan_tier = 'pro' and v_sub_status in ('active', 'trialing') then
    return new;
  end if;

  select count(*)
  into v_active_count
  from public.events
  where owner_id = new.owner_id
    and is_archived = false
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

  if v_active_count >= 1 then
    raise exception 'Free tier is limited to 1 active event. Archive an existing event or upgrade to Pro.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_free_tier_event_limit on public.events;
create trigger trg_enforce_free_tier_event_limit
  before insert or update of is_archived on public.events
  for each row execute procedure public.enforce_free_tier_event_limit();

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_vendors enable row level security;
alter table public.timeline_items enable row level security;
alter table public.checklist_items enable row level security;

-- Profiles policies
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Events policies
drop policy if exists "Owners can select own events" on public.events;
create policy "Owners can select own events"
  on public.events for select
  to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "Owners can insert own events" on public.events;
create policy "Owners can insert own events"
  on public.events for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "Owners can update own events" on public.events;
create policy "Owners can update own events"
  on public.events for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "Owners can delete own events" on public.events;
create policy "Owners can delete own events"
  on public.events for delete
  to authenticated
  using (auth.uid() = owner_id);

-- Event Vendors policies
drop policy if exists "Owners can full-CRUD own event vendors" on public.event_vendors;
create policy "Owners can full-CRUD own event vendors"
  on public.event_vendors for all
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = event_vendors.event_id
        and e.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = event_vendors.event_id
        and e.owner_id = auth.uid()
    )
  );

-- Timeline Items policies
drop policy if exists "Owners can full-CRUD own timeline items" on public.timeline_items;
create policy "Owners can full-CRUD own timeline items"
  on public.timeline_items for all
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = timeline_items.event_id
        and e.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = timeline_items.event_id
        and e.owner_id = auth.uid()
    )
  );

-- Checklist Items policies
drop policy if exists "Owners can full-CRUD own checklist items" on public.checklist_items;
create policy "Owners can full-CRUD own checklist items"
  on public.checklist_items for all
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = checklist_items.event_id
        and e.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = checklist_items.event_id
        and e.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 4. SECURE RPC FUNCTIONS FOR ZERO-LOGIN VENDOR MAGIC LINKS
-- ============================================================================

-- Returns ONLY the matching vendor's details, event venue/date/address/host_phone,
-- optional Pro host business branding, that vendor's assigned timeline cues,
-- and that vendor's checklist_items.
create or replace function public.get_vendor_view(token uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_record record;
  v_event record;
  v_profile record;
  v_checklist jsonb;
  v_timeline jsonb;
begin
  select
    id,
    event_id,
    name,
    role,
    contact_phone,
    arrival_window_start,
    arrival_window_end,
    power_needed,
    checked_in,
    checked_in_at,
    share_token
  into v_record
  from public.event_vendors
  where share_token = token
  limit 1;

  if not found then
    return null;
  end if;

  select
    id,
    owner_id,
    title,
    event_date,
    venue_name,
    venue_address,
    host_phone
  into v_event
  from public.events
  where id = v_record.event_id
  limit 1;

  if not found then
    return null;
  end if;

  select
    business_name,
    plan_tier,
    subscription_status
  into v_profile
  from public.profiles
  where id = v_event.owner_id
  limit 1;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', ci.id,
        'label', ci.label,
        'is_completed', ci.is_completed,
        'sort_order', ci.sort_order
      )
      order by ci.sort_order asc, ci.created_at asc
    ),
    '[]'::jsonb
  )
  into v_checklist
  from public.checklist_items ci
  where ci.event_id = v_record.event_id
    and ci.vendor_id = v_record.id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', ti.id,
        'title', ti.title,
        'start_time', ti.start_time,
        'end_time', ti.end_time,
        'status', ti.status,
        'notes', ti.notes
      )
      order by ti.created_at asc
    ),
    '[]'::jsonb
  )
  into v_timeline
  from public.timeline_items ti
  where ti.event_id = v_record.event_id
    and ti.vendor_id = v_record.id;

  return jsonb_build_object(
    'vendor', jsonb_build_object(
      'id', v_record.id,
      'name', v_record.name,
      'role', v_record.role,
      'contact_phone', v_record.contact_phone,
      'arrival_window_start', v_record.arrival_window_start,
      'arrival_window_end', v_record.arrival_window_end,
      'power_needed', v_record.power_needed,
      'checked_in', v_record.checked_in,
      'checked_in_at', v_record.checked_in_at,
      'share_token', v_record.share_token
    ),
    'event', jsonb_build_object(
      'id', v_event.id,
      'title', v_event.title,
      'event_date', v_event.event_date,
      'venue_name', v_event.venue_name,
      'venue_address', v_event.venue_address,
      'host_phone', v_event.host_phone
    ),
    'host_branding', jsonb_build_object(
      'business_name', case
        when v_profile.plan_tier = 'pro'
          and v_profile.subscription_status in ('active', 'trialing')
          and coalesce(v_profile.business_name, '') <> ''
        then v_profile.business_name
        else null
      end
    ),
    'checklist_items', v_checklist,
    'timeline_items', v_timeline
  );
end;
$$;

-- Allows a vendor with a valid share_token to toggle ONLY their own checklist items.
create or replace function public.toggle_vendor_checklist_item(
  token uuid,
  item_id uuid,
  completed boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_vendor_id uuid;
  v_event_id uuid;
  v_updated record;
begin
  select id, event_id
  into v_vendor_id, v_event_id
  from public.event_vendors
  where share_token = token
  limit 1;

  if not found then
    raise exception 'Invalid vendor token';
  end if;

  update public.checklist_items
  set is_completed = completed
  where id = item_id
    and event_id = v_event_id
    and vendor_id = v_vendor_id
  returning id, label, is_completed, sort_order
  into v_updated;

  if not found then
    raise exception 'Checklist item not found for this vendor';
  end if;

  return jsonb_build_object(
    'id', v_updated.id,
    'label', v_updated.label,
    'is_completed', v_updated.is_completed,
    'sort_order', v_updated.sort_order
  );
end;
$$;

-- Allows a vendor with a valid share_token to mark themselves as arrived/checked in.
create or replace function public.check_in_vendor(
  token uuid,
  arrived boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated record;
begin
  update public.event_vendors
  set
    checked_in = arrived,
    checked_in_at = case when arrived then now() else null end
  where share_token = token
  returning id, checked_in, checked_in_at
  into v_updated;

  if not found then
    raise exception 'Invalid vendor token';
  end if;

  return jsonb_build_object(
    'id', v_updated.id,
    'checked_in', v_updated.checked_in,
    'checked_in_at', v_updated.checked_in_at
  );
end;
$$;

grant execute on function public.get_vendor_view(uuid) to anon, authenticated;
grant execute on function public.toggle_vendor_checklist_item(uuid, uuid, boolean) to anon, authenticated;
grant execute on function public.check_in_vendor(uuid, boolean) to anon, authenticated;

-- Table privileges for authenticated users (strictly scoped by RLS policies above)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.events to authenticated;
grant select, insert, update, delete on public.event_vendors to authenticated;
grant select, insert, update, delete on public.timeline_items to authenticated;
grant select, insert, update, delete on public.checklist_items to authenticated;

-- ============================================================================
-- 5. SUPABASE REALTIME PUBLICATION
-- ============================================================================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'timeline_items'
  ) then
    alter publication supabase_realtime add table public.timeline_items;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'checklist_items'
  ) then
    alter publication supabase_realtime add table public.checklist_items;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'events'
  ) then
    alter publication supabase_realtime add table public.events;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'event_vendors'
  ) then
    alter publication supabase_realtime add table public.event_vendors;
  end if;
end $$;
