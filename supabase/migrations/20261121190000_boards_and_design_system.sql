-- Multi-board support + design-driven card model.
--  * boards table (owned by creator, RLS-protected)
--  * cards.board_id, cards.description; drop cards.assignee
--  * columns: backlog -> todo, in-review -> in-progress (3 columns: todo / in-progress / done)

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.boards enable row level security;

create policy boards_select_own on public.boards for select to authenticated
  using (created_by = (select auth.uid()));
create policy boards_insert_own on public.boards for insert to authenticated
  with check (created_by = (select auth.uid()));
create policy boards_update_own on public.boards for update to authenticated
  using (created_by = (select auth.uid())) with check (created_by = (select auth.uid()));
create policy boards_delete_own on public.boards for delete to authenticated
  using (created_by = (select auth.uid()));

-- cards: new columns
alter table public.cards add column board_id uuid references public.boards(id) on delete cascade;
alter table public.cards add column description text not null default ''
  check (char_length(description) <= 2000);

-- Backfill: one "My Board" per existing card owner, move their cards onto it.
insert into public.boards (name, created_by)
select 'My Board', created_by from public.cards where created_by is not null group by created_by;

update public.cards c set board_id = b.id
from public.boards b where b.created_by = c.created_by and c.board_id is null;

-- Cards with no owner (seed data) join the earliest board rather than being deleted.
update public.cards
set board_id = (select id from public.boards order by created_at limit 1)
where board_id is null;

alter table public.cards alter column board_id set not null;
create index cards_board_id_idx on public.cards (board_id);

-- Status: 4 -> 3 columns
do $$
declare con text;
begin
  for con in
    select conname from pg_constraint
    where conrelid = 'public.cards'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.cards drop constraint %I', con);
  end loop;
end $$;

update public.cards set status = 'todo' where status = 'backlog';
update public.cards set status = 'in-progress' where status = 'in-review';

alter table public.cards add constraint cards_status_check check (status in ('todo', 'in-progress', 'done'));
alter table public.cards alter column status set default 'todo';

-- Assignee is not part of the design
alter table public.cards drop column assignee;

-- Cards are now scoped to the owner of their board.
drop policy cards_select_authenticated on public.cards;
drop policy cards_insert_authenticated on public.cards;
drop policy cards_update_authenticated on public.cards;
drop policy cards_delete_authenticated on public.cards;

create policy cards_select_board_owner on public.cards for select to authenticated
  using (exists (select 1 from public.boards b where b.id = board_id and b.created_by = (select auth.uid())));
create policy cards_insert_board_owner on public.cards for insert to authenticated
  with check (created_by = (select auth.uid())
    and exists (select 1 from public.boards b where b.id = board_id and b.created_by = (select auth.uid())));
create policy cards_update_board_owner on public.cards for update to authenticated
  using (exists (select 1 from public.boards b where b.id = board_id and b.created_by = (select auth.uid())))
  with check (exists (select 1 from public.boards b where b.id = board_id and b.created_by = (select auth.uid())));
create policy cards_delete_board_owner on public.cards for delete to authenticated
  using (exists (select 1 from public.boards b where b.id = board_id and b.created_by = (select auth.uid())));

notify pgrst, 'reload schema';
