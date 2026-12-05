create table public.cards (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  assignee text not null check (char_length(assignee) between 1 and 60),
  priority text not null default 'Medium' check (priority in ('High', 'Medium', 'Low')),
  due_date date not null,
  status text not null default 'backlog' check (status in ('backlog', 'in-progress', 'in-review', 'done')),
  position double precision not null default 0,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index cards_status_position_idx on public.cards (status, position);

alter table public.cards enable row level security;

-- One shared team board: every signed-in user can read and change every card.
create policy "cards_select_authenticated" on public.cards
  for select to authenticated using (true);

create policy "cards_insert_authenticated" on public.cards
  for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy "cards_update_authenticated" on public.cards
  for update to authenticated using (true) with check (true);

create policy "cards_delete_authenticated" on public.cards
  for delete to authenticated using (true);

revoke all on public.cards from anon;
grant select, insert, update, delete on public.cards to authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger cards_set_updated_at
  before update on public.cards
  for each row execute function public.set_updated_at();

-- Live updates for teammates viewing the same board.
alter publication supabase_realtime add table public.cards;

insert into public.cards (title, assignee, priority, due_date, status, position) values
  ('Draft Q1 roadmap', 'Alex', 'High', '2026-12-05', 'backlog', 1000),
  ('Fix login redirect bug', 'Sam', 'Medium', '2026-12-01', 'in-progress', 1000),
  ('Update onboarding copy', 'Priya', 'Low', '2026-11-28', 'in-review', 1000);
