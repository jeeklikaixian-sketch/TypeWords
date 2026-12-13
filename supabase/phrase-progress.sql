-- Append-only short-phrase attempts. The browser generates a stable UUID before upload.
create table if not exists public.phrase_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  exercise_id text not null check (length(exercise_id) between 1 and 100),
  target text not null check (target in ('phrase', 'sentence')),
  mode text not null check (mode in ('copy', 'listen', 'recall')),
  correct boolean not null,
  clean_review boolean not null check (not clean_review or correct),
  happened_at timestamptz not null,
  primary key (user_id, id)
);
create index if not exists phrase_attempts_owner_time on public.phrase_attempts (user_id, happened_at, id);
alter table public.phrase_attempts enable row level security;
revoke all on public.phrase_attempts from anon, authenticated;
grant select, insert on public.phrase_attempts to authenticated;
drop policy if exists "Read own phrase attempts" on public.phrase_attempts;
create policy "Read own phrase attempts" on public.phrase_attempts
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Insert own phrase attempts" on public.phrase_attempts;
create policy "Insert own phrase attempts" on public.phrase_attempts
  for insert to authenticated with check ((select auth.uid()) = user_id);
