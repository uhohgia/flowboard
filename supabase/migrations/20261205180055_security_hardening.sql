-- Security hardening. Row Level Security policies are unchanged; this tightens what sits around them.

-- 1. Least privilege. Signed-out visitors get nothing. Signed-in users get only what the app uses:
--    no TRUNCATE (which ignores RLS), TRIGGER or REFERENCES, and no writing ownership or audit columns.
revoke all on public.boards, public.cards from public, anon, authenticated;

grant select, delete on public.boards to authenticated;
grant insert (name), update (name) on public.boards to authenticated;

grant select, delete on public.cards to authenticated;
grant insert (id, board_id, title, description, priority, due_date, status, position) on public.cards to authenticated;
grant update (title, description, priority, due_date, status, position) on public.cards to authenticated;

-- 2. Safe defaults: objects created later aren't exposed to API roles until explicitly granted.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- 3. Every card has an owner, and is removed along with that owner's account.
update public.cards c set created_by = b.created_by
from public.boards b where b.id = c.board_id and c.created_by is null;

alter table public.cards drop constraint cards_created_by_fkey;
alter table public.cards add constraint cards_created_by_fkey
  foreign key (created_by) references auth.users (id) on delete cascade;
alter table public.cards alter column created_by set not null;

-- 4. Enforce on the server what the forms already enforce.
alter table public.boards add constraint boards_name_not_blank check (btrim(name) <> '');
alter table public.cards add constraint cards_title_not_blank check (btrim(title) <> '');
alter table public.cards add constraint cards_position_finite
  check (position > '-infinity'::float8 and position < 'infinity'::float8);
