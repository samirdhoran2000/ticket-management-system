export const GOOGLE_SHEETS_BASE_URL = 'https://sheets.googleapis.com/v4/spreadsheets';
export const GOOGLE_AUTH_URL = 'https://oauth2.googleapis.com/token';
export const GOOGLE_SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

// Application-specific localStorage keys (never clear unrelated keys on logout)
export const LOCAL_STORAGE_KEYS = {
  CREDENTIALS: 'ticket_mgmt_creds',
  SPREADSHEET_ID: 'ticket_mgmt_spreadsheet_id',
  SPREADSHEET_TITLE: 'ticket_mgmt_spreadsheet_title',
  SELECTED_WORKSHEET: 'ticket_mgmt_selected_worksheet',
  SELECTED_SHEET_GID: 'ticket_mgmt_selected_sheet_gid',
  ALL_SHEETS: 'ticket_mgmt_all_sheets',
  THEME: 'ticket_mgmt_theme',
  SIDEBAR_COLLAPSED: 'ticket_mgmt_sidebar_collapsed',
};

export const SYSTEM_SHEETS = {
  DASHBOARD: 'Dashboard',
  REGISTRY: 'Application Registry',
};

export const DEFAULT_SPREADSHEET_TITLE = 'Application Ticket Management';

export const REGISTRY_HEADERS = [
  'App ID',
  'Application Name',
  'Prefix',
  'Worksheet Name',
  'Sheet ID',
  'Status',
  'Next Sequence',
  'Description',
  'Created Date',
];

export const TICKET_HEADERS = [
  'Ticket ID',              // A (0) - Essential, immutable
  'Title',                  // B (1) - Essential
  'Description',            // C (2) - Essential
  'Ticket Type',            // D (3) - Essential
  'Priority',               // E (4) - Essential
  'Status',                 // F (5) - Essential
  'Created Date',           // G (6) - Essential, immutable
  'Module',                 // H (7) - Important
  'Assignee',               // I (8) - Important
  'Environment',            // J (9) - Important
  'Steps to Reproduce',     // K (10) - Important
  'Expected Result',        // L (11) - Important
  'Actual Result',          // M (12) - Important
  'Acceptance Criteria',    // N (13) - Important
  'Due Date',               // O (14) - Important
  'Completed Date',         // P (15) - Important (auto-managed)
  'Severity',               // Q (16) - Important
  'Reporter',               // R (17) - Optional
  'Started Date',           // S (18) - Optional
  'Git Branch / PR',        // T (19) - Optional
  'Reference / Attachment', // U (20) - Optional
  'Remarks',                // V (21) - Optional
];

export const TICKET_TYPES = [
  'Bug',
  'Feature',
  'Improvement',
  'Task',
  'Technical Debt',
  'Research / Investigation',
  'Maintenance',
];

export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

export const SEVERITIES = ['Blocker', 'Critical', 'Major', 'Minor', 'Trivial'];

export const STATUSES = [
  'Backlog',
  'To Do',
  'In Progress',
  'On Hold',
  'In Review',
  'Testing',
  'Reopened',
  'Done',
  'Cancelled',
];

export const OPEN_STATUSES = [
  'Backlog',
  'To Do',
  'In Progress',
  'On Hold',
  'In Review',
  'Testing',
  'Reopened',
];

export const CLOSED_STATUSES = ['Done', 'Cancelled'];

export const APP_STATUSES = ['Active', 'Maintenance', 'Archived'];

export const ENVIRONMENTS = [
  'Production',
  'Staging',
  'QA / Testing',
  'Development',
  'Local',
];

export const CHART_COLORS = {
  statuses: {
    Backlog: '#94a3b8',
    'To Do': '#64748b',
    'In Progress': '#6366f1',
    'On Hold': '#f59e0b',
    'In Review': '#8b5cf6',
    Testing: '#06b6d4',
    Reopened: '#f97316',
    Done: '#10b981',
    Cancelled: '#71717a',
  },
  priorities: {
    Critical: '#ef4444',
    High: '#f97316',
    Medium: '#eab308',
    Low: '#3b82f6',
  },
  types: {
    Bug: '#ef4444',
    Feature: '#6366f1',
    Improvement: '#10b981',
    Task: '#3b82f6',
    'Technical Debt': '#f59e0b',
    'Research / Investigation': '#8b5cf6',
    Maintenance: '#64748b',
  },
};
