-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/ruorkgkwwsqsdazpbyxs/sql)

-- 1. Developer Git Projects table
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

create policy "Users can view their own git projects"
  on public.git_projects for select
  using (auth.uid() = user_id);

create policy "Users can insert their own git projects"
  on public.git_projects for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own git projects"
  on public.git_projects for update
  using (auth.uid() = user_id);

create policy "Users can delete their own git projects"
  on public.git_projects for delete
  using (auth.uid() = user_id);

-- 2. User Secret Keys table
create table if not exists public.user_secrets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  key_name text not null,
  key_value text not null,
  provider text default 'github',
  created_at timestamptz default now()
);

alter table public.user_secrets enable row level security;

create policy "Users can view their own secrets"
  on public.user_secrets for select
  using (auth.uid() = user_id);

create policy "Users can insert their own secrets"
  on public.user_secrets for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own secrets"
  on public.user_secrets for delete
  using (auth.uid() = user_id);
