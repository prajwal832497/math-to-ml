-- Math → AI — Production Postgres Schema with Strict Row Level Security (RLS)
-- Run this in your Supabase SQL Editor before deploying.

create extension if not exists pgcrypto;

-- 1. Profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  semester smallint not null default 5 check (semester between 1 and 8),
  explanation_mode text not null default 'balanced' check (explanation_mode in ('intuition', 'balanced', 'exam')),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. Concept Progress (Mastery Tags)
create table if not exists public.concept_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  concept_id text not null,
  status text not null check (status in ('refresh', 'getting_clear', 'solid')),
  updated_at timestamptz not null default now(),
  primary key (user_id, concept_id)
);

alter table public.concept_progress enable row level security;

create policy "Users can view own concept progress"
  on public.concept_progress for select
  using (auth.uid() = user_id);

create policy "Users can insert own concept progress"
  on public.concept_progress for insert
  with check (auth.uid() = user_id);

create policy "Users can update own concept progress"
  on public.concept_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own concept progress"
  on public.concept_progress for delete
  using (auth.uid() = user_id);

-- 3. Weak Prerequisite Queue (Auto-populated from Step 1 Gap Checks)
create table if not exists public.weak_prerequisites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  concept_id text not null,
  root_id text not null,
  source_quiz text not null default 'Gap Check',
  created_at timestamptz not null default now(),
  unique (user_id, concept_id, root_id)
);

alter table public.weak_prerequisites enable row level security;

create policy "Users can view own weak prerequisites"
  on public.weak_prerequisites for select
  using (auth.uid() = user_id);

create policy "Users can insert own weak prerequisites"
  on public.weak_prerequisites for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own weak prerequisites"
  on public.weak_prerequisites for delete
  using (auth.uid() = user_id);

-- 4. Concept Notes (Personal Breakdowns)
create table if not exists public.concept_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  concept_id text not null,
  body text not null,
  updated_at timestamptz not null default now(),
  unique (user_id, concept_id)
);

alter table public.concept_notes enable row level security;

create policy "Users can view own concept notes"
  on public.concept_notes for select
  using (auth.uid() = user_id);

create policy "Users can insert own concept notes"
  on public.concept_notes for insert
  with check (auth.uid() = user_id);

create policy "Users can update own concept notes"
  on public.concept_notes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own concept notes"
  on public.concept_notes for delete
  using (auth.uid() = user_id);
