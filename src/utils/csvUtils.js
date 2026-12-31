import { TICKET_HEADERS, TICKET_TYPES, PRIORITIES, STATUSES, SEVERITIES } from '../constants';
import { ticketToRow, getTodayISO, getNowDateTimeISO } from './ticketUtils';

/**
 * Escapes a value for CSV RFC-4180 compliance.
 */
const escapeCsvCell = (value) => {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Exports an array of tickets to a downloadable CSV file.
 */
export const exportTicketsToCsv = (tickets, filename = 'tickets-export.csv') => {
  const headers = ['Application', ...TICKET_HEADERS];
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...tickets.map((t) => [t.appName || '', ...ticketToRow(t)].map(escapeCsvCell).join(',')),
  ];

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Parses a CSV string into a 2D array of strings (handles quoted commas and newlines).
 */
export const parseCsvText = (text) => {
  const rows = [];
  let currentRow = [];
  let currentVal = '';
  let inQuotes = false;

  const cleanText = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentVal += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentVal += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentVal);
        currentVal = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentVal);
        rows.push(currentRow);
        currentRow = [];
        currentVal = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentVal);
        rows.push(currentRow);
        currentRow = [];
        currentVal = '';
      } else {
        currentVal += ch;
      }
    }
  }

  if (currentVal.length > 0 || currentRow.length > 0) {
    currentRow.push(currentVal);
    rows.push(currentRow);
  }

  return rows.filter((r) => r.some((cell) => String(cell).trim() !== ''));
};

/**
 * Maps parsed CSV rows (with header row) to partial Ticket objects ready for import.
 */
export const mapCsvToTicketPayloads = (csvText) => {
  const rows = parseCsvText(csvText);
  if (rows.length < 2) {
    throw new Error('CSV must include a header row and at least one data row.');
  }

  const rawHeaders = rows[0].map((h) => h.trim().toLowerCase());
  const headerIndex = (candidates) => {
    for (const c of candidates) {
      const idx = rawHeaders.indexOf(c.toLowerCase());
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const col = {
    title: headerIndex(['title', 'summary', 'subject']),
    description: headerIndex(['description', 'details']),
    ticketType: headerIndex(['ticket type', 'type']),
    priority: headerIndex(['priority']),
    status: headerIndex(['status']),
    createdDate: headerIndex(['created date', 'created']),
    module: headerIndex(['module', 'component']),
    assignee: headerIndex(['assignee', 'owner']),
    environment: headerIndex(['environment', 'env']),
    stepsToReproduce: headerIndex(['steps to reproduce', 'steps']),
    expectedResult: headerIndex(['expected result', 'expected']),
    actualResult: headerIndex(['actual result', 'actual']),
    acceptanceCriteria: headerIndex(['acceptance criteria']),
    dueDate: headerIndex(['due date', 'due']),
    completedDate: headerIndex(['completed date', 'completed']),
    severity: headerIndex(['severity']),
    reporter: headerIndex(['reporter']),
    startedDate: headerIndex(['started date', 'started']),
    gitBranchPr: headerIndex(['git branch / pr', 'git branch', 'pr']),
    referenceAttachment: headerIndex(['reference / attachment', 'reference', 'attachment']),
    remarks: headerIndex(['remarks', 'notes']),
  };

  if (col.title === -1) {
    throw new Error('CSV must contain a "Title" column.');
  }

  const normalizeOption = (val, allowed, fallback) => {
    if (!val) return fallback;
    const match = allowed.find((opt) => opt.toLowerCase() === val.trim().toLowerCase());
    return match || fallback;
  };

  const payloads = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const get = (idx) => (idx >= 0 && r[idx] !== undefined ? String(r[idx]).trim() : '');
    const title = get(col.title);
    if (!title) continue;

    const status = normalizeOption(get(col.status), STATUSES, 'Backlog');
    const createdDate = get(col.createdDate) || getNowDateTimeISO();
    const completedDate =
      status === 'Done' ? get(col.completedDate) || getTodayISO() : get(col.completedDate);

    payloads.push({
      title,
      description: get(col.description),
      ticketType: normalizeOption(get(col.ticketType), TICKET_TYPES, 'Task'),
      priority: normalizeOption(get(col.priority), PRIORITIES, 'Medium'),
      status,
      createdDate,
      module: get(col.module),
      assignee: get(col.assignee),
      environment: get(col.environment),
      stepsToReproduce: get(col.stepsToReproduce),
      expectedResult: get(col.expectedResult),
      actualResult: get(col.actualResult),
      acceptanceCriteria: get(col.acceptanceCriteria),
      dueDate: get(col.dueDate),
      completedDate,
      severity: normalizeOption(get(col.severity), SEVERITIES, 'Minor'),
      reporter: get(col.reporter),
      startedDate: get(col.startedDate),
      gitBranchPr: get(col.gitBranchPr),
      referenceAttachment: get(col.referenceAttachment),
      remarks: get(col.remarks),
    });
  }

  if (payloads.length === 0) {
    throw new Error('No valid ticket rows found in CSV.');
  }

  return payloads;
};
