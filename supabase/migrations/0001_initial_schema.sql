-- The Garden — initial production schema (Phase 3 target).
-- Not used by the browser preview. Review before applying; nothing here is destructive.
-- Conventions: uuid primary keys, created_at/updated_at timestamptz, RLS on every table,
-- privileged writes through SECURITY DEFINER functions or server code using the service role.

begin;

create extension if not exists citext;

-- ───────────────────────── Enumerations ─────────────────────────
create type app_role as enum ('owner', 'developer', 'administrator', 'moderator', 'member');
create type journey as enum ('new_believer', 'disciple');
create type app_environment as enum ('development', 'qa', 'staging', 'production');
create type content_status as enum ('held', 'live', 'removed');
create type seed_category as enum ('Scripture', 'Testimony', 'Encouragement', 'Prayer Request', 'Bible Discussion', 'Reflection', 'Praise Report', 'Seeking Guidance');
create type issue_status as enum ('New', 'Triaged', 'In Progress', 'Ready for QA', 'QA Failed', 'Resolved', 'Closed', 'Won''t Fix', 'Duplicate');
create type issue_severity as enum ('Critical', 'High', 'Medium', 'Low');
create type issue_priority as enum ('P1', 'P2', 'P3', 'P4', 'Unset');
create type qa_result as enum ('Pass', 'Fail');
create type account_status as enum ('Active', 'Warned', 'Posting Restricted', 'Temporarily Suspended', 'Pending Review', 'Permanently Banned');
create type report_status as enum ('pending', 'approved', 'removed');
create type appeal_status as enum ('submitted', 'granted', 'denied');

-- ───────────────────────── Shared helpers ─────────────────────────
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

-- ───────────────────────── People, roles, permissions ─────────────────────────
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username citext not null unique check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  first_name text not null check (length(first_name) between 1 and 60),
  last_name text not null check (length(last_name) between 1 and 60),
  bio text check (length(bio) <= 200),
  favorite_verse text check (length(favorite_verse) <= 40),
  testimony text check (length(testimony) <= 3000),
  journey journey not null,
  show_journey boolean not null default true,
  -- Closed beta: a label on member accounts, never a role. Testers get Member permissions.
  beta_tester boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on profiles for each row execute function set_updated_at();

create table user_roles (
  user_id uuid primary key references profiles (id) on delete cascade,
  role app_role not null default 'member',
  updated_at timestamptz not null default now()
);

create table permissions (
  key text primary key,
  description text not null
);

create table role_permissions (
  role app_role not null,
  permission text not null references permissions (key),
  primary key (role, permission)
);

-- Individual grants (e.g. features.manage for an explicitly authorized administrator).
create table staff_permissions (
  user_id uuid not null references profiles (id) on delete cascade,
  permission text not null references permissions (key),
  granted_by uuid not null references profiles (id),
  granted_at timestamptz not null default now(),
  primary key (user_id, permission)
);

create or replace function current_role_of(uid uuid) returns app_role
language sql stable security definer set search_path = public as $$
  select coalesce((select role from user_roles where user_id = uid), 'member'::app_role)
$$;

create or replace function has_permission(perm text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from role_permissions where role = current_role_of(auth.uid()) and permission = perm)
      or (current_role_of(auth.uid()) <> 'member'
          and exists (select 1 from staff_permissions where user_id = auth.uid() and permission = perm))
$$;

create or replace function is_owner() returns boolean language sql stable as $$
  select current_role_of(auth.uid()) = 'owner'
$$;

-- Which permissions may be granted individually, by the recipient's role. Mirrors GRANTABLE in
-- src/config/permissions.js. Owners need no grants; members can never receive staff powers.
create table grantable_permissions (
  role app_role not null check (role in ('developer', 'administrator')),
  permission text not null references permissions (key),
  primary key (role, permission)
);

create or replace function validate_staff_grant() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from grantable_permissions where role = current_role_of(new.user_id) and permission = new.permission) then
    raise exception 'Permission % cannot be granted to a % account', new.permission, current_role_of(new.user_id)
      using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger staff_permissions_validate before insert or update on staff_permissions for each row execute function validate_staff_grant();

-- ───────────────────────── Feature flags ─────────────────────────
create table feature_flags (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{2,60}$'),
  name text not null,
  category text not null,
  description text not null,
  implemented boolean not null default false,
  depends_on text[] not null default '{}',
  emergency_off boolean not null default false
);

create table feature_flag_configs (
  flag_key text not null references feature_flags (key) on delete cascade,
  environment app_environment not null,
  enabled boolean not null default false,
  rollout smallint not null default 100 check (rollout between 0 and 100),
  targeting jsonb not null default '{"mode":"all","roles":[],"users":[]}',
  updated_by uuid references profiles (id),
  updated_at timestamptz,
  reason text,
  issue_id uuid, -- FK added after website_issues exists
  primary key (flag_key, environment),
  check (not enabled or reason is not null or updated_at is null)
);

create table feature_flag_history (
  id bigint generated always as identity primary key,
  flag_key text not null references feature_flags (key),
  environment app_environment not null,
  before jsonb not null,
  after jsonb not null,
  changed_by uuid not null references profiles (id),
  changed_at timestamptz not null default now(),
  reason text not null check (length(reason) >= 5),
  issue_id uuid
);
create index feature_flag_history_flag_idx on feature_flag_history (flag_key, environment, changed_at desc);

-- Which environment this database serves. Recorded once per deployment in deployment_settings
-- (insert into deployment_settings (environment) values ('staging')); a session setting
-- app.environment, where the host allows custom settings, takes precedence. Unset → null, so every
-- flag reads as off and registration stays closed (fail closed).
create table deployment_settings (
  id boolean primary key default true check (id),
  environment app_environment not null,
  updated_at timestamptz not null default now()
);
alter table deployment_settings enable row level security; -- no policies: read only through app_environment()

create or replace function app_environment() returns app_environment
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(current_setting('app.environment', true), '')::app_environment,
                  (select environment from deployment_settings where id))
$$;

-- Server-side flag check for the environment the database serves.
create or replace function is_flag_enabled(flag text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select f.implemented and not f.emergency_off and c.enabled
    from feature_flags f join feature_flag_configs c on c.flag_key = f.key
    where f.key = flag and c.environment = app_environment()
  ), false)
$$;

-- ───────────────────────── Social content ─────────────────────────
create table seeds (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles (id) on delete cascade,
  body text not null check (length(body) between 1 and 500),
  category seed_category not null,
  scripture_ref text check (length(scripture_ref) <= 40),
  image_path text,
  status content_status not null default 'held',
  edited_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index seeds_feed_idx on seeds (status, created_at desc);
create index seeds_author_idx on seeds (author_id, created_at desc);
create trigger seeds_updated before update on seeds for each row execute function set_updated_at();

create table replies (
  id uuid primary key default gen_random_uuid(),
  seed_id uuid not null references seeds (id) on delete cascade,
  author_id uuid not null references profiles (id) on delete cascade,
  reply_to_user uuid references profiles (id),
  body text not null check (length(body) between 1 and 500),
  status content_status not null default 'held',
  created_at timestamptz not null default now()
);
create index replies_seed_idx on replies (seed_id, created_at);

create table reactions (
  seed_id uuid not null references seeds (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  kind text not null default 'amen' check (kind = 'amen'),
  created_at timestamptz not null default now(),
  primary key (seed_id, user_id, kind) -- prevents duplicate Amens
);

create table reposts (
  id uuid primary key default gen_random_uuid(),
  seed_id uuid not null references seeds (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  reflection text check (length(reflection) <= 500),
  status content_status not null default 'held',
  created_at timestamptz not null default now(),
  unique (seed_id, user_id)
);

create table connections (
  follower_id uuid not null references profiles (id) on delete cascade,
  followee_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index connections_followee_idx on connections (followee_id);

create table user_blocks (
  blocker_id uuid not null references profiles (id) on delete cascade,
  blocked_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);
create table user_mutes (
  muter_id uuid not null references profiles (id) on delete cascade,
  muted_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (muter_id, muted_id)
);

create table saved_seeds (
  user_id uuid not null references profiles (id) on delete cascade,
  seed_id uuid not null references seeds (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, seed_id)
);

-- ───────────────────────── Private spaces ─────────────────────────
create table prayer_journals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles (id) on delete cascade,
  kind text not null check (kind in ('Prayer', 'Reflection', 'Scripture', 'Study')),
  title text not null check (length(title) between 1 and 120),
  body text not null check (length(body) <= 10000),
  answered_at timestamptz,
  created_at timestamptz not null default now()
);
create index prayer_journals_owner_idx on prayer_journals (owner_id, created_at desc);

create table bible_studies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles (id) on delete cascade,
  method text not null default 'SOAP',
  scripture_ref text not null,
  observation text, application text, prayer text,
  created_at timestamptz not null default now()
);

create table fellowship_circles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  kind text not null,
  about text,
  created_at timestamptz not null default now()
);
create table circle_members (
  circle_id uuid not null references fellowship_circles (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('leader', 'member')),
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);

-- ───────────────────────── Issue reporting and management ─────────────────────────
create sequence website_issue_number;

create table website_issues (
  id uuid primary key default gen_random_uuid(),
  tracking_id text not null unique default ('GRD-' || lpad(nextval('website_issue_number')::text, 4, '0')),
  reporter_id uuid not null references profiles (id),
  title text not null check (length(title) between 8 and 120),
  category text not null,
  area text not null,
  severity issue_severity not null,
  priority issue_priority not null default 'Unset',
  status issue_status not null default 'New',
  assignee_id uuid references profiles (id),
  description text not null check (length(description) between 20 and 3000),
  steps text check (length(steps) <= 2000),
  expected text, actual text,
  diagnostics jsonb, -- only permitted fields; sanitized server-side
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index website_issues_status_idx on website_issues (status, priority, updated_at desc);
create index website_issues_reporter_idx on website_issues (reporter_id, created_at desc);
create trigger website_issues_updated before update on website_issues for each row execute function set_updated_at();

alter table feature_flag_configs add constraint feature_flag_configs_issue_fk foreign key (issue_id) references website_issues (id);
alter table feature_flag_history add constraint feature_flag_history_issue_fk foreign key (issue_id) references website_issues (id);

create table issue_attachments (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references website_issues (id) on delete restrict, -- attachments are preserved
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null check (mime_type in ('image/png','image/jpeg','image/gif','image/webp','video/mp4','video/webm','application/pdf','text/plain')),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  uploaded_by uuid not null references profiles (id),
  created_at timestamptz not null default now()
);

create table issue_assignments (
  id bigint generated always as identity primary key,
  issue_id uuid not null references website_issues (id) on delete cascade,
  assignee_id uuid references profiles (id),
  assigned_by uuid not null references profiles (id),
  assigned_at timestamptz not null default now()
);

create table issue_status_history (
  id bigint generated always as identity primary key,
  issue_id uuid not null references website_issues (id) on delete cascade,
  field text not null check (field in ('status', 'priority', 'severity', 'assignee')),
  from_value text, to_value text,
  changed_by uuid not null references profiles (id),
  changed_at timestamptz not null default now()
);
create index issue_status_history_issue_idx on issue_status_history (issue_id, changed_at);

create table issue_comments ( -- visible to the reporter
  id bigint generated always as identity primary key,
  issue_id uuid not null references website_issues (id) on delete cascade,
  author_id uuid not null references profiles (id),
  body text not null check (length(body) between 3 and 3000),
  created_at timestamptz not null default now()
);

create table issue_internal_notes ( -- staff only
  id bigint generated always as identity primary key,
  issue_id uuid not null references website_issues (id) on delete cascade,
  author_id uuid not null references profiles (id),
  body text not null check (length(body) between 3 and 5000),
  created_at timestamptz not null default now()
);

create table qa_verification_results (
  id bigint generated always as identity primary key,
  issue_id uuid not null references website_issues (id) on delete cascade,
  result qa_result not null,
  environment app_environment not null,
  notes text not null check (length(notes) >= 5),
  verified_by uuid not null references profiles (id),
  verified_at timestamptz not null default now()
);
create index qa_results_issue_idx on qa_verification_results (issue_id, verified_at desc);

create table issue_feature_flag_links (
  issue_id uuid not null references website_issues (id) on delete cascade,
  flag_key text not null references feature_flags (key),
  linked_by uuid not null references profiles (id),
  linked_at timestamptz not null default now(),
  primary key (issue_id, flag_key)
);

-- Issue update rules enforced in the database, so they hold even if the UI is bypassed:
-- closing needs issues.close and assigning needs issues.assign (server code using the service
-- role has no auth.uid() and enforces these itself); confirmed defects need a passing QA result
-- before Resolved/Closed, even if the QA interface is switched off.
create or replace function enforce_qa_before_closure() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then
    if new.status in ('Resolved', 'Closed', 'Won''t Fix', 'Duplicate') and new.status is distinct from old.status
       and not has_permission('issues.close') then
      raise exception 'Closing an issue needs the issues.close permission' using errcode = 'insufficient_privilege';
    end if;
    if new.assignee_id is distinct from old.assignee_id and not has_permission('issues.assign') then
      raise exception 'Assigning an issue needs the issues.assign permission' using errcode = 'insufficient_privilege';
    end if;
  end if;
  if new.status in ('Resolved', 'Closed') and new.status is distinct from old.status then
    if coalesce((select result from qa_verification_results where issue_id = new.id order by verified_at desc limit 1), 'Fail') <> 'Pass' then
      raise exception 'Issue % needs a passing QA verification before it can be %', new.tracking_id, new.status using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;
create trigger website_issues_qa_gate before update of status, assignee_id on website_issues for each row execute function enforce_qa_before_closure();

-- ───────────────────────── Moderation and discipline ─────────────────────────
create table account_restrictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  status account_status not null,
  reason text not null,
  guideline text not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid not null references profiles (id),
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);
create index account_restrictions_user_idx on account_restrictions (user_id, starts_at desc);

create table content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles (id),
  seed_id uuid references seeds (id) on delete set null,
  reply_id uuid references replies (id) on delete set null,
  reported_user_id uuid references profiles (id),
  reason text not null,
  details text check (length(details) <= 2000),
  status report_status not null default 'pending',
  created_at timestamptz not null default now(),
  check (num_nonnulls(seed_id, reply_id, reported_user_id) >= 1)
);

create table moderation_decisions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references content_reports (id),
  content_type text not null check (content_type in ('seed', 'reply', 'repost', 'profile', 'account')),
  content_id uuid not null,
  decision text not null check (decision in ('approve', 'remove', 'warn', 'restrict', 'suspend', 'ban', 'hold')),
  automated boolean not null default false,
  decided_by uuid references profiles (id),
  reason text not null,
  created_at timestamptz not null default now(),
  check (not (decision = 'ban' and automated)),  -- AI alone never issues permanent bans
  check (automated or decided_by is not null)
);

create table appeals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  decision_id uuid references moderation_decisions (id),
  restriction_id uuid references account_restrictions (id),
  message text not null check (length(message) between 10 and 3000),
  status appeal_status not null default 'submitted',
  reviewed_by uuid references profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (decision_id is not null or restriction_id is not null)
);

-- ───────────────────────── Notifications ─────────────────────────
create table notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references profiles (id) on delete cascade,
  type text not null check (type in ('amen', 'reply', 'share', 'follow', 'mention', 'circle', 'moderation', 'issue')),
  actor_id uuid references profiles (id),
  seed_id uuid references seeds (id) on delete cascade,
  issue_id uuid references website_issues (id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_recipient_idx on notifications (recipient_id, created_at desc);

-- ───────────────────────── Audit (append-only) ─────────────────────────
create table admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references profiles (id),
  actor_role app_role,
  action text not null check (action ~ '^[a-z_]+(\.[a-z_]+)+$'),
  target text not null,
  details text,
  issue_id uuid references website_issues (id),
  environment app_environment not null,
  correlation_id text,
  created_at timestamptz not null default now()
);
create index admin_audit_logs_time_idx on admin_audit_logs (created_at desc);
create index admin_audit_logs_issue_idx on admin_audit_logs (issue_id) where issue_id is not null;

create or replace function forbid_audit_changes() returns trigger language plpgsql as $$
begin raise exception 'Audit logs are append-only'; end $$;
create trigger admin_audit_logs_immutable before update or delete on admin_audit_logs for each row execute function forbid_audit_changes();

create view issue_audit_logs with (security_invoker = true) as
  select * from admin_audit_logs where issue_id is not null;

-- ───────────────────────── Row-level security ─────────────────────────
alter table profiles enable row level security;
alter table user_roles enable row level security;
alter table permissions enable row level security;
alter table role_permissions enable row level security;
alter table staff_permissions enable row level security;
alter table grantable_permissions enable row level security;
alter table feature_flags enable row level security;
alter table feature_flag_configs enable row level security;
alter table feature_flag_history enable row level security;
alter table seeds enable row level security;
alter table replies enable row level security;
alter table reactions enable row level security;
alter table reposts enable row level security;
alter table connections enable row level security;
alter table user_blocks enable row level security;
alter table user_mutes enable row level security;
alter table saved_seeds enable row level security;
alter table prayer_journals enable row level security;
alter table bible_studies enable row level security;
alter table fellowship_circles enable row level security;
alter table circle_members enable row level security;
alter table website_issues enable row level security;
alter table issue_attachments enable row level security;
alter table issue_assignments enable row level security;
alter table issue_status_history enable row level security;
alter table issue_comments enable row level security;
alter table issue_internal_notes enable row level security;
alter table qa_verification_results enable row level security;
alter table issue_feature_flag_links enable row level security;
alter table account_restrictions enable row level security;
alter table content_reports enable row level security;
alter table moderation_decisions enable row level security;
alter table appeals enable row level security;
alter table notifications enable row level security;
alter table admin_audit_logs enable row level security;

create or replace function can_post() returns boolean language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from account_restrictions
    where user_id = auth.uid() and status in ('Posting Restricted', 'Temporarily Suspended', 'Pending Review', 'Permanently Banned')
      and starts_at <= now() and (ends_at is null or ends_at > now()))
$$;

-- Profiles: signed-in members read; each edits their own.
create policy profiles_read on profiles for select to authenticated using (true);
create policy profiles_update_own on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Roles and permissions: readable by staff who manage them; changed only by server code.
create policy roles_read on user_roles for select to authenticated using (user_id = auth.uid() or has_permission('staff.manage'));
create policy permissions_read on permissions for select to authenticated using (true);
create policy role_permissions_read on role_permissions for select to authenticated using (true);
create policy grantable_read on grantable_permissions for select to authenticated using (true);
create policy staff_permissions_read on staff_permissions for select to authenticated using (user_id = auth.uid() or has_permission('staff.manage'));
-- Only the Owner grants or removes individual permissions, never to themselves; the trigger
-- below limits each role to its grantable list (prevents privilege escalation).
create policy staff_permissions_grant on staff_permissions for insert to authenticated
  with check (is_owner() and user_id <> auth.uid() and granted_by = auth.uid());
create policy staff_permissions_revoke on staff_permissions for delete to authenticated using (is_owner());

-- Feature flags: definitions readable; configuration readable by features.read; changes via server.
create policy flags_read on feature_flags for select to authenticated using (true);
create policy flag_configs_read on feature_flag_configs for select to authenticated using (has_permission('features.read'));
-- Production rows need features.manage.production (Owner, or a developer the Owner authorized).
create policy flag_configs_write on feature_flag_configs for update to authenticated
  using (has_permission('features.manage') and (environment <> 'production' or has_permission('features.manage.production')))
  with check (has_permission('features.manage') and (environment <> 'production' or has_permission('features.manage.production')) and reason is not null);
create policy flag_history_read on feature_flag_history for select to authenticated using (has_permission('features.read'));

-- Seeds: live content is public to members; authors see their own held content.
-- New content always starts 'held'; only the moderation service (service role) makes it 'live'.
create policy seeds_read on seeds for select to authenticated using (status = 'live' or author_id = auth.uid() or has_permission('moderation.review'));
create policy seeds_insert on seeds for insert to authenticated with check (author_id = auth.uid() and status = 'held' and can_post());
create policy seeds_update_own on seeds for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid() and status = 'held' and can_post());
create policy seeds_delete_own on seeds for delete to authenticated using (author_id = auth.uid());

create policy replies_read on replies for select to authenticated using (status = 'live' or author_id = auth.uid() or has_permission('moderation.review'));
create policy replies_insert on replies for insert to authenticated with check (author_id = auth.uid() and status = 'held' and can_post());
create policy replies_delete_own on replies for delete to authenticated using (author_id = auth.uid());

create policy reactions_read on reactions for select to authenticated using (true);
create policy reactions_write on reactions for insert to authenticated with check (user_id = auth.uid());
create policy reactions_delete on reactions for delete to authenticated using (user_id = auth.uid());

create policy reposts_read on reposts for select to authenticated using (status = 'live' or user_id = auth.uid());
create policy reposts_insert on reposts for insert to authenticated with check (user_id = auth.uid() and status = 'held' and can_post());
create policy reposts_delete on reposts for delete to authenticated using (user_id = auth.uid());

create policy connections_read on connections for select to authenticated using (true);
create policy connections_write on connections for insert to authenticated with check (follower_id = auth.uid());
create policy connections_delete on connections for delete to authenticated using (follower_id = auth.uid());

create policy blocks_own on user_blocks for all to authenticated using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());
create policy mutes_own on user_mutes for all to authenticated using (muter_id = auth.uid()) with check (muter_id = auth.uid());

-- Saved Seeds, Prayer Closet and Bible studies are private to their owner. No staff policy exists.
create policy saved_own on saved_seeds for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy prayer_own on prayer_journals for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy studies_own on bible_studies for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy circles_read on fellowship_circles for select to authenticated using (true);
create policy circle_members_read on circle_members for select to authenticated using (true);
create policy circle_join on circle_members for insert to authenticated with check (user_id = auth.uid() and role = 'member');
create policy circle_leave on circle_members for delete to authenticated using (user_id = auth.uid());

-- Issues: reporters create (flag + permission) and read their own (flag); staff read all
-- while Issue Management is on; the Owner always keeps access.
create policy issues_insert on website_issues for insert to authenticated
  with check (reporter_id = auth.uid() and has_permission('issues.create') and is_flag_enabled('website_issue_reporting')
              and status = 'New' and priority = 'Unset' and assignee_id is null);
create policy issues_read_own on website_issues for select to authenticated
  using (reporter_id = auth.uid() and has_permission('issues.read.own') and is_flag_enabled('my_reported_issues'));
create policy issues_read_staff on website_issues for select to authenticated
  using (has_permission('issues.read.all') and (is_flag_enabled('issue_management') or is_owner()));
create policy issues_update_staff on website_issues for update to authenticated
  using (has_permission('issues.manage') and (is_flag_enabled('issue_management') or is_owner()))
  with check (has_permission('issues.manage'));

create policy attachments_insert on issue_attachments for insert to authenticated
  with check (uploaded_by = auth.uid() and is_flag_enabled('issue_attachments')
              and exists (select 1 from website_issues i where i.id = issue_id and i.reporter_id = auth.uid()));
create policy attachments_read on issue_attachments for select to authenticated
  using (exists (select 1 from website_issues i where i.id = issue_id and (i.reporter_id = auth.uid() or has_permission('issues.read.all'))));

create policy status_history_read on issue_status_history for select to authenticated
  using (has_permission('issues.read.all') or exists (select 1 from website_issues i where i.id = issue_id and i.reporter_id = auth.uid() and field = 'status'));
create policy assignments_staff on issue_assignments for select to authenticated using (has_permission('issues.read.all'));
create policy comments_read on issue_comments for select to authenticated
  using (has_permission('issues.read.all') or exists (select 1 from website_issues i where i.id = issue_id and i.reporter_id = auth.uid()));
create policy comments_write on issue_comments for insert to authenticated with check (has_permission('issues.manage') and author_id = auth.uid());
create policy notes_staff_read on issue_internal_notes for select to authenticated using (has_permission('issues.read.all'));
create policy notes_staff_write on issue_internal_notes for insert to authenticated with check (has_permission('issues.manage') and author_id = auth.uid());
create policy qa_read on qa_verification_results for select to authenticated using (has_permission('issues.read.all'));
create policy qa_write on qa_verification_results for insert to authenticated
  with check (has_permission('issues.verify') and verified_by = auth.uid() and is_flag_enabled('issue_qa_verification'));
create policy issue_flags_read on issue_feature_flag_links for select to authenticated using (has_permission('issues.read.all'));
create policy issue_flags_write on issue_feature_flag_links for insert to authenticated with check (has_permission('issues.manage'));

-- Moderation
create policy restrictions_read on account_restrictions for select to authenticated using (user_id = auth.uid() or has_permission('moderation.review'));
create policy reports_insert on content_reports for insert to authenticated with check (reporter_id = auth.uid());
create policy reports_read on content_reports for select to authenticated using (has_permission('moderation.review'));
create policy decisions_read on moderation_decisions for select to authenticated using (has_permission('moderation.review'));
create policy appeals_own on appeals for insert to authenticated with check (user_id = auth.uid());
create policy appeals_read on appeals for select to authenticated using (user_id = auth.uid() or has_permission('moderation.review'));

create policy notifications_own on notifications for select to authenticated using (recipient_id = auth.uid());
create policy notifications_mark_read on notifications for update to authenticated using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

-- Audit: readable with audit.read; written only by server code (service role), never by clients.
create policy audit_read on admin_audit_logs for select to authenticated using (has_permission('audit.read'));

-- ───────────────────────── Closed beta and registration ─────────────────────────
-- Rules (mirrors src/features/beta-access and src/lib/feature-flags.js registrationMode):
--   new_user_registration off  → no new accounts at all, invited or not;
--   closed_beta_mode on        → a valid, unused, unexpired invitation is required;
--   anything ambiguous (Closed Beta Mode configured on but overridden or partly rolled out) → closed;
--   turning closed_beta_mode off also turns new_user_registration off, and only the Owner may
--   open public registration.
-- Invitation tokens are never stored: only their SHA-256 hash.

create table beta_invitations (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  email citext,
  note text check (length(note) <= 120),
  created_by uuid references profiles (id), -- null only for the Owner bootstrap invitation
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_by uuid references profiles (id),
  accepted_at timestamptz,
  revoked_at timestamptz,
  check (expires_at > created_at),
  check (accepted_at is null or revoked_at is null)
);
create index beta_invitations_open_idx on beta_invitations (expires_at) where accepted_at is null and revoked_at is null;
alter table beta_invitations enable row level security;
-- Read by beta managers; all writes go through the functions below.
create policy beta_invitations_read on beta_invitations for select to authenticated using (has_permission('beta.manage'));

create or replace function invitation_hash(token text) returns text language sql immutable as $$
  select encode(sha256(convert_to(upper(btrim(token)), 'UTF8')), 'hex')
$$;

-- 'invite', 'public' or 'unavailable', failing closed.
create or replace function registration_mode() returns text
language sql stable security definer set search_path = public as $$
  select case
    when not is_flag_enabled('new_user_registration') then 'unavailable'
    when coalesce((select c.enabled and c.rollout = 100 and c.targeting->>'mode' = 'all'
                   from feature_flag_configs c
                   where c.flag_key = 'closed_beta_mode' and c.environment = app_environment()), false)
         and is_flag_enabled('closed_beta_mode') then 'invite'
    when coalesce((select c.enabled from feature_flag_configs c
                   where c.flag_key = 'closed_beta_mode' and c.environment = app_environment()), true)
         or coalesce((select emergency_off from feature_flags where key = 'closed_beta_mode'), true) then 'unavailable'
    else 'public'
  end
$$;

-- Lets the sign-up page say whether a code is usable before creating the account. Reveals nothing else.
create or replace function invitation_is_valid(token text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from beta_invitations
    where token_hash = invitation_hash(token) and accepted_at is null and revoked_at is null and expires_at > now())
$$;

-- Every new auth user (app sign-up or dashboard) passes the registration rules and gets a Member profile.
-- Sign-up metadata: username, first_name, last_name, journey ('new_believer' | 'disciple'), invitation.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  mode text := registration_mode();
  inv beta_invitations;
begin
  if mode = 'unavailable' then
    raise exception 'Registration is closed' using errcode = 'insufficient_privilege';
  end if;
  if mode = 'invite' then
    if not is_flag_enabled('beta_invitations') then
      raise exception 'Beta invitations are paused' using errcode = 'insufficient_privilege';
    end if;
    select * into inv from beta_invitations
      where token_hash = invitation_hash(coalesce(meta->>'invitation', ''))
        and accepted_at is null and revoked_at is null and expires_at > now()
      for update;
    if inv.id is null then
      raise exception 'A valid invitation is required' using errcode = 'insufficient_privilege';
    end if;
  end if;
  insert into profiles (id, username, first_name, last_name, journey, beta_tester)
    values (new.id, meta->>'username', meta->>'first_name', meta->>'last_name', (meta->>'journey')::journey, inv.id is not null);
  insert into user_roles (user_id, role) values (new.id, 'member');
  if inv.id is not null then
    update beta_invitations set accepted_by = new.id, accepted_at = now() where id = inv.id;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- Owner tools. Each checks the caller's permission itself.
create or replace function create_beta_invitation(invitee_email text default null, invitation_note text default null)
returns text language plpgsql security definer set search_path = public as $$
declare token text := upper(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));
begin
  if not has_permission('beta.manage') then raise exception 'Not allowed' using errcode = 'insufficient_privilege'; end if;
  if not is_flag_enabled('beta_invitations') then raise exception 'Beta invitations are switched off' using errcode = 'insufficient_privilege'; end if;
  insert into beta_invitations (token_hash, email, note, created_by, expires_at)
    values (invitation_hash(token), nullif(btrim(invitee_email), ''), nullif(btrim(invitation_note), ''), auth.uid(), now() + interval '7 days');
  return token; -- shown once to the Owner; only the hash is kept
end $$;

create or replace function revoke_beta_invitation(invitation_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not has_permission('beta.manage') then raise exception 'Not allowed' using errcode = 'insufficient_privilege'; end if;
  update beta_invitations set revoked_at = now() where id = invitation_id and accepted_at is null and revoked_at is null;
  if not found then raise exception 'Only pending invitations can be revoked' using errcode = 'check_violation'; end if;
end $$;

-- Pausing a tester blocks sign-in through Supabase Auth's own ban field. Testers only.
create or replace function set_tester_access(tester uuid, allowed boolean) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not has_permission('beta.manage') then raise exception 'Not allowed' using errcode = 'insufficient_privilege'; end if;
  if not exists (select 1 from profiles where id = tester and beta_tester) then
    raise exception 'Not a beta tester' using errcode = 'check_violation';
  end if;
  update auth.users set banned_until = case when allowed then null else 'infinity'::timestamptz end where id = tester;
end $$;

-- One-time Owner provisioning, run by whoever controls the database (SQL editor), never by the app:
--   1. select create_bootstrap_invitation();      -- returns a one-time code
--   2. sign up in the app with that code (as an ordinary member)
--   3. select assign_first_owner('<your username>');
-- assign_first_owner refuses once any Owner exists.
create or replace function create_bootstrap_invitation() returns text
language plpgsql security definer set search_path = public as $$
declare token text := upper(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));
begin
  if exists (select 1 from user_roles where role = 'owner') then
    raise exception 'An Owner already exists' using errcode = 'insufficient_privilege';
  end if;
  insert into beta_invitations (token_hash, note, created_by, expires_at)
    values (invitation_hash(token), 'Owner bootstrap', null, now() + interval '1 day');
  return token;
end $$;

create or replace function assign_first_owner(owner_username text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from user_roles where role = 'owner') then
    raise exception 'An Owner already exists' using errcode = 'insufficient_privilege';
  end if;
  update user_roles set role = 'owner' where user_id = (select id from profiles where username = owner_username);
  if not found then raise exception 'No account with that username' using errcode = 'no_data_found'; end if;
end $$;

-- Opening public registration (registration on while Closed Beta Mode is off) is the Owner's decision alone.
create or replace function guard_public_registration() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.flag_key = 'new_user_registration' and new.enabled and not old.enabled and auth.uid() is not null
     and not coalesce((select enabled from feature_flag_configs where flag_key = 'closed_beta_mode' and environment = new.environment), false)
     and not is_owner() then
    raise exception 'Only the Owner can open public registration' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;
create trigger flag_configs_guard_registration before update on feature_flag_configs for each row execute function guard_public_registration();

-- Leaving closed beta switches registration off too, so public registration always needs a separate decision.
create or replace function close_registration_with_beta() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.flag_key = 'closed_beta_mode' and old.enabled and not new.enabled then
    update feature_flag_configs
      set enabled = false, updated_at = now(), updated_by = new.updated_by,
          reason = 'Closed Beta Mode was turned off. Public registration needs a separate decision by the Owner.'
      where flag_key = 'new_user_registration' and environment = new.environment and enabled;
  end if;
  return null;
end $$;
create trigger flag_configs_close_registration after update on feature_flag_configs for each row execute function close_registration_with_beta();

-- ───────────────────────── Owner statistics ─────────────────────────
-- Counts from stored rows only (definitions in docs/owner-analytics.md). Owner (analytics.read) only.
create or replace function owner_metrics() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
declare env app_environment := app_environment();
begin
  if not has_permission('analytics.read') then raise exception 'Not allowed' using errcode = 'insufficient_privilege'; end if;
  return jsonb_build_object(
    'users_total', (select count(*) from profiles),
    'users_active', (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'users_new', (select count(*) from profiles where created_at > now() - interval '7 days'),
    'journey_new', (select count(*) from profiles where journey = 'new_believer'),
    'journey_disciple', (select count(*) from profiles where journey = 'disciple'),
    'staff_admins', (select count(*) from user_roles where role = 'administrator'),
    'staff_mods', (select count(*) from user_roles where role = 'moderator'),
    'seeds_published', (select count(*) from seeds where status = 'live'),
    'amens', (select count(*) from reactions r join seeds s on s.id = r.seed_id where s.status = 'live'),
    'replies', (select count(*) from replies r join seeds s on s.id = r.seed_id where r.status = 'live' and s.status = 'live'),
    'reposts', (select count(*) from reposts where status = 'live'),
    'issues_total', (select count(*) from website_issues),
    'issues_confirmed', (select count(*) from website_issues where status not in ('New', 'Won''t Fix', 'Duplicate')),
    'mod_pending', (select count(*) from content_reports where status = 'pending'),
    'suspended', (select count(distinct user_id) from account_restrictions where status = 'Temporarily Suspended' and starts_at <= now() and (ends_at is null or ends_at > now())),
    'banned', (select count(distinct user_id) from account_restrictions where status = 'Permanently Banned' and starts_at <= now()),
    'flags_on', (select count(*) from feature_flag_configs where environment = env and enabled),
    'flags_off', (select count(*) from feature_flag_configs where environment = env and not enabled)
  );
end $$;

-- Functions that only the database operator may run.
revoke all on function create_bootstrap_invitation() from public;
revoke all on function assign_first_owner(text) from public;
revoke all on function handle_new_user() from public;

commit;
