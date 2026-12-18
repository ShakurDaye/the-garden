-- The Garden: table access for the Supabase Data API.
-- Hosted projects may not grant API roles access to new tables automatically. Signed-in members
-- (authenticated) get table access here; row-level security, enabled on every table, still decides
-- which rows each person can read or change. Visitors who are not signed in (anon) read no tables:
-- they only call registration_mode() and invitation_is_valid().

begin;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- Tables added by later migrations get the same access. Each must enable row-level security
-- (database test 26 fails otherwise).
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;

commit;
