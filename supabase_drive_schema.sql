-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/nqsyttaprbdaiunxzgqz/sql/new

-- 1. Server-side only Google OAuth tokens (RLS enabled with NO public/client policies)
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
-- Intentionally NO select/insert/update policies for anon/authenticated roles.
-- Only the server using SUPABASE_SERVICE_ROLE_KEY can read/write tokens.

-- 3. Per-user Manual Google Drive OAuth Config (RLS per user)
create table if not exists public.google_drive_config (
  user_id uuid references auth.users(id) on delete cascade primary key,
  client_id text not null,
  client_secret text not null,
  redirect_uri text default '',
  updated_at timestamptz default now()
);

alter table public.google_drive_config enable row level security;

create policy "Users can view their own drive config"
  on public.google_drive_config for select
  using (auth.uid() = user_id);

create policy "Users can upsert their own drive config"
  on public.google_drive_config for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own drive config"
  on public.google_drive_config for update
  using (auth.uid() = user_id);

create policy "Users can delete their own drive config"
  on public.google_drive_config for delete
  using (auth.uid() = user_id);

-- 2. MindGraph Google Drive File Metadata (RLS per user)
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

create policy "Users can view their own drive files"
  on public.drive_files for select
  using (auth.uid() = user_id);

create policy "Users can insert their own drive files"
  on public.drive_files for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own drive files"
  on public.drive_files for update
  using (auth.uid() = user_id);

create policy "Users can delete their own drive files"
  on public.drive_files for delete
  using (auth.uid() = user_id);
