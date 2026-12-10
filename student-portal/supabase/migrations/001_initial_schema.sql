-- Math-to-ML Bridge: Proposed Online Pilot Schema Contract (Spec §10.1-10.2)
-- Review and test in a non-production Supabase project before enabling multi-user auth.
-- Enforces Row Level Security (RLS) owner isolation on every personal table.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  year text not null default 'Year 2',
  semester text not null default 'Semester 3 (Provisional)',
  subject_id text not null default 'aiml-math-bridge-demo',
  preferences jsonb not null default '{"formatPreferences":["no-preference"]}'::jsonb,
  timing_mode text not null default 'standard' check (timing_mode in ('standard', 'extended', 'untimed')),
  completed_onboarding boolean not null default false,
  ai_consent_accepted boolean not null default false,
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy profiles_select_own on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy profiles_insert_own on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

create policy profiles_update_own on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null,
  subject_id text not null default 'aiml-math-bridge-demo',
  kind text not null check (kind in ('quiz1', 'quiz2')),
  form_id text not null,
  content_version text not null,
  status text not null check (status in ('created', 'active', 'submitted', 'expired', 'abandoned')),
  timing_mode text not null check (timing_mode in ('standard', 'extended', 'untimed')),
  started_at timestamptz not null default now(),
  deadline_at timestamptz,
  submitted_at timestamptz,
  score integer,
  total integer not null,
  evidence jsonb,
  submitted_via text check (submitted_via in ('manual', 'timeout'))
);

alter table public.assessment_attempts enable row level security;

-- Owner can read own attempts; scoring/finalization must go through server-authorized workflow
create policy attempts_select_own on public.assessment_attempts
  for select to authenticated using ((select auth.uid()) = user_id);

create table if not exists public.attempt_answers (
  attempt_id uuid not null references public.assessment_attempts(id) on delete cascade,
  question_id text not null,
  selected_option integer,
  is_uncertain boolean not null default false,
  answered_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);

alter table public.attempt_answers enable row level security;

create policy attempt_answers_select_own on public.attempt_answers
  for select to authenticated using (
    exists (
      select 1 from public.assessment_attempts a
      where a.id = attempt_id and a.user_id = (select auth.uid())
    )
  );

create policy attempt_answers_write_active_own on public.attempt_answers
  for insert to authenticated with check (
    exists (
      select 1 from public.assessment_attempts a
      where a.id = attempt_id
        and a.user_id = (select auth.uid())
        and a.status = 'active'
        and (a.deadline_at is null or now() <= a.deadline_at)
    )
  );

create policy attempt_answers_update_active_own on public.attempt_answers
  for update to authenticated
  using (
    exists (
      select 1 from public.assessment_attempts a
      where a.id = attempt_id
        and a.user_id = (select auth.uid())
        and a.status = 'active'
        and (a.deadline_at is null or now() <= a.deadline_at)
    )
  )
  with check (
    exists (
      select 1 from public.assessment_attempts a
      where a.id = attempt_id
        and a.user_id = (select auth.uid())
        and a.status = 'active'
        and (a.deadline_at is null or now() <= a.deadline_at)
    )
  );

create table if not exists public.learning_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null,
  subject_id text not null default 'aiml-math-bridge-demo',
  content_version text not null default 'v1.0',
  unit_id text not null,
  state text not null check (state in ('visited', 'reviewed', 'dismissed')),
  last_position jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, topic_id, unit_id)
);

alter table public.learning_progress enable row level security;

create policy learning_progress_own on public.learning_progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table if not exists public.daily_quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quest_date date not null,
  timezone text not null default 'Asia/Kolkata',
  topic_id text not null,
  question_id text not null,
  version text not null default 'v1.0',
  timing_mode text not null default 'standard' check (timing_mode in ('standard', 'extended', 'untimed')),
  duration_seconds integer not null default 300,
  status text not null check (status in ('available', 'in_progress', 'completed', 'expired', 'skipped')),
  started_at timestamptz,
  deadline_at timestamptz,
  selected_option integer,
  is_correct boolean,
  completed_at timestamptz,
  unique (user_id, quest_date)
);

alter table public.daily_quests enable row level security;

create policy daily_quests_select_own on public.daily_quests
  for select to authenticated using ((select auth.uid()) = user_id);
