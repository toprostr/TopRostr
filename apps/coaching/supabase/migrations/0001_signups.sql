create table public.signups (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null,
  linkedin_url text not null,
  goal text not null,
  school text,
  sport text,
  grad_year text,
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.signups enable row level security;

revoke all privileges on table public.signups from public, anon, authenticated;
grant insert on table public.signups to authenticated;

create policy "Authenticated visitors insert their own signup"
  on public.signups for insert to authenticated
  with check (id = (select auth.uid()) and email = (select auth.jwt() ->> 'email'));
