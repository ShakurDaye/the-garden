-- Database integration tests: row-level security and integrity rules.
-- Each block raises an exception on failure; the runner stops at the first error.
\set ON_ERROR_STOP on
alter database :"DBNAME" set app.environment = 'production';
set app.environment = 'production';
-- Table access for API roles comes from migration 0002, as in the real project.

-- Fictional test accounts, created directly (the sign-up trigger is tested separately below)
alter table auth.users disable trigger on_auth_user_created;
insert into auth.users values ('00000000-0000-0000-0000-000000000006'), ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0000-000000000003'), ('00000000-0000-0000-0000-000000000004'), ('00000000-0000-0000-0000-000000000005');
insert into profiles (id, username, first_name, last_name, journey) values
  ('00000000-0000-0000-0000-000000000001', 'owner_t', 'Owen', 'Test', 'disciple'),
  ('00000000-0000-0000-0000-000000000002', 'admin_t', 'Ada', 'Test', 'disciple'),
  ('00000000-0000-0000-0000-000000000003', 'mod_t', 'Moe', 'Test', 'disciple'),
  ('00000000-0000-0000-0000-000000000004', 'member_a', 'Mia', 'Test', 'new_believer'),
  ('00000000-0000-0000-0000-000000000005', 'member_b', 'Max', 'Test', 'disciple'),
  ('00000000-0000-0000-0000-000000000006', 'dev_t', 'Dee', 'Test', 'disciple');
insert into user_roles values ('00000000-0000-0000-0000-000000000001', 'owner'), ('00000000-0000-0000-0000-000000000002', 'administrator'),
  ('00000000-0000-0000-0000-000000000003', 'moderator'), ('00000000-0000-0000-0000-000000000006', 'developer');

alter table auth.users enable trigger on_auth_user_created;

create or replace function pg_temp.act_as(uid text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', uid, false); execute 'set role authenticated'; end $$;

-- 1. Member can report an issue while the flag is on
select pg_temp.act_as('00000000-0000-0000-0000-000000000004');
insert into website_issues (reporter_id, title, category, area, severity, description)
  values ('00000000-0000-0000-0000-000000000004', 'Feed does not load on refresh', 'Something is broken', 'Garden Feed', 'High', 'The feed stays blank after I refresh the page.');
do $$ begin
  if (select count(*) from website_issues) <> 1 then raise exception 'member should see own issue'; end if;
  if (select tracking_id from website_issues limit 1) <> 'GRD-0001' then raise exception 'tracking id format'; end if;
end $$;
reset role;

-- 2. Another member cannot read it; a moderator cannot read it
select pg_temp.act_as('00000000-0000-0000-0000-000000000005');
do $$ begin if (select count(*) from website_issues) <> 0 then raise exception 'member B must not see member A issue'; end if; end $$;
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000000003');
do $$ begin if (select count(*) from website_issues) <> 0 then raise exception 'moderator must not see issues'; end if; end $$;
reset role;

-- 3. Flag off: insert rejected by RLS; existing issue preserved and still visible to staff
update feature_flag_configs set enabled = false, reason = 'test' , updated_at = now() where flag_key = 'website_issue_reporting' and environment = 'production';
select pg_temp.act_as('00000000-0000-0000-0000-000000000004');
do $$ begin
  begin
    insert into website_issues (reporter_id, title, category, area, severity, description)
      values ('00000000-0000-0000-0000-000000000004', 'Should be refused now', 'Other', 'Settings', 'Low', 'Reporting is switched off so this must fail.');
    raise exception 'insert should have been refused';
  exception when insufficient_privilege then null; -- expected: RLS violation
  end;
end $$;
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
do $$ begin if (select count(*) from website_issues) <> 1 then raise exception 'admin should still see existing issue'; end if; end $$;
reset role;

-- 4. Issue Management off: admin loses access, owner keeps it
update feature_flag_configs set enabled = false, reason = 'test', updated_at = now() where flag_key = 'issue_management' and environment = 'production';
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
do $$ begin if (select count(*) from website_issues) <> 0 then raise exception 'admin must lose access when dashboard off'; end if; end $$;
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
do $$ begin if (select count(*) from website_issues) <> 1 then raise exception 'owner keeps essential access'; end if; end $$;
reset role;
update feature_flag_configs set enabled = true where flag_key in ('issue_management', 'website_issue_reporting');

-- 5. Environments are isolated
do $$ begin
  update feature_flag_configs set enabled = false, reason = 'staging test', updated_at = now() where flag_key = 'issue_kanban_board' and environment = 'staging';
  if not is_flag_enabled('issue_kanban_board') then raise exception 'production should be unaffected by staging change'; end if;
end $$;

-- 6. Closure needs a passing QA result (trigger)
do $$ begin
  begin
    update website_issues set status = 'Closed';
    raise exception 'closing without QA should fail';
  exception when check_violation then null;
  end;
  insert into qa_verification_results (issue_id, result, environment, notes, verified_by)
    select id, 'Pass', 'qa', 'Feed loads after refresh', '00000000-0000-0000-0000-000000000002' from website_issues;
  update website_issues set status = 'Closed';
end $$;

-- 7. Moderation: AI cannot issue permanent bans
do $$ begin
  begin
    insert into moderation_decisions (content_type, content_id, decision, automated, reason) values ('account', gen_random_uuid(), 'ban', true, 'auto');
    raise exception 'automated ban should be rejected';
  exception when check_violation then null;
  end;
end $$;

-- 8. Audit logs are append-only
insert into admin_audit_logs (actor_id, actor_role, action, target, environment) values ('00000000-0000-0000-0000-000000000001', 'owner', 'feature_flag.updated', 'website_issue_reporting', 'production');
do $$ begin
  begin update admin_audit_logs set details = 'tampered'; raise exception 'audit update should fail';
  exception when raise_exception then if sqlerrm <> 'Audit logs are append-only' then raise; end if;
  end;
end $$;

-- 9. Prayer Closet is private even from the Owner
insert into prayer_journals (owner_id, kind, title, body) values ('00000000-0000-0000-0000-000000000004', 'Prayer', 'Private', 'Only Mia can read this.');
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
do $$ begin if (select count(*) from prayer_journals) <> 0 then raise exception 'owner must not read prayers'; end if; end $$;
reset role;

-- 10. Seeds start held; members cannot publish directly as live
select pg_temp.act_as('00000000-0000-0000-0000-000000000004');
do $$ begin
  begin
    insert into seeds (author_id, body, category, status) values ('00000000-0000-0000-0000-000000000004', 'Hello', 'Reflection', 'live');
    raise exception 'direct live insert should be refused';
  exception when insufficient_privilege then null;
  end;
  insert into seeds (author_id, body, category) values ('00000000-0000-0000-0000-000000000004', 'Hello', 'Reflection');
end $$;
reset role;

-- 11. Restricted accounts cannot post
insert into account_restrictions (user_id, status, reason, guideline, created_by) values ('00000000-0000-0000-0000-000000000005', 'Posting Restricted', 'test', '§2', '00000000-0000-0000-0000-000000000003');
select pg_temp.act_as('00000000-0000-0000-0000-000000000005');
do $$ begin
  begin
    insert into seeds (author_id, body, category) values ('00000000-0000-0000-0000-000000000005', 'Hi', 'Reflection');
    raise exception 'restricted account should not post';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- 12. Duplicate Amen prevented
insert into reactions (seed_id, user_id) select id, '00000000-0000-0000-0000-000000000005' from seeds limit 1;
do $$ begin
  begin insert into reactions (seed_id, user_id) select id, '00000000-0000-0000-0000-000000000005' from seeds limit 1; raise exception 'duplicate amen allowed';
  exception when unique_violation then null; end;
end $$;

-- 13. Feature flags: only Owner and Developers can read them; developers need a grant for Production
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
do $$ begin if (select count(*) from feature_flag_configs) <> 0 then raise exception 'administrators must not read flag config'; end if; end $$;
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000000006');
do $$
declare n int;
begin
  if (select count(*) from feature_flag_configs) = 0 then raise exception 'developer should read flag config'; end if;
  update feature_flag_configs set enabled = false, reason = 'dev test', updated_at = now() where flag_key = 'issue_kanban_board' and environment = 'qa';
  get diagnostics n = row_count; if n <> 1 then raise exception 'developer should change QA flags'; end if;
  update feature_flag_configs set enabled = false, reason = 'dev test', updated_at = now() where flag_key = 'issue_kanban_board' and environment = 'production';
  get diagnostics n = row_count; if n <> 0 then raise exception 'developer must not change production without a grant'; end if;
end $$;
reset role;
insert into staff_permissions values ('00000000-0000-0000-0000-000000000006', 'features.manage.production', '00000000-0000-0000-0000-000000000001') on conflict do nothing;
select pg_temp.act_as('00000000-0000-0000-0000-000000000006');
do $$
declare n int;
begin
  update feature_flag_configs set enabled = false, reason = 'granted', updated_at = now() where flag_key = 'issue_kanban_board' and environment = 'production';
  get diagnostics n = row_count; if n <> 1 then raise exception 'granted developer should change production'; end if;
end $$;
reset role;

-- 14. Staff grants: Owner only, never to themselves, only grantable permissions (audit H-3)
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
do $$ begin
  begin
    insert into staff_permissions values ('00000000-0000-0000-0000-000000000002', 'moderation.ban', '00000000-0000-0000-0000-000000000002');
    raise exception 'administrator must not grant permissions';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
do $$ begin
  begin
    insert into staff_permissions values ('00000000-0000-0000-0000-000000000001', 'moderation.ban', '00000000-0000-0000-0000-000000000001');
    raise exception 'owner must not grant to themselves';
  exception when insufficient_privilege or check_violation then null; -- refused by the policy or the grantable list
  end;
  begin
    insert into staff_permissions values ('00000000-0000-0000-0000-000000000002', 'features.manage.production', '00000000-0000-0000-0000-000000000001');
    raise exception 'production flags are not grantable to administrators';
  exception when check_violation then null;
  end;
  begin
    insert into staff_permissions values ('00000000-0000-0000-0000-000000000004', 'issues.read.all', '00000000-0000-0000-0000-000000000001');
    raise exception 'members must not receive staff permissions';
  exception when check_violation then null;
  end;
  insert into staff_permissions values ('00000000-0000-0000-0000-000000000002', 'moderation.ban', '00000000-0000-0000-0000-000000000001');
end $$;
reset role;

-- 15. Closing needs issues.close and assigning needs issues.assign (audit H-4)
insert into website_issues (reporter_id, title, category, area, severity, description)
  values ('00000000-0000-0000-0000-000000000004', 'Second issue for permissions', 'Other', 'Settings', 'Low', 'Used to test closing and assigning permissions.');
select pg_temp.act_as('00000000-0000-0000-0000-000000000006');
do $$ begin
  update website_issues set priority = 'P2' where title = 'Second issue for permissions';
  begin
    update website_issues set status = 'Won''t Fix' where title = 'Second issue for permissions';
    raise exception 'developer must not close issues';
  exception when insufficient_privilege then null;
  end;
  begin
    update website_issues set assignee_id = '00000000-0000-0000-0000-000000000006' where title = 'Second issue for permissions';
    raise exception 'developer must not assign issues';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
do $$ begin
  update website_issues set assignee_id = '00000000-0000-0000-0000-000000000006', status = 'Won''t Fix' where title = 'Second issue for permissions';
end $$;
reset role;

-- 16. Closed beta: sign-up without an invitation is refused (no profile, no account)
do $$ begin
  begin
    insert into auth.users (id, raw_user_meta_data) values ('00000000-0000-0000-0000-000000000101',
      '{"username":"uninvited","first_name":"Una","last_name":"Test","journey":"new_believer"}');
    raise exception 'sign-up without invitation must be refused';
  exception when insufficient_privilege then null;
  end;
  if registration_mode() <> 'invite' then raise exception 'closed beta should be invitation-only by default'; end if;
end $$;

-- 17. Only beta managers (the Owner) create invitations; only hashes are stored
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
do $$ begin
  begin perform create_beta_invitation('x@example.com'); raise exception 'admin must not invite';
  exception when insufficient_privilege then null; end;
  if (select count(*) from beta_invitations) <> 0 then raise exception 'admin must not read invitations'; end if;
end $$;
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
create temp table tokens as select create_beta_invitation('tess@example.com', 'First tester') as token;
do $$ begin
  if (select count(*) from beta_invitations) <> 1 then raise exception 'owner should see the invitation'; end if;
  if exists (select 1 from beta_invitations b, tokens t where b.token_hash = t.token) then raise exception 'raw token must not be stored'; end if;
end $$;
reset role;

-- 18. A valid invitation creates a Member beta tester, once
do $$
declare t text := (select token from tokens);
begin
  if not invitation_is_valid(lower(t)) then raise exception 'codes are case-insensitive'; end if;
  insert into auth.users (id, raw_user_meta_data) values ('00000000-0000-0000-0000-000000000102',
    jsonb_build_object('username','tess','first_name','Tess','last_name','Test','journey','new_believer','invitation',t));
  if (select role from user_roles where user_id = '00000000-0000-0000-0000-000000000102') <> 'member' then raise exception 'tester must be a member'; end if;
  if not (select beta_tester from profiles where username = 'tess') then raise exception 'tester label missing'; end if;
  if (select accepted_by from beta_invitations) <> '00000000-0000-0000-0000-000000000102' then raise exception 'invitation not marked used'; end if;
  begin
    insert into auth.users (id, raw_user_meta_data) values ('00000000-0000-0000-0000-000000000103',
      jsonb_build_object('username','again','first_name','A','last_name','B','journey','disciple','invitation',t));
    raise exception 'invitations are single-use';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 19. Expired and revoked invitations are refused; registration off blocks invited sign-ups
insert into beta_invitations (token_hash, created_by, created_at, expires_at)
  values (invitation_hash('EXPIREDTOKEN'), '00000000-0000-0000-0000-000000000001', now() - interval '8 days', now() - interval '1 day');
do $$ begin
  begin
    insert into auth.users (id, raw_user_meta_data) values ('00000000-0000-0000-0000-000000000104',
      '{"username":"late","first_name":"L","last_name":"T","journey":"disciple","invitation":"EXPIREDTOKEN"}');
    raise exception 'expired invitation must be refused';
  exception when insufficient_privilege then null;
  end;
end $$;
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
create temp table tokens2 as select create_beta_invitation() as token;
reset role;
update feature_flag_configs set enabled = false, reason = 'test', updated_at = now() where flag_key = 'new_user_registration' and environment = 'production';
do $$ begin
  if registration_mode() <> 'unavailable' then raise exception 'registration off must close sign-up'; end if;
  begin
    insert into auth.users (id, raw_user_meta_data) values ('00000000-0000-0000-0000-000000000105',
      jsonb_build_object('username','blocked','first_name','B','last_name','T','journey','disciple','invitation',(select token from tokens2)));
    raise exception 'registration off must block invited sign-ups';
  exception when insufficient_privilege then null;
  end;
end $$;
update feature_flag_configs set enabled = true, reason = 'test', updated_at = now() where flag_key = 'new_user_registration' and environment = 'production';

-- 20. An emergency override or partial rollout of Closed Beta Mode fails closed
update feature_flags set emergency_off = true where key = 'closed_beta_mode';
do $$ begin if registration_mode() <> 'unavailable' then raise exception 'override must fail closed'; end if; end $$;
update feature_flags set emergency_off = false where key = 'closed_beta_mode';
update feature_flag_configs set rollout = 50, reason = 'test', updated_at = now() where flag_key = 'closed_beta_mode' and environment = 'production';
do $$ begin if registration_mode() <> 'unavailable' then raise exception 'partial rollout must fail closed'; end if; end $$;
update feature_flag_configs set rollout = 100 where flag_key = 'closed_beta_mode' and environment = 'production';

-- 21. Leaving closed beta closes registration; only the Owner opens public registration
insert into staff_permissions values ('00000000-0000-0000-0000-000000000006', 'features.manage.production', '00000000-0000-0000-0000-000000000001') on conflict do nothing;
select pg_temp.act_as('00000000-0000-0000-0000-000000000006');
update feature_flag_configs set enabled = false, reason = 'Leaving beta', updated_at = now() where flag_key = 'closed_beta_mode' and environment = 'production';
reset role;
do $$ begin
  if (select enabled from feature_flag_configs where flag_key = 'new_user_registration' and environment = 'production') then
    raise exception 'turning closed beta off must turn registration off';
  end if;
  if registration_mode() <> 'unavailable' then raise exception 'registration must stay closed'; end if;
end $$;
select pg_temp.act_as('00000000-0000-0000-0000-000000000006');
do $$ begin
  begin
    update feature_flag_configs set enabled = true, reason = 'Opening up', updated_at = now() where flag_key = 'new_user_registration' and environment = 'production';
    raise exception 'developer must not open public registration';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
update feature_flag_configs set enabled = true, reason = 'Owner opens registration', updated_at = now() where flag_key = 'new_user_registration' and environment = 'production';
reset role;
do $$ begin
  if registration_mode() <> 'public' then raise exception 'owner can open public registration'; end if;
  insert into auth.users (id, raw_user_meta_data) values ('00000000-0000-0000-0000-000000000106',
    '{"username":"public_p","first_name":"P","last_name":"T","journey":"disciple"}');
  if (select beta_tester from profiles where username = 'public_p') then raise exception 'public sign-ups are not testers'; end if;
end $$;

-- 22. Owner statistics: Owner only, real counts
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
do $$ begin
  begin perform owner_metrics(); raise exception 'admin must not read owner statistics';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
do $$
declare m jsonb := owner_metrics();
begin
  if (m->>'users_total')::int <> (select count(*) from profiles) then raise exception 'users_total wrong'; end if;
  if (m->>'issues_total')::int <> (select count(*) from website_issues) then raise exception 'issues_total wrong'; end if;
  if (m->>'staff_admins')::int <> 1 then raise exception 'staff_admins wrong'; end if;
end $$;

-- 23. Pausing a tester uses Supabase Auth's ban; non-testers cannot be paused this way
do $$ begin
  perform set_tester_access('00000000-0000-0000-0000-000000000102', false);
  begin perform set_tester_access('00000000-0000-0000-0000-000000000004', false); raise exception 'only testers can be paused';
  exception when check_violation then null; end;
end $$;
reset role;
do $$ begin
  if (select banned_until from auth.users where id = '00000000-0000-0000-0000-000000000102') <> 'infinity' then raise exception 'pause failed'; end if;
end $$;
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select set_tester_access('00000000-0000-0000-0000-000000000102', true);
reset role;
do $$ begin
  if (select banned_until from auth.users where id = '00000000-0000-0000-0000-000000000102') is not null then raise exception 'restore failed'; end if;
end $$;

-- 24. Owner bootstrap is refused once an Owner exists, and clients cannot call it
do $$ begin
  begin perform create_bootstrap_invitation(); raise exception 'bootstrap must be refused';
  exception when insufficient_privilege then null; end;
  begin perform assign_first_owner('member_a'); raise exception 'second owner must be refused';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.act_as('00000000-0000-0000-0000-000000000004');
do $$ begin
  begin perform assign_first_owner('member_a'); raise exception 'clients must not call assign_first_owner';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- 25. Environment from deployment_settings when no session setting exists; unset fails closed
set app.environment = '';
do $$ begin
  if app_environment() is not null then raise exception 'no environment should be set yet'; end if;
  if is_flag_enabled('new_user_registration') then raise exception 'flags must read as off without an environment'; end if;
  if registration_mode() <> 'unavailable' then raise exception 'registration must fail closed without an environment'; end if;
end $$;
insert into deployment_settings (environment) values ('staging');
do $$ begin
  if app_environment() <> 'staging' then raise exception 'deployment_settings not used'; end if;
  if registration_mode() <> 'invite' then raise exception 'staging should be invitation-only'; end if;
end $$;
do $$ begin
  begin insert into deployment_settings (id, environment) values (false, 'qa'); raise exception 'only one settings row';
  exception when check_violation then null; end;
end $$;
select pg_temp.act_as('00000000-0000-0000-0000-000000000004');
do $$ begin
  if (select count(*) from deployment_settings) <> 0 then raise exception 'members must not read deployment settings'; end if;
end $$;
reset role;
set app.environment = 'production';

-- 27. Username check before sign-up: format and case-insensitive uniqueness, callable signed out
set role anon;
do $$ begin
  if username_available('MEMBER_A') then raise exception 'taken usernames must be unavailable, ignoring case'; end if;
  if not username_available('brand_new_name') then raise exception 'free username should be available'; end if;
  if username_available('no spaces!') or username_available('ab') then raise exception 'invalid usernames are unavailable'; end if;
end $$;
reset role;

-- 26. Every table has row-level security, and signed-out visitors can read no table
do $$ begin
  if exists (select 1 from pg_tables where schemaname = 'public' and not rowsecurity) then
    raise exception 'tables without row-level security: %', (select string_agg(tablename, ', ') from pg_tables where schemaname = 'public' and not rowsecurity);
  end if;
  if exists (select 1 from information_schema.role_table_grants where grantee = 'anon' and table_schema = 'public') then
    raise exception 'anon must not have table privileges';
  end if;
end $$;

select 'ALL DATABASE TESTS PASSED' as result;
