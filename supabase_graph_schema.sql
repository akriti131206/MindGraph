-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/ruorkgkwwsqsdazpbyxs/sql/new

-- 1. Knowledge Items (Notes, PDFs, Web clips, Drive docs, GitHub repos)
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

-- Prevent duplicate imports from external APIs (Drive, GitHub, etc.)
create unique index if not exists knowledge_items_external_dedup_idx
  on public.knowledge_items (user_id, source, external_id)
  where external_id <> '';

alter table public.knowledge_items enable row level security;

create policy "Users can view their own knowledge items"
  on public.knowledge_items for select
  using (auth.uid() = user_id);

create policy "Users can insert their own knowledge items"
  on public.knowledge_items for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own knowledge items"
  on public.knowledge_items for update
  using (auth.uid() = user_id);

create policy "Users can delete their own knowledge items"
  on public.knowledge_items for delete
  using (auth.uid() = user_id);

-- 2. Galaxy Mesh Nodes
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

create policy "Users can view their own graph nodes"
  on public.graph_nodes for select
  using (auth.uid() = user_id);

create policy "Users can insert their own graph nodes"
  on public.graph_nodes for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own graph nodes"
  on public.graph_nodes for update
  using (auth.uid() = user_id);

create policy "Users can delete their own graph nodes"
  on public.graph_nodes for delete
  using (auth.uid() = user_id);

-- 3. Galaxy Mesh Edges / Wires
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

create policy "Users can view their own graph edges"
  on public.graph_edges for select
  using (auth.uid() = user_id);

create policy "Users can insert their own graph edges"
  on public.graph_edges for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own graph edges"
  on public.graph_edges for update
  using (auth.uid() = user_id);

create policy "Users can delete their own graph edges"
  on public.graph_edges for delete
  using (auth.uid() = user_id);
