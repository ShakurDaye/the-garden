-- Database integration tests: row-level security and integrity rules.
-- Each block raises an exception on failure; the runner stops at the first error.
\set ON_ERROR_STOP on
alter database :"DBNAME" set app.environment = 'production';
set app.environment = 'production';
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Fictional test accounts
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
insert into staff_permissions values ('00000000-0000-0000-0000-000000000006', 'features.manage.production', '00000000-0000-0000-0000-000000000001');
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

select 'ALL DATABASE TESTS PASSED' as result;
