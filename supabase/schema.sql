-- Run once in Supabase: SQL Editor > New query > paste > Run.
create table if not exists public.bookings (
  id bigint generated always as identity primary key,
  ref text not null unique,
  name text not null,
  address text not null,
  mobile text not null,
  email text not null,
  dob date,
  service text not null,
  date date not null,
  time text not null,
  lang text not null,
  status text not null default 'confirmed' check (status in ('confirmed','cancelled')),
  notify jsonb,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

-- Only one confirmed booking per date and time, even if two people click together.
create unique index if not exists one_booking_per_slot
  on public.bookings (date, time) where status = 'confirmed';

create table if not exists public.admin_failures (
  at timestamptz not null default now()
);

-- Lock the tables: only the website's server (secret key) can read or write.
alter table public.bookings enable row level security;
alter table public.admin_failures enable row level security;
revoke all on public.bookings, public.admin_failures from anon, authenticated;
grant select, insert, update, delete on public.bookings, public.admin_failures to service_role;

-- Saves a booking and applies the per-visitor hourly limit in one step.
create or replace function public.book_slot(b jsonb, max_per_hour int)
returns text language plpgsql security invoker set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext(b->>'ip_hash'));
  if exists (select 1 from bookings where date = (b->>'date')::date and time = b->>'time' and status = 'confirmed') then
    return 'slot_taken';
  end if;
  if (select count(*) from bookings where ip_hash = b->>'ip_hash' and created_at > now() - interval '1 hour') >= max_per_hour then
    return 'too_many';
  end if;
  insert into bookings (ref, name, address, mobile, email, dob, service, date, time, lang, ip_hash)
  values (b->>'ref', b->>'name', b->>'address', b->>'mobile', b->>'email', nullif(b->>'dob','')::date,
          b->>'service', (b->>'date')::date, b->>'time', b->>'lang', b->>'ip_hash');
  return 'ok';
exception when unique_violation then
  if exists (select 1 from bookings where date = (b->>'date')::date and time = b->>'time' and status = 'confirmed') then
    return 'slot_taken';
  end if;
  raise;
end $$;

revoke execute on function public.book_slot(jsonb, int) from public, anon, authenticated;
grant execute on function public.book_slot(jsonb, int) to service_role;
