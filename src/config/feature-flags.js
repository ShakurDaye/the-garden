// @ts-check
/**
 * Feature flag definitions: metadata and safe defaults only.
 * Runtime on/off states live in the flag store (state `flagState`, a database table in production),
 * per environment, and are read through src/lib/feature-flags.js — never checked ad hoc.
 *
 * Essential authentication, authorization, security enforcement and owner recovery are
 * deliberately NOT feature flags and cannot be switched off here.
 */
import { ENVIRONMENTS } from './environment.js';

/**
 * @typedef {Object} FlagDefinition
 * @property {string} key
 * @property {string} name
 * @property {string} category
 * @property {string} description
 * @property {boolean} implemented   Whether working code exists. Unimplemented flags always evaluate off.
 * @property {boolean} defaultEnabled
 * @property {string[]} dependsOn    Flags that must also be on.
 * @property {string} [note]         Behaviour that holds even when the flag is off.
 */

/** @type {readonly FlagDefinition[]} */
export const FLAG_DEFINITIONS = Object.freeze([
  {
    key: 'new_user_registration',
    name: 'New User Registration',
    category: 'Access',
    description: 'Controls whether new accounts can be created at all, including invited beta testers.',
    implemented: true,
    defaultEnabled: true,
    dependsOn: [],
    note: 'Off blocks every new account, even with an invitation. Existing members keep signing in.',
  },
  {
    key: 'closed_beta_mode',
    name: 'Closed Beta Mode',
    category: 'Access',
    description: 'Controls whether new registrations are restricted to approved invitations.',
    implemented: true,
    defaultEnabled: true,
    dependsOn: [],
    note: 'Turning this off also turns New User Registration off in the same environment, so public registration always needs a separate, intentional change by the Owner.',
  },
  {
    key: 'beta_invitations',
    name: 'Beta Invitations',
    category: 'Access',
    description: 'Controls the creation and acceptance of beta invitations.',
    implemented: true,
    defaultEnabled: true,
    dependsOn: [],
    note: 'Off pauses new invitations and blocks accepting existing ones. Testers who already have accounts keep signing in.',
  },
  {
    key: 'help_support_button',
    name: 'Help & Support Button',
    category: 'Issue Management',
    description:
      'Controls the visibility and availability of the Help & Support question mark button within the main application navigation.',
    implemented: true,
    defaultEnabled: true,
    dependsOn: [],
    note: 'Controls the navigation entry point only. Report an Issue and My Reported Issues keep working at their own links when their own flags allow, and all issue data is kept.',
  },
  {
    key: 'website_issue_reporting',
    name: 'Website Issue Reporting',
    category: 'Issue Management',
    description: 'Controls whether members can submit technical website issues.',
    implemented: true,
    defaultEnabled: true,
    dependsOn: [],
    note: 'Turning this off keeps every existing issue, attachment, note, assignment and QA record. The security vulnerability channel stays open.',
  },
  {
    key: 'issue_management',
    name: 'Issue Management Dashboard',
    category: 'Issue Management',
    description: 'Controls authorized staff access to the centralized issue management dashboard.',
    implemented: true,
    defaultEnabled: true,
    dependsOn: [],
    note: 'The Owner always keeps essential access.',
  },
  {
    key: 'my_reported_issues',
    name: 'My Reported Issues',
    category: 'Issue Management',
    description: 'Controls member access to their previously submitted issue history.',
    implemented: true,
    defaultEnabled: true,
    dependsOn: [],
  },
  {
    key: 'issue_attachments',
    name: 'Issue Attachments',
    category: 'Issue Management',
    description: 'Controls screenshot, screen recording and supporting file uploads.',
    implemented: true,
    defaultEnabled: true,
    dependsOn: ['website_issue_reporting'],
    note: 'Text-only issue reports still work when this is off.',
  },
  {
    key: 'issue_diagnostics',
    name: 'Automatic Diagnostic Collection',
    category: 'Issue Management',
    description: 'Controls automatic collection of permitted technical diagnostic information.',
    implemented: true,
    defaultEnabled: true,
    dependsOn: ['website_issue_reporting'],
    note: 'Manual issue reports still work when this is off.',
  },
  {
    key: 'issue_notifications',
    name: 'Issue Notifications',
    category: 'Issue Management',
    description: 'Controls optional issue-related notifications.',
    implemented: true,
    defaultEnabled: true,
    dependsOn: [],
  },
  {
    key: 'issue_qa_verification',
    name: 'QA Verification',
    category: 'Issue Management',
    description: 'Controls the dedicated QA testing and retesting interface.',
    implemented: true,
    defaultEnabled: true,
    dependsOn: ['issue_management'],
    note: 'Confirmed defects still cannot be closed without a passing QA result.',
  },
  {
    key: 'issue_kanban_board',
    name: 'Issue Kanban Board',
    category: 'Issue Management',
    description: 'Controls the Kanban board interface.',
    implemented: true,
    defaultEnabled: true,
    dependsOn: ['issue_management'],
    note: 'The standard backlog table stays available.',
  },
  {
    key: 'issue_external_integration',
    name: 'External Bug Tracker Integration',
    category: 'Issue Management',
    description: 'Controls integrations with Azure DevOps, GitHub Issues, Jira or other supported services.',
    implemented: false,
    defaultEnabled: false,
    dependsOn: ['issue_management'],
    note: 'Stays off until a working integration is implemented and verified.',
  },
]);

/** @param {string} key */
export const getFlagDefinition = (key) => FLAG_DEFINITIONS.find((f) => f.key === key);

/**
 * @typedef {Object} FlagConfig
 * @property {boolean} enabled
 * @property {number} rollout                 0–100, percentage of users
 * @property {{mode:'all'|'roles'|'users', roles:string[], users:string[]}} targeting
 * @property {number|null} updatedAt
 * @property {string|null} updatedBy
 * @property {string|null} reason
 * @property {string|null} issueId
 */

/** @returns {FlagConfig} */
const defaultConfig = (/** @type {FlagDefinition} */ def) => ({
  enabled: def.implemented && def.defaultEnabled,
  rollout: 100,
  targeting: { mode: 'all', roles: [], users: [] },
  updatedAt: null,
  updatedBy: null,
  reason: null,
  issueId: null,
});

/** Initial per-environment configuration built from the safe defaults. */
export function initialFlagState() {
  /** @type {Record<string,Record<string,FlagConfig>>} */
  const state = {};
  for (const env of ENVIRONMENTS) {
    state[env] = {};
    for (const def of FLAG_DEFINITIONS) state[env][def.key] = defaultConfig(def);
  }
  return state;
}
