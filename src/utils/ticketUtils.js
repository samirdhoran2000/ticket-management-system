import { CLOSED_STATUSES, OPEN_STATUSES } from '../constants';

/**
 * Returns today's date in YYYY-MM-DD local format.
 */
export const getTodayISO = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Returns current local date and time in YYYY-MM-DD HH:mm:ss format.
 * Lexicographically sortable and compatible with Google Sheets & Date parsing.
 */
export const getNowDateTimeISO = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

/**
 * Extracts a Google Spreadsheet ID from either a full URL or raw ID string.
 * @param {string} input
 * @returns {string}
 */
export const extractSpreadsheetId = (input) => {
  if (!input) return '';
  const trimmed = String(input).trim();
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }
  return trimmed;
};

/**
 * Generates a clean uppercase ticket prefix from an application name.
 * Example: "Hotel Menu" -> "HM", "WorkLoop" -> "WL", "Tech Amica" -> "TA"
 */
export const suggestAppPrefix = (appName) => {
  if (!appName) return '';
  const cleaned = appName.trim();
  if (!cleaned) return '';

  // Split by spaces or camelCase boundaries
  const words = cleaned
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[\s_-]+/)
    .filter(Boolean);

  if (words.length >= 2) {
    return words
      .slice(0, 3)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
  }

  return cleaned
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 3)
    .toUpperCase();
};

/**
 * Sanitizes a worksheet name for Google Sheets constraints.
 * Disallowed characters: : \ / ? * [ ]
 */
export const sanitizeWorksheetName = (name) => {
  return String(name || '')
    .replace(/[:\\/?*[\]]/g, '')
    .trim()
    .slice(0, 100);
};

/**
 * Formats a ticket ID using prefix and 4-digit zero-padded sequence.
 */
export const formatTicketId = (prefix, sequence) => {
  const cleanPrefix = String(prefix || 'TKT')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  const seqNum = Math.max(1, parseInt(sequence, 10) || 1);
  return `${cleanPrefix}-${String(seqNum).padStart(4, '0')}`;
};

/**
 * Checks if a ticket is overdue (has a Due Date before today and is not Done/Cancelled).
 */
export const isTicketOverdue = (ticket) => {
  if (!ticket || !ticket.dueDate) return false;
  if (CLOSED_STATUSES.includes(ticket.status)) return false;
  const today = getTodayISO();
  return ticket.dueDate < today;
};

/**
 * Converts a raw Google Sheets row array (columns A-V) into a structured Ticket object.
 */
export const rowToTicket = (row, appMeta) => {
  const get = (idx) => (row[idx] !== undefined && row[idx] !== null ? String(row[idx]).trim() : '');
  return {
    ticketId: get(0),
    title: get(1),
    description: get(2),
    ticketType: get(3) || 'Task',
    priority: get(4) || 'Medium',
    status: get(5) || 'Backlog',
    createdDate: get(6) || '',
    module: get(7),
    assignee: get(8),
    environment: get(9),
    stepsToReproduce: get(10),
    expectedResult: get(11),
    actualResult: get(12),
    acceptanceCriteria: get(13),
    dueDate: get(14),
    completedDate: get(15),
    severity: get(16) || 'Minor',
    reporter: get(17),
    startedDate: get(18),
    gitBranchPr: get(19),
    referenceAttachment: get(20),
    remarks: get(21),
    // Attached application metadata (not stored in ticket row)
    appId: appMeta?.appId || '',
    appName: appMeta?.name || '',
    appPrefix: appMeta?.prefix || '',
    worksheetName: appMeta?.worksheetName || '',
    sheetId: appMeta?.sheetId ?? null,
  };
};

/**
 * Converts a Ticket object into a 22-column array matching TICKET_HEADERS (A-V).
 */
export const ticketToRow = (ticket) => [
  ticket.ticketId || '',
  ticket.title || '',
  ticket.description || '',
  ticket.ticketType || 'Task',
  ticket.priority || 'Medium',
  ticket.status || 'Backlog',
  ticket.createdDate || getNowDateTimeISO(),
  ticket.module || '',
  ticket.assignee || '',
  ticket.environment || '',
  ticket.stepsToReproduce || '',
  ticket.expectedResult || '',
  ticket.actualResult || '',
  ticket.acceptanceCriteria || '',
  ticket.dueDate || '',
  ticket.completedDate || '',
  ticket.severity || '',
  ticket.reporter || '',
  ticket.startedDate || '',
  ticket.gitBranchPr || '',
  ticket.referenceAttachment || '',
  ticket.remarks || '',
];

/**
 * Converts a raw Application Registry row array (columns A-I) into an Application object.
 */
export const rowToApplication = (row) => {
  const get = (idx) => (row[idx] !== undefined && row[idx] !== null ? String(row[idx]).trim() : '');
  return {
    appId: get(0),
    name: get(1),
    prefix: get(2),
    worksheetName: get(3),
    sheetId: row[4] !== undefined && row[4] !== '' ? parseInt(row[4], 10) : null,
    status: get(5) || 'Active',
    nextSequence: Math.max(1, parseInt(row[6], 10) || 1),
    description: get(7),
    createdDate: get(8) || '',
  };
};

/**
 * Converts an Application object into a 9-column array matching REGISTRY_HEADERS (A-I).
 */
export const applicationToRow = (app) => [
  app.appId || '',
  app.name || '',
  app.prefix || '',
  app.worksheetName || '',
  app.sheetId !== null && app.sheetId !== undefined ? String(app.sheetId) : '',
  app.status || 'Active',
  String(Math.max(1, parseInt(app.nextSequence, 10) || 1)),
  app.description || '',
  app.createdDate || getTodayISO(),
];

/**
 * Computes dashboard KPI metrics from applications and tickets.
 */
export const computeDashboardStats = (applications, tickets) => {
  const totalApplications = applications.length;
  const totalTickets = tickets.length;
  const openTickets = tickets.filter((t) => OPEN_STATUSES.includes(t.status)).length;
  const inProgressTickets = tickets.filter((t) => t.status === 'In Progress').length;
  const completedTickets = tickets.filter((t) => t.status === 'Done').length;
  const criticalTickets = tickets.filter(
    (t) => t.priority === 'Critical' && !CLOSED_STATUSES.includes(t.status)
  ).length;
  const overdueTickets = tickets.filter((t) => isTicketOverdue(t)).length;

  return {
    totalApplications,
    totalTickets,
    openTickets,
    inProgressTickets,
    completedTickets,
    criticalTickets,
    overdueTickets,
  };
};

/**
 * Builds monthly created vs completed series for the last 6 months (or all months present).
 */
export const computeMonthlyTrends = (tickets) => {
  const monthMap = new Map();

  // Seed last 6 months so chart is always well-structured
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    monthMap.set(key, { key, month: label, created: 0, completed: 0 });
  }

  tickets.forEach((t) => {
    if (t.createdDate && /^\d{4}-\d{2}/.test(t.createdDate)) {
      const key = t.createdDate.slice(0, 7);
      if (!monthMap.has(key)) {
        const [y, m] = key.split('-').map(Number);
        const label = new Date(y, m - 1, 1).toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit',
        });
        monthMap.set(key, { key, month: label, created: 0, completed: 0 });
      }
      monthMap.get(key).created += 1;
    }
    if (t.completedDate && /^\d{4}-\d{2}/.test(t.completedDate)) {
      const key = t.completedDate.slice(0, 7);
      if (!monthMap.has(key)) {
        const [y, m] = key.split('-').map(Number);
        const label = new Date(y, m - 1, 1).toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit',
        });
        monthMap.set(key, { key, month: label, created: 0, completed: 0 });
      }
      monthMap.get(key).completed += 1;
    }
  });

  return Array.from(monthMap.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-12);
};
