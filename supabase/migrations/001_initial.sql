-- Run once in the Supabase SQL Editor. No real customer bill data is stored.
begin;

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.articles (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  kind text not null check (kind in ('guide', 'update')),
  status text not null default 'draft' check (status in ('draft','published')),
  title jsonb not null,
  excerpt jsonb not null,
  body jsonb not null,
  source_url text unique,
  source_hash text,
  managed_by_feed boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(title) = 'object' and jsonb_typeof(excerpt) = 'object' and jsonb_typeof(body) = 'object'),
  check (kind <> 'update' or source_url is not null)
);
create index articles_publication on public.articles(status, published_at desc);
create function public.touch_article() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;
create trigger article_updated before update on public.articles for each row execute function public.touch_article();

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 100),
  url text not null unique,
  enabled boolean not null default true,
  last_success_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 100),
  email text not null check (length(email) <= 254),
  message text not null check (length(message) between 10 and 3000),
  locale text not null check (locale in ('en','ur')),
  status text not null default 'new' check (status in ('new','handled')),
  created_at timestamptz not null default now()
);
create table public.sync_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running' check (status in ('running','success','partial_failure','failed','no_sources')),
  imported integer not null default 0,
  changed integer not null default 0,
  failed integer not null default 0,
  checked integer not null default 0
);
create table public.sync_lock (
  id boolean primary key default true check(id),
  expires_at timestamptz not null default '1970-01-01',
  owner_id uuid
);
insert into public.sync_lock(id) values(true);
create table public.rate_limits (
  key text primary key,
  hits integer not null,
  resets_at timestamptz not null
);

alter table public.admins enable row level security;
alter table public.articles enable row level security;
alter table public.sources enable row level security;
alter table public.contact_messages enable row level security;
alter table public.sync_runs enable row level security;
alter table public.sync_lock enable row level security;
alter table public.rate_limits enable row level security;

-- Public readers can only see published articles. Admin membership, contact
-- details, source management, rate limits and runs have NO public policies.
create policy read_published_articles on public.articles for select to anon, authenticated using(status = 'published');
revoke all on public.admins, public.sources, public.contact_messages, public.sync_runs, public.sync_lock, public.rate_limits from anon, authenticated;
revoke all on public.articles from anon, authenticated;
grant select on public.articles to anon, authenticated;
grant all on public.admins, public.articles, public.sources, public.contact_messages, public.sync_runs, public.sync_lock, public.rate_limits to service_role;

-- Deliberately expose only an aggregate timestamp, never source records.
create view public.public_sync_status with (security_barrier = true) as select max(last_success_at) as last_success_at from public.sources where enabled;
revoke all on public.public_sync_status from anon, authenticated;
grant select on public.public_sync_status to anon, authenticated, service_role;

create function public.consume_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare current_hits integer;
begin
  if p_limit < 1 or p_window_seconds < 1 then return false; end if;
  delete from public.rate_limits where resets_at < now() - interval '1 day';
  insert into public.rate_limits(key, hits, resets_at)
  values(p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict(key) do update set
    hits = case when rate_limits.resets_at <= now() then 1 else rate_limits.hits + 1 end,
    resets_at = case when rate_limits.resets_at <= now() then now() + make_interval(secs => p_window_seconds) else rate_limits.resets_at end
  returning hits into current_hits;
  return current_hits <= p_limit;
end; $$;

create function public.acquire_sync_lock(p_owner uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare locked boolean;
begin
  update public.sync_lock set expires_at = now() + interval '15 minutes', owner_id = p_owner where id = true and expires_at <= now();
  locked := found;
  return locked;
end; $$;
create function public.release_sync_lock(p_owner uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.sync_lock set expires_at = now(), owner_id = null where id = true and owner_id = p_owner;
  delete from public.sync_runs where id in (select id from public.sync_runs order by started_at desc offset 100);
end; $$;

revoke all on function public.consume_rate_limit(text,integer,integer) from public, anon, authenticated;
revoke all on function public.acquire_sync_lock(uuid) from public, anon, authenticated;
revoke all on function public.release_sync_lock(uuid) from public, anon, authenticated;
revoke all on function public.touch_article() from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text,integer,integer), public.acquire_sync_lock(uuid), public.release_sync_lock(uuid) to service_role;

commit;
