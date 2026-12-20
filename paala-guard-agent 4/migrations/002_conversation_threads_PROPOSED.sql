-- PROPOSED ONLY: needed before /agent/resume can be built. No code uses this table yet.
create table if not exists public.conversation_threads (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmers(id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.conversation_threads enable row level security;
