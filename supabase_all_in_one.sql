-- MindGraph Complete Supabase Schema (Safe to re-run)
-- Run in: https://supabase.com/dashboard/project/ruorkgkwwsqsdazpbyxs/sql/new

create table if not exists public.git_projects (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  repo_name text not null,
  repo_url text not null,
  description text default '',
  language text default '',
  is_private boolean default false,
  updated_at timestamptz default now()
);
alter table public.git_projects enable row level security;

create table if not exists public.user_secrets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  key_name text not null,
  key_value text not null,
  provider text default 'github',
  created_at timestamptz default now()
);
alter table public.user_secrets enable row level security;

create table if not exists public.google_drive_tokens (
  user_id uuid references auth.users(id) on delete cascade primary key,
  google_email text default '',
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  scope text default '',
  changes_page_token text default '',
  updated_at timestamptz default now()
);
alter table public.google_drive_tokens enable row level security;

create table if not exists public.google_drive_config (
  user_id uuid references auth.users(id) on delete cascade primary key,
  client_id text not null,
  client_secret text not null,
  redirect_uri text default '',
  updated_at timestamptz default now()
);
alter table public.google_drive_config enable row level security;

create table if not exists public.drive_files (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  drive_file_id text not null,
  file_name text not null,
  mime_type text not null,
  file_size bigint default 0,
  drive_url text not null,
  subject_id text default '',
  subcategory_id text default '',
  processing_status text default 'processed',
  extracted_text text default '',
  upload_date timestamptz default now(),
  last_modified_date timestamptz default now(),
  is_deleted_in_drive boolean default false,
  unique (user_id, drive_file_id)
);
alter table public.drive_files enable row level security;

create table if not exists public.knowledge_items (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  external_id text default '',
  source text default 'manual',
  title text not null,
  category text default 'General',
  summary text default '',
  content text default '',
  tags text[] default '{}',
  author text default '',
  url text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  primary key (user_id, id)
);
create unique index if not exists knowledge_items_external_dedup_idx
  on public.knowledge_items (user_id, source, external_id)
  where external_id <> '';
alter table public.knowledge_items enable row level security;

create table if not exists public.graph_nodes (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  external_id text default '',
  type text not null,
  label text not null,
  x double precision default 0,
  y double precision default 0,
  data jsonb default '{}'::jsonb,
  updated_at timestamptz default now(),
  primary key (user_id, id)
);
alter table public.graph_nodes enable row level security;

create table if not exists public.graph_edges (
  id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  source text not null,
  target text not null,
  color text default '#E2E8F0',
  label text default '',
  created_at timestamptz default now(),
  primary key (user_id, id),
  unique (user_id, source, target)
);
alter table public.graph_edges enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'git_projects',
    'user_secrets',
    'google_drive_config',
    'drive_files',
    'knowledge_items',
    'graph_nodes',
    'graph_edges'
  ]
  loop
    execute format('drop policy if exists "owner_all_%s" on public.%I', t, t);
    execute format('create policy "owner_all_%s" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t, t);
  end loop;
end $$;
