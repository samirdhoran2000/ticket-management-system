import { request } from './apiClient';
import {
  DEFAULT_SPREADSHEET_TITLE,
  PRIORITIES,
  REGISTRY_HEADERS,
  SEVERITIES,
  STATUSES,
  SYSTEM_SHEETS,
  TICKET_HEADERS,
  TICKET_TYPES,
  APP_STATUSES,
} from '../constants';

/**
 * Escapes a worksheet name for A1 notation (quotes names containing spaces or special chars)
 * and URL-encodes the resulting range string for REST paths.
 */
export const formatA1Range = (sheetName, cellRange) => {
  const escapedName = `'${String(sheetName).replace(/'/g, "''")}'`;
  return encodeURIComponent(`${escapedName}!${cellRange}`);
};

const rgb = (r, g, b) => ({ red: r / 255, green: g / 255, blue: b / 255 });

/**
 * Fetches spreadsheet metadata including title, URL, and all worksheet properties.
 */
export const fetchSpreadsheetMetadata = async (spreadsheetId, accessToken) => {
  return request(
    `${spreadsheetId}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(title,sheetId,index,gridProperties)`,
    { accessToken }
  );
};

/**
 * Creates a brand-new Master Spreadsheet with pre-configured Dashboard and Application Registry sheets.
 */
export const createMasterSpreadsheet = async (
  accessToken,
  title = DEFAULT_SPREADSHEET_TITLE
) => {
  const created = await request('', {
    method: 'POST',
    accessToken,
    body: JSON.stringify({
      properties: { title },
      sheets: [
        {
          properties: {
            title: SYSTEM_SHEETS.DASHBOARD,
            index: 0,
            gridProperties: { rowCount: 100, columnCount: 10, frozenRowCount: 1 },
          },
        },
        {
          properties: {
            title: SYSTEM_SHEETS.REGISTRY,
            index: 1,
            gridProperties: { rowCount: 200, columnCount: REGISTRY_HEADERS.length, frozenRowCount: 1 },
          },
        },
      ],
    }),
  });

  const spreadsheetId = created.spreadsheetId;
  const dashboardSheet = created.sheets.find(
    (s) => s.properties.title === SYSTEM_SHEETS.DASHBOARD
  )?.properties;
  const registrySheet = created.sheets.find(
    (s) => s.properties.title === SYSTEM_SHEETS.REGISTRY
  )?.properties;

  if (dashboardSheet) {
    await initializeDashboardSheet(spreadsheetId, dashboardSheet.sheetId, accessToken);
  }
  if (registrySheet) {
    await initializeRegistrySheet(spreadsheetId, registrySheet.sheetId, accessToken);
  }

  return created;
};

/**
 * Ensures Dashboard and Application Registry worksheets exist in a connected spreadsheet.
 * Returns the refreshed list of worksheet properties.
 */
export const ensureSystemSheets = async (spreadsheetId, accessToken, existingSheets = []) => {
  const sheets = [...existingSheets];
  const requests = [];

  const hasDashboard = sheets.some((s) => s.title === SYSTEM_SHEETS.DASHBOARD);
  const hasRegistry = sheets.some((s) => s.title === SYSTEM_SHEETS.REGISTRY);

  if (!hasDashboard) {
    requests.push({
      addSheet: {
        properties: {
          title: SYSTEM_SHEETS.DASHBOARD,
          index: 0,
          gridProperties: { rowCount: 100, columnCount: 10, frozenRowCount: 1 },
        },
      },
    });
  }

  if (!hasRegistry) {
    requests.push({
      addSheet: {
        properties: {
          title: SYSTEM_SHEETS.REGISTRY,
          index: hasDashboard ? 1 : 1,
          gridProperties: { rowCount: 200, columnCount: REGISTRY_HEADERS.length, frozenRowCount: 1 },
        },
      },
    });
  }

  if (requests.length > 0) {
    const res = await request(`${spreadsheetId}:batchUpdate`, {
      method: 'POST',
      accessToken,
      body: JSON.stringify({ requests }),
    });

    for (const reply of res.replies || []) {
      if (reply.addSheet?.properties) {
        const props = reply.addSheet.properties;
        sheets.push(props);
        if (props.title === SYSTEM_SHEETS.DASHBOARD) {
          await initializeDashboardSheet(spreadsheetId, props.sheetId, accessToken);
        } else if (props.title === SYSTEM_SHEETS.REGISTRY) {
          await initializeRegistrySheet(spreadsheetId, props.sheetId, accessToken);
        }
      }
    }
  } else {
    // Ensure registry header row is initialized if empty
    const regRows = await fetchRows(spreadsheetId, SYSTEM_SHEETS.REGISTRY, accessToken);
    if (regRows.length === 0) {
      const regSheet = sheets.find((s) => s.title === SYSTEM_SHEETS.REGISTRY);
      if (regSheet) {
        await initializeRegistrySheet(spreadsheetId, regSheet.sheetId, accessToken);
      }
    }
  }

  return sheets;
};

/**
 * Initializes Dashboard worksheet layout and header formatting.
 */
export const initializeDashboardSheet = async (spreadsheetId, sheetId, accessToken) => {
  const rows = [
    ['Multi-Application Ticket Management — Executive Dashboard', '', '', 'Last Synced', new Date().toISOString()],
    [],
    ['Metric', 'Count'],
    ['Total Applications', 0],
    ['Total Tickets', 0],
    ['Open Tickets', 0],
    ['In Progress', 0],
    ['Completed', 0],
    ['Critical Open Tickets', 0],
    ['Overdue Tickets', 0],
    [],
    ['Application', 'Prefix', 'Status', 'Total Tickets', 'Open', 'Completed', 'Critical Open'],
  ];

  await request(
    `${spreadsheetId}/values/${formatA1Range(SYSTEM_SHEETS.DASHBOARD, 'A1:G12')}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      accessToken,
      body: JSON.stringify({ values: rows }),
    }
  );

  await request(`${spreadsheetId}:batchUpdate`, {
    method: 'POST',
    accessToken,
    body: JSON.stringify({
      requests: [
        {
          repeatCell: {
            range: { sheetId: parseInt(sheetId, 10), startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 7 },
            cell: {
              userEnteredFormat: {
                backgroundColor: rgb(30, 41, 59),
                textFormat: { bold: true, fontSize: 12, foregroundColor: rgb(255, 255, 255) },
                verticalAlignment: 'MIDDLE',
              },
            },
            fields: 'userEnteredFormat(backgroundColor,textFormat,verticalAlignment)',
          },
        },
        {
          repeatCell: {
            range: { sheetId: parseInt(sheetId, 10), startRowIndex: 2, endRowIndex: 3, startColumnIndex: 0, endColumnIndex: 2 },
            cell: {
              userEnteredFormat: {
                backgroundColor: rgb(79, 70, 229),
                textFormat: { bold: true, foregroundColor: rgb(255, 255, 255) },
              },
            },
            fields: 'userEnteredFormat(backgroundColor,textFormat)',
          },
        },
        {
          repeatCell: {
            range: { sheetId: parseInt(sheetId, 10), startRowIndex: 11, endRowIndex: 12, startColumnIndex: 0, endColumnIndex: 7 },
            cell: {
              userEnteredFormat: {
                backgroundColor: rgb(79, 70, 229),
                textFormat: { bold: true, foregroundColor: rgb(255, 255, 255) },
              },
            },
            fields: 'userEnteredFormat(backgroundColor,textFormat)',
          },
        },
        {
          updateDimensionProperties: {
            range: { sheetId: parseInt(sheetId, 10), dimension: 'COLUMNS', startIndex: 0, endIndex: 1 },
            properties: { pixelSize: 260 },
            fields: 'pixelSize',
          },
        },
      ],
    }),
  });
};

/**
 * Syncs live summary metrics and per-application rollups to the Dashboard worksheet.
 */
export const syncDashboardSheet = async (spreadsheetId, accessToken, stats, applications, tickets) => {
  const appRows = applications.map((app) => {
    const appTickets = tickets.filter((t) => t.appId === app.appId || t.worksheetName === app.worksheetName);
    const total = appTickets.length;
    const done = appTickets.filter((t) => t.status === 'Done').length;
    const open = appTickets.filter((t) => t.status !== 'Done' && t.status !== 'Cancelled').length;
    const crit = appTickets.filter(
      (t) => t.priority === 'Critical' && t.status !== 'Done' && t.status !== 'Cancelled'
    ).length;
    return [app.name, app.prefix, app.status, total, open, done, crit];
  });

  const values = [
    ['Multi-Application Ticket Management — Executive Dashboard', '', '', 'Last Synced', new Date().toLocaleString()],
    [],
    ['Metric', 'Count'],
    ['Total Applications', stats.totalApplications],
    ['Total Tickets', stats.totalTickets],
    ['Open Tickets', stats.openTickets],
    ['In Progress', stats.inProgressTickets],
    ['Completed', stats.completedTickets],
    ['Critical Open Tickets', stats.criticalTickets],
    ['Overdue Tickets', stats.overdueTickets],
    [],
    ['Application', 'Prefix', 'Status', 'Total Tickets', 'Open', 'Completed', 'Critical Open'],
    ...appRows,
  ];

  // Clear old rows below row 12 first if needed, then write fresh summary
  await request(
    `${spreadsheetId}/values/${formatA1Range(SYSTEM_SHEETS.DASHBOARD, 'A1:G100')}:clear`,
    { method: 'POST', accessToken }
  );

  return request(
    `${spreadsheetId}/values/${formatA1Range(SYSTEM_SHEETS.DASHBOARD, `A1:G${values.length}`)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      accessToken,
      body: JSON.stringify({ values }),
    }
  );
};

/**
 * Initializes the Application Registry worksheet with headers, frozen row, filter, and dropdown validation.
 */
export const initializeRegistrySheet = async (spreadsheetId, sheetId, accessToken) => {
  const sid = parseInt(sheetId, 10);

  await request(
    `${spreadsheetId}/values/${formatA1Range(SYSTEM_SHEETS.REGISTRY, 'A1:I1')}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      accessToken,
      body: JSON.stringify({ values: [REGISTRY_HEADERS] }),
    }
  );

  await request(`${spreadsheetId}:batchUpdate`, {
    method: 'POST',
    accessToken,
    body: JSON.stringify({
      requests: [
        {
          updateSheetProperties: {
            properties: { sheetId: sid, gridProperties: { frozenRowCount: 1 } },
            fields: 'gridProperties.frozenRowCount',
          },
        },
        {
          repeatCell: {
            range: { sheetId: sid, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: REGISTRY_HEADERS.length },
            cell: {
              userEnteredFormat: {
                backgroundColor: rgb(15, 23, 42),
                textFormat: { bold: true, fontSize: 10, foregroundColor: rgb(255, 255, 255) },
                horizontalAlignment: 'LEFT',
                verticalAlignment: 'MIDDLE',
              },
            },
            fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment)',
          },
        },
        {
          setBasicFilter: {
            filter: {
              range: { sheetId: sid, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: REGISTRY_HEADERS.length },
            },
          },
        },
        {
          setDataValidation: {
            range: { sheetId: sid, startRowIndex: 1, startColumnIndex: 5, endColumnIndex: 6 },
            rule: {
              condition: {
                type: 'ONE_OF_LIST',
                values: APP_STATUSES.map((v) => ({ userEnteredValue: v })),
              },
              showCustomUi: true,
              strict: true,
            },
          },
        },
        {
          autoResizeDimensions: {
            dimensions: { sheetId: sid, dimension: 'COLUMNS', startIndex: 0, endIndex: REGISTRY_HEADERS.length },
          },
        },
      ],
    }),
  });
};

/**
 * Applies full formatting, frozen header row, filter, dropdown validations,
 * and conditional formatting rules to an application ticket worksheet.
 */
export const applyTicketSheetFormatting = async (spreadsheetId, sheetId, accessToken) => {
  const sid = parseInt(sheetId, 10);
  const colCount = TICKET_HEADERS.length; // 22 (A-V)

  const dropdownRule = (values, colIndex) => ({
    setDataValidation: {
      range: {
        sheetId: sid,
        startRowIndex: 1,
        startColumnIndex: colIndex,
        endColumnIndex: colIndex + 1,
      },
      rule: {
        condition: {
          type: 'ONE_OF_LIST',
          values: values.map((v) => ({ userEnteredValue: v })),
        },
        showCustomUi: true,
        strict: false,
      },
    },
  });

  const exactTextCondRule = (colIndex, text, bgColor, fgColor, index) => ({
    addConditionalFormatRule: {
      index,
      rule: {
        ranges: [
          {
            sheetId: sid,
            startRowIndex: 1,
            startColumnIndex: colIndex,
            endColumnIndex: colIndex + 1,
          },
        ],
        booleanRule: {
          condition: {
            type: 'TEXT_EQ',
            values: [{ userEnteredValue: text }],
          },
          format: {
            backgroundColor: bgColor,
            textFormat: { bold: true, foregroundColor: fgColor },
          },
        },
      },
    },
  });

  const columnWidths = [
    120, // A: Ticket ID
    280, // B: Title
    320, // C: Description
    150, // D: Ticket Type
    110, // E: Priority
    130, // F: Status
    120, // G: Created Date
    140, // H: Module
    140, // I: Assignee
    130, // J: Environment
    260, // K: Steps to Reproduce
    220, // L: Expected Result
    220, // M: Actual Result
    240, // N: Acceptance Criteria
    120, // O: Due Date
    130, // P: Completed Date
    110, // Q: Severity
    130, // R: Reporter
    120, // S: Started Date
    180, // T: Git Branch / PR
    200, // U: Reference / Attachment
    220, // V: Remarks
  ];

  const widthRequests = columnWidths.map((px, idx) => ({
    updateDimensionProperties: {
      range: { sheetId: sid, dimension: 'COLUMNS', startIndex: idx, endIndex: idx + 1 },
      properties: { pixelSize: px },
      fields: 'pixelSize',
    },
  }));

  const requests = [
    // Freeze Row 1
    {
      updateSheetProperties: {
        properties: { sheetId: sid, gridProperties: { frozenRowCount: 1 } },
        fields: 'gridProperties.frozenRowCount',
      },
    },
    // Header styling
    {
      repeatCell: {
        range: { sheetId: sid, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: colCount },
        cell: {
          userEnteredFormat: {
            backgroundColor: rgb(30, 41, 59),
            textFormat: { bold: true, fontSize: 10, foregroundColor: rgb(255, 255, 255) },
            horizontalAlignment: 'LEFT',
            verticalAlignment: 'MIDDLE',
            wrapStrategy: 'CLIP',
          },
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment,wrapStrategy)',
      },
    },
    // Header row height
    {
      updateDimensionProperties: {
        range: { sheetId: sid, dimension: 'ROWS', startIndex: 0, endIndex: 1 },
        properties: { pixelSize: 36 },
        fields: 'pixelSize',
      },
    },
    // Basic Filter across A:V
    {
      setBasicFilter: {
        filter: {
          range: { sheetId: sid, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: colCount },
        },
      },
    },
    // Dropdown Validations: Type (D=3), Priority (E=4), Status (F=5), Severity (Q=16)
    dropdownRule(TICKET_TYPES, 3),
    dropdownRule(PRIORITIES, 4),
    dropdownRule(STATUSES, 5),
    dropdownRule(SEVERITIES, 16),
    // Conditional formatting for Priority (Col E = 4)
    exactTextCondRule(4, 'Critical', rgb(254, 226, 226), rgb(185, 28, 28), 0),
    exactTextCondRule(4, 'High', rgb(255, 237, 213), rgb(194, 65, 12), 1),
    exactTextCondRule(4, 'Medium', rgb(254, 249, 195), rgb(161, 98, 7), 2),
    exactTextCondRule(4, 'Low', rgb(219, 234, 254), rgb(29, 78, 216), 3),
    // Conditional formatting for Status (Col F = 5)
    exactTextCondRule(5, 'Done', rgb(209, 250, 229), rgb(4, 120, 87), 4),
    exactTextCondRule(5, 'In Progress', rgb(224, 231, 255), rgb(67, 56, 202), 5),
    exactTextCondRule(5, 'Reopened', rgb(255, 237, 213), rgb(194, 65, 12), 6),
    exactTextCondRule(5, 'On Hold', rgb(254, 243, 199), rgb(180, 83, 9), 7),
    exactTextCondRule(5, 'Cancelled', rgb(241, 245, 249), rgb(100, 116, 139), 8),
    ...widthRequests,
  ];

  return request(`${spreadsheetId}:batchUpdate`, {
    method: 'POST',
    accessToken,
    body: JSON.stringify({ requests }),
  });
};

/**
 * Creates a new application worksheet via addSheet, writes all 22 ticket headers,
 * and applies frozen header row, filters, dropdown validations, and conditional formatting.
 */
export const createApplicationSheet = async (spreadsheetId, accessToken, worksheetName) => {
  const createResult = await request(`${spreadsheetId}:batchUpdate`, {
    method: 'POST',
    accessToken,
    body: JSON.stringify({
      requests: [
        {
          addSheet: {
            properties: {
              title: worksheetName,
              gridProperties: {
                rowCount: 1000,
                columnCount: TICKET_HEADERS.length,
                frozenRowCount: 1,
              },
            },
          },
        },
      ],
    }),
  });

  const newSheetProps = createResult.replies[0].addSheet.properties;

  // Write headers to Row 1 (A1:V1)
  await request(
    `${spreadsheetId}/values/${formatA1Range(worksheetName, 'A1:V1')}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      accessToken,
      body: JSON.stringify({ values: [TICKET_HEADERS] }),
    }
  );

  // Apply formatting, filters, dropdowns, and conditional formatting
  await applyTicketSheetFormatting(spreadsheetId, newSheetProps.sheetId, accessToken);

  return newSheetProps;
};

/**
 * Renames an existing worksheet by sheetId.
 */
export const renameWorksheet = async (spreadsheetId, sheetId, accessToken, newTitle) => {
  return request(`${spreadsheetId}:batchUpdate`, {
    method: 'POST',
    accessToken,
    body: JSON.stringify({
      requests: [
        {
          updateSheetProperties: {
            properties: {
              sheetId: parseInt(sheetId, 10),
              title: newTitle,
            },
            fields: 'title',
          },
        },
      ],
    }),
  });
};

/**
 * Fetches all rows (A:V) from a single worksheet.
 */
export const fetchRows = async (spreadsheetId, sheetName, accessToken, range = 'A:V') => {
  const data = await request(
    `${spreadsheetId}/values/${formatA1Range(sheetName, range)}`,
    { accessToken }
  );
  return data.values || [];
};

/**
 * Batch-fetches value ranges across multiple worksheets in a single API call.
 */
export const batchFetchValues = async (spreadsheetId, sheetNames, accessToken, colRange = 'A:V') => {
  if (!sheetNames || sheetNames.length === 0) return [];
  const params = sheetNames
    .map((name) => `ranges=${formatA1Range(name, colRange)}`)
    .join('&');
  const data = await request(`${spreadsheetId}/values:batchGet?${params}`, {
    accessToken,
  });
  return data.valueRanges || [];
};

/**
 * Fetches all rows from the Application Registry worksheet.
 */
export const fetchApplicationRegistryRows = async (spreadsheetId, accessToken) => {
  return fetchRows(spreadsheetId, SYSTEM_SHEETS.REGISTRY, accessToken, 'A:I');
};

/**
 * Appends a new application row to the Application Registry.
 */
export const appendApplicationRecord = async (spreadsheetId, accessToken, rowArray) => {
  const response = await request(
    `${spreadsheetId}/values/${formatA1Range(SYSTEM_SHEETS.REGISTRY, 'A1:I1')}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      accessToken,
      body: JSON.stringify({ values: [rowArray] }),
    }
  );
  return response.updates;
};

/**
 * Locates an application row in the Application Registry by App ID (Column A)
 * and updates it in place.
 */
export const updateApplicationRecordById = async (spreadsheetId, accessToken, appId, rowArray) => {
  const rows = await fetchApplicationRegistryRows(spreadsheetId, accessToken);
  const matchIdx = rows.findIndex((r, idx) => idx > 0 && String(r[0] || '').trim() === String(appId).trim());

  if (matchIdx === -1) {
    throw new Error(`Application "${appId}" not found in Application Registry.`);
  }

  const sheetRowNumber = matchIdx + 1;
  return request(
    `${spreadsheetId}/values/${formatA1Range(SYSTEM_SHEETS.REGISTRY, `A${sheetRowNumber}:I${sheetRowNumber}`)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      accessToken,
      body: JSON.stringify({ values: [rowArray] }),
    }
  );
};

/**
 * Updates only the Next Sequence column (G) for an application in the Application Registry.
 */
export const updateApplicationSequence = async (spreadsheetId, accessToken, appId, nextSequence) => {
  const rows = await fetchApplicationRegistryRows(spreadsheetId, accessToken);
  const matchIdx = rows.findIndex((r, idx) => idx > 0 && String(r[0] || '').trim() === String(appId).trim());

  if (matchIdx === -1) {
    throw new Error(`Application "${appId}" not found in Application Registry.`);
  }

  const sheetRowNumber = matchIdx + 1;
  return request(
    `${spreadsheetId}/values/${formatA1Range(SYSTEM_SHEETS.REGISTRY, `G${sheetRowNumber}`)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      accessToken,
      body: JSON.stringify({ values: [[String(nextSequence)]] }),
    }
  );
};

/**
 * Locates a ticket's 1-based sheet row number by immutable Ticket ID (Column A).
 * Returns null if not found.
 */
export const findTicketRowNumberById = async (spreadsheetId, sheetName, accessToken, ticketId) => {
  const rows = await fetchRows(spreadsheetId, sheetName, accessToken, 'A:A');
  const target = String(ticketId || '').trim().toUpperCase();
  for (let i = 1; i < rows.length; i++) {
    const cellVal = String(rows[i]?.[0] || '').trim().toUpperCase();
    if (cellVal === target) {
      return i + 1; // 1-based sheet row number
    }
  }
  return null;
};

/**
 * Fetches all existing Ticket IDs in Column A of a worksheet (used for collision detection).
 */
export const fetchExistingTicketIds = async (spreadsheetId, sheetName, accessToken) => {
  const rows = await fetchRows(spreadsheetId, sheetName, accessToken, 'A:A');
  const idSet = new Set();
  for (let i = 1; i < rows.length; i++) {
    const val = String(rows[i]?.[0] || '').trim().toUpperCase();
    if (val) idSet.add(val);
  }
  return idSet;
};

/**
 * Appends a single ticket row (columns A-V) to an application worksheet.
 */
export const appendTicketRow = async (spreadsheetId, sheetName, accessToken, rowArray) => {
  const response = await request(
    `${spreadsheetId}/values/${formatA1Range(sheetName, 'A1:V1')}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      accessToken,
      body: JSON.stringify({ values: [rowArray] }),
    }
  );
  return response.updates;
};

/**
 * Batch-appends multiple ticket rows (columns A-V) in one API request (used for CSV import).
 */
export const batchAppendTicketRows = async (spreadsheetId, sheetName, accessToken, rowsArray) => {
  if (!rowsArray || rowsArray.length === 0) return null;
  const response = await request(
    `${spreadsheetId}/values/${formatA1Range(sheetName, 'A1:V1')}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      accessToken,
      body: JSON.stringify({ values: rowsArray }),
    }
  );
  return response.updates;
};

/**
 * Locates a ticket row by immutable Ticket ID before updating columns A-V.
 */
export const updateTicketRowById = async (spreadsheetId, sheetName, accessToken, ticketId, rowArray) => {
  const rowNumber = await findTicketRowNumberById(spreadsheetId, sheetName, accessToken, ticketId);
  if (!rowNumber) {
    throw new Error(`Ticket "${ticketId}" was not found in worksheet "${sheetName}". It may have been deleted.`);
  }

  return request(
    `${spreadsheetId}/values/${formatA1Range(sheetName, `A${rowNumber}:V${rowNumber}`)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      accessToken,
      body: JSON.stringify({ values: [rowArray] }),
    }
  );
};

/**
 * Locates a ticket row by immutable Ticket ID before deleting that row via deleteDimension.
 */
export const deleteTicketRowById = async (
  spreadsheetId,
  sheetName,
  sheetId,
  accessToken,
  ticketId
) => {
  const rowNumber = await findTicketRowNumberById(spreadsheetId, sheetName, accessToken, ticketId);
  if (!rowNumber) {
    throw new Error(`Ticket "${ticketId}" was not found in worksheet "${sheetName}".`);
  }

  const startIndex = rowNumber - 1; // 0-based API index
  const endIndex = startIndex + 1;

  return request(`${spreadsheetId}:batchUpdate`, {
    method: 'POST',
    accessToken,
    body: JSON.stringify({
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: parseInt(sheetId, 10),
              dimension: 'ROWS',
              startIndex,
              endIndex,
            },
          },
        },
      ],
    }),
  });
};
