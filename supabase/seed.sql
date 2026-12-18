-- Reference data only: permissions, role defaults and feature flag definitions.
-- No people, posts, issues or invitations. Fictional test data lives only in tests/fixtures/
-- and must never be loaded into a shared environment.

begin;

insert into permissions (key, description) values
  ('users.read', 'View member accounts'),
  ('users.manage', 'Change member accounts'),
  ('staff.manage', 'Grant or remove staff permissions'),
  ('moderation.review', 'Review reported and flagged content'),
  ('moderation.suspend', 'Restrict or suspend accounts'),
  ('moderation.ban', 'Permanently ban accounts (after human review)'),
  ('issues.read.own', 'View issues you reported'),
  ('issues.read.all', 'View every reported issue'),
  ('issues.create', 'Report a website issue'),
  ('issues.manage', 'Change issue status, priority and severity'),
  ('issues.assign', 'Assign issues to staff'),
  ('issues.verify', 'Record QA verification results'),
  ('issues.close', 'Close issues'),
  ('features.read', 'View feature flag configuration'),
  ('features.manage', 'Change feature flags in Development, QA and Staging'),
  ('features.manage.production', 'Change feature flags in Production'),
  ('audit.read', 'View audit and application logs'),
  ('analytics.read', 'View platform statistics in the Owner Control Center'),
  ('beta.manage', 'Invite beta testers and manage their access'),
  ('brand.manage', 'View and download The Garden brand assets');

insert into role_permissions (role, permission)
  select 'owner', key from permissions;
insert into role_permissions (role, permission) values
  ('administrator', 'users.read'), ('administrator', 'moderation.review'), ('administrator', 'moderation.suspend'),
  ('administrator', 'issues.create'), ('administrator', 'issues.read.own'), ('administrator', 'issues.read.all'),
  ('administrator', 'issues.manage'), ('administrator', 'issues.assign'), ('administrator', 'issues.verify'),
  ('administrator', 'issues.close'), ('administrator', 'audit.read'),
  ('developer', 'issues.create'), ('developer', 'issues.read.own'), ('developer', 'issues.read.all'), ('developer', 'issues.manage'),
  ('developer', 'features.read'), ('developer', 'features.manage'), ('developer', 'audit.read'),
  ('moderator', 'moderation.review'), ('moderator', 'moderation.suspend'), ('moderator', 'issues.create'), ('moderator', 'issues.read.own'),
  ('member', 'issues.create'), ('member', 'issues.read.own');

-- Individually grantable permissions, by role (mirrors GRANTABLE in src/config/permissions.js).
insert into grantable_permissions (role, permission) values
  ('developer', 'features.manage.production'),
  ('administrator', 'moderation.ban');

insert into feature_flags (key, name, category, description, implemented, depends_on) values
  ('new_user_registration', 'New User Registration', 'Access', 'Controls whether new accounts can be created at all, including invited beta testers.', true, '{}'),
  ('closed_beta_mode', 'Closed Beta Mode', 'Access', 'Controls whether new registrations are restricted to approved invitations.', true, '{}'),
  ('beta_invitations', 'Beta Invitations', 'Access', 'Controls the creation and acceptance of beta invitations.', true, '{}'),
  ('help_support_button', 'Help & Support Button', 'Issue Management', 'Controls the visibility and availability of the Help & Support question mark button within the main application navigation.', true, '{}'),
  ('website_issue_reporting', 'Website Issue Reporting', 'Issue Management', 'Controls whether members can submit technical website issues.', true, '{}'),
  ('issue_management', 'Issue Management Dashboard', 'Issue Management', 'Controls authorized staff access to the centralized issue management dashboard.', true, '{}'),
  ('my_reported_issues', 'My Reported Issues', 'Issue Management', 'Controls member access to their previously submitted issue history.', true, '{}'),
  ('issue_attachments', 'Issue Attachments', 'Issue Management', 'Controls screenshot, screen recording and supporting file uploads.', true, '{website_issue_reporting}'),
  ('issue_diagnostics', 'Automatic Diagnostic Collection', 'Issue Management', 'Controls automatic collection of permitted technical diagnostic information.', true, '{website_issue_reporting}'),
  ('issue_notifications', 'Issue Notifications', 'Issue Management', 'Controls optional issue-related notifications.', true, '{}'),
  ('issue_qa_verification', 'QA Verification', 'Issue Management', 'Controls the dedicated QA testing and retesting interface.', true, '{issue_management}'),
  ('issue_kanban_board', 'Issue Kanban Board', 'Issue Management', 'Controls the Kanban board interface.', true, '{issue_management}'),
  ('issue_external_integration', 'External Bug Tracker Integration', 'Issue Management', 'Controls integrations with Azure DevOps, GitHub Issues, Jira or other supported services.', false, '{issue_management}');

-- Safe defaults per environment: implemented features on, the unimplemented integration off.
insert into feature_flag_configs (flag_key, environment, enabled)
  select f.key, e.env, f.implemented
  from feature_flags f cross join unnest(enum_range(null::app_environment)) as e(env);

commit;
