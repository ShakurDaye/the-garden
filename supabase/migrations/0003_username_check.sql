-- The Garden: let the registration page check a username before creating the account.
-- Usernames are public on profiles, so this reveals nothing private. Emails are never checked
-- this way (Supabase Auth keeps whether an email is registered private).

begin;

create or replace function username_available(candidate text) returns boolean
language sql stable security definer set search_path = public as $$
  select candidate ~ '^[A-Za-z0-9_]{3,20}$'
     and not exists (select 1 from profiles where username = candidate::citext)
$$;

commit;
