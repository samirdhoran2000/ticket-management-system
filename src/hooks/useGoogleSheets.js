import { useState, useEffect, useCallback, useRef } from 'react';
import {
  DEFAULT_SPREADSHEET_TITLE,
  LOCAL_STORAGE_KEYS,
  SYSTEM_SHEETS,
} from '../constants';
import { getAccessTokenWithExpiry } from '../utils/googleAuth';
import * as sheetsService from '../services/googleSheetsService';
import {
  applicationToRow,
  computeDashboardStats,
  extractSpreadsheetId,
  formatTicketId,
  getNowDateTimeISO,
  getTodayISO,
  rowToApplication,
  rowToTicket,
  sanitizeWorksheetName,
  ticketToRow,
} from '../utils/ticketUtils';

/**
 * Extended multi-application Google Sheets hook adapted from the reference useGoogleSheets.js.
 * Keeps frontend-only Service Account JWT authentication, React-state access token with
 * automatic expiry refresh, and application-specific localStorage persistence.
 */
export const useGoogleSheets = () => {
  // Credentials & spreadsheet configuration
  const [credentials, setCredentials] = useState(null);
  const [spreadsheetId, setSpreadsheetId] = useState('');
  const [spreadsheetTitle, setSpreadsheetTitle] = useState('');
  const [selectedWorksheet, setSelectedWorksheet] = useState('');
  const [allSheets, setAllSheets] = useState([]); // [{ title, sheetId }]
  const [storageLoaded, setStorageLoaded] = useState(false);

  // Session & token state (kept in React state, never persisted in localStorage)
  const [accessToken, setAccessToken] = useState(null);
  const tokenRef = useRef({ token: null, expiresAt: 0 });

  // Multi-application domain state
  const [applications, setApplications] = useState([]);
  const [tickets, setTickets] = useState([]);

  // UI operational state
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [authFailed, setAuthFailed] = useState(false);

  // Per-application promise queue to serialize ticket creation & prevent ID collisions
  const creationQueuesRef = useRef(new Map());

  // Hydrate persisted config from application-specific localStorage keys on mount
  useEffect(() => {
    try {
      const storedCreds = localStorage.getItem(LOCAL_STORAGE_KEYS.CREDENTIALS);
      if (storedCreds) {
        setCredentials(JSON.parse(storedCreds));
      }
    } catch (err) {
      console.error('Failed to parse stored credentials:', err);
    }

    const storedSheetId = localStorage.getItem(LOCAL_STORAGE_KEYS.SPREADSHEET_ID);
    if (storedSheetId) setSpreadsheetId(storedSheetId);

    const storedTitle = localStorage.getItem(LOCAL_STORAGE_KEYS.SPREADSHEET_TITLE);
    if (storedTitle) setSpreadsheetTitle(storedTitle);

    const storedWorksheet = localStorage.getItem(LOCAL_STORAGE_KEYS.SELECTED_WORKSHEET);
    if (storedWorksheet) setSelectedWorksheet(storedWorksheet);

    try {
      const storedAllSheets = localStorage.getItem(LOCAL_STORAGE_KEYS.ALL_SHEETS);
      if (storedAllSheets) {
        setAllSheets(JSON.parse(storedAllSheets));
      }
    } catch {
      // ignore malformed cached sheet metadata
    }

    setStorageLoaded(true);
  }, []);

  // Ensure we always have a fresh, valid access token (refreshes 2 minutes before expiry)
  const ensureValidToken = useCallback(
    async (forceRefresh = false, credsOverride = null) => {
      const activeCreds = credsOverride || credentials;
      if (!activeCreds) {
        throw new Error('No Service Account credentials found.');
      }

      const now = Date.now();
      const bufferMs = 120 * 1000;
      if (
        !forceRefresh &&
        tokenRef.current.token &&
        tokenRef.current.expiresAt - bufferMs > now
      ) {
        return tokenRef.current.token;
      }

      const { accessToken: freshToken, expiresAt } = await getAccessTokenWithExpiry(activeCreds);
      tokenRef.current = { token: freshToken, expiresAt };
      setAccessToken(freshToken);
      return freshToken;
    },
    [credentials]
  );

  // Wrapper that runs any Google Sheets API callback with automatic 401 token refresh & retry
  const withValidToken = useCallback(
    async (operation) => {
      const token = await ensureValidToken(false);
      try {
        return await operation(token);
      } catch (err) {
        if (err?.isAuthError) {
          const refreshedToken = await ensureValidToken(true);
          return await operation(refreshedToken);
        }
        throw err;
      }
    },
    [ensureValidToken]
  );

  // Persist Service Account credentials
  const saveCredentials = useCallback((json) => {
    setCredentials(json);
    setError(null);
    setAuthFailed(false);
    localStorage.setItem(LOCAL_STORAGE_KEYS.CREDENTIALS, JSON.stringify(json));
  }, []);

  // Persist Spreadsheet ID (accepts raw ID or full Google Sheets URL)
  const updateSpreadsheetId = useCallback((rawInput) => {
    const cleanId = extractSpreadsheetId(rawInput);
    setSpreadsheetId(cleanId);
    setError(null);
    setAuthFailed(false);
    if (cleanId) {
      localStorage.setItem(LOCAL_STORAGE_KEYS.SPREADSHEET_ID, cleanId);
    } else {
      localStorage.removeItem(LOCAL_STORAGE_KEYS.SPREADSHEET_ID);
    }
    return cleanId;
  }, []);

  // Persist selected worksheet
  const updateSelectedWorksheet = useCallback(
    (name) => {
      setSelectedWorksheet(name);
      if (name) {
        localStorage.setItem(LOCAL_STORAGE_KEYS.SELECTED_WORKSHEET, name);
      } else {
        localStorage.removeItem(LOCAL_STORAGE_KEYS.SELECTED_WORKSHEET);
      }
      const found = allSheets.find((s) => s.title === name);
      if (found) {
        localStorage.setItem(LOCAL_STORAGE_KEYS.SELECTED_SHEET_GID, String(found.sheetId));
      }
    },
    [allSheets]
  );

  // Disconnect spreadsheet only (keep credentials so user can connect/create another sheet)
  const disconnectSpreadsheet = useCallback(() => {
    setSpreadsheetId('');
    setSpreadsheetTitle('');
    setSelectedWorksheet('');
    setAllSheets([]);
    setApplications([]);
    setTickets([]);
    setAccessToken(null);
    tokenRef.current = { token: null, expiresAt: 0 };
    setError(null);
    setAuthFailed(false);

    localStorage.removeItem(LOCAL_STORAGE_KEYS.SPREADSHEET_ID);
    localStorage.removeItem(LOCAL_STORAGE_KEYS.SPREADSHEET_TITLE);
    localStorage.removeItem(LOCAL_STORAGE_KEYS.SELECTED_WORKSHEET);
    localStorage.removeItem(LOCAL_STORAGE_KEYS.SELECTED_SHEET_GID);
    localStorage.removeItem(LOCAL_STORAGE_KEYS.ALL_SHEETS);
  }, []);

  // Logout: clear ONLY application-specific localStorage keys (never localStorage.clear())
  const logout = useCallback(() => {
    setCredentials(null);
    setSpreadsheetId('');
    setSpreadsheetTitle('');
    setSelectedWorksheet('');
    setAllSheets([]);
    setApplications([]);
    setTickets([]);
    setAccessToken(null);
    tokenRef.current = { token: null, expiresAt: 0 };
    setError(null);
    setAuthFailed(false);
    setLoading(false);

    const keysToRemove = [
      LOCAL_STORAGE_KEYS.CREDENTIALS,
      LOCAL_STORAGE_KEYS.SPREADSHEET_ID,
      LOCAL_STORAGE_KEYS.SPREADSHEET_TITLE,
      LOCAL_STORAGE_KEYS.SELECTED_WORKSHEET,
      LOCAL_STORAGE_KEYS.SELECTED_SHEET_GID,
      LOCAL_STORAGE_KEYS.ALL_SHEETS,
    ];
    keysToRemove.forEach((key) => localStorage.removeItem(key));
  }, []);

  // Load all registered applications and all their tickets via batchGet
  const loadWorkspaceData = useCallback(
    async (targetSpreadsheetId, currentSheets, token) => {
      const regRows = await sheetsService.fetchApplicationRegistryRows(targetSpreadsheetId, token);
      const parsedApps = regRows
        .slice(1)
        .filter((r) => r && String(r[0] || '').trim() !== '')
        .map((r) => {
          const app = rowToApplication(r);
          // Reconcile sheetId from live metadata if needed
          const liveSheet = currentSheets.find((s) => s.title === app.worksheetName);
          if (liveSheet && app.sheetId !== liveSheet.sheetId) {
            app.sheetId = liveSheet.sheetId;
          }
          return app;
        });

      setApplications(parsedApps);

      if (parsedApps.length === 0) {
        setTickets([]);
        return { apps: [], tickets: [] };
      }

      const validApps = parsedApps.filter((app) =>
        currentSheets.some((s) => s.title === app.worksheetName)
      );

      if (validApps.length === 0) {
        setTickets([]);
        return { apps: parsedApps, tickets: [] };
      }

      const valueRanges = await sheetsService.batchFetchValues(
        targetSpreadsheetId,
        validApps.map((a) => a.worksheetName),
        token,
        'A:V'
      );

      const loadedTickets = [];
      validApps.forEach((app, idx) => {
        const rows = valueRanges[idx]?.values || [];
        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          if (!row || !String(row[0] || '').trim()) continue;
          loadedTickets.push(rowToTicket(row, app));
        }
      });

      setTickets(loadedTickets);
      return { apps: parsedApps, tickets: loadedTickets };
    },
    []
  );

  // Authenticate, validate spreadsheet connection, initialize system sheets, and load all data
  const authenticate = useCallback(
    async (overrideSpreadsheetId = null) => {
      const targetId = extractSpreadsheetId(overrideSpreadsheetId || spreadsheetId);
      if (!credentials) {
        setError('No Service Account credentials found.');
        return false;
      }
      if (!targetId) {
        setError('Please enter a valid Spreadsheet ID or URL.');
        return false;
      }

      setLoading(true);
      setError(null);
      setAuthFailed(false);

      try {
        const token = await ensureValidToken(true);
        const metadata = await sheetsService.fetchSpreadsheetMetadata(targetId, token);

        const title = metadata.properties?.title || DEFAULT_SPREADSHEET_TITLE;
        const rawSheets = (metadata.sheets || []).map((s) => s.properties);

        // Ensure Dashboard & Application Registry sheets exist
        const ensuredSheets = await sheetsService.ensureSystemSheets(targetId, token, rawSheets);

        setSpreadsheetId(targetId);
        setSpreadsheetTitle(title);
        setAllSheets(ensuredSheets);

        localStorage.setItem(LOCAL_STORAGE_KEYS.SPREADSHEET_ID, targetId);
        localStorage.setItem(LOCAL_STORAGE_KEYS.SPREADSHEET_TITLE, title);
        localStorage.setItem(LOCAL_STORAGE_KEYS.ALL_SHEETS, JSON.stringify(ensuredSheets));

        const { apps } = await loadWorkspaceData(targetId, ensuredSheets, token);

        // Restore or default selected worksheet
        const storedWs = localStorage.getItem(LOCAL_STORAGE_KEYS.SELECTED_WORKSHEET);
        const matchingWs = ensuredSheets.find((s) => s.title === storedWs);
        if (matchingWs) {
          setSelectedWorksheet(matchingWs.title);
          localStorage.setItem(LOCAL_STORAGE_KEYS.SELECTED_SHEET_GID, String(matchingWs.sheetId));
        } else if (apps.length > 0) {
          setSelectedWorksheet(apps[0].worksheetName);
          localStorage.setItem(LOCAL_STORAGE_KEYS.SELECTED_WORKSHEET, apps[0].worksheetName);
          if (apps[0].sheetId !== null) {
            localStorage.setItem(LOCAL_STORAGE_KEYS.SELECTED_SHEET_GID, String(apps[0].sheetId));
          }
        }

        return true;
      } catch (err) {
        console.error('Authentication/connection failed:', err);
        setAccessToken(null);
        tokenRef.current = { token: null, expiresAt: 0 };
        setAuthFailed(true);
        setError(err.message || 'Failed to connect to Google Sheets.');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [credentials, spreadsheetId, ensureValidToken, loadWorkspaceData]
  );

  // Create a new master spreadsheet directly from the SheetConnect screen
  const createNewMasterSpreadsheet = useCallback(
    async (title = DEFAULT_SPREADSHEET_TITLE) => {
      if (!credentials) {
        throw new Error('No Service Account credentials found.');
      }

      setLoading(true);
      setError(null);
      setAuthFailed(false);

      try {
        const token = await ensureValidToken(true);
        const created = await sheetsService.createMasterSpreadsheet(token, title.trim() || DEFAULT_SPREADSHEET_TITLE);
        const newId = created.spreadsheetId;
        const sheets = (created.sheets || []).map((s) => s.properties);

        setSpreadsheetId(newId);
        setSpreadsheetTitle(created.properties?.title || title);
        setAllSheets(sheets);
        setApplications([]);
        setTickets([]);

        localStorage.setItem(LOCAL_STORAGE_KEYS.SPREADSHEET_ID, newId);
        localStorage.setItem(LOCAL_STORAGE_KEYS.SPREADSHEET_TITLE, created.properties?.title || title);
        localStorage.setItem(LOCAL_STORAGE_KEYS.ALL_SHEETS, JSON.stringify(sheets));

        return {
          spreadsheetId: newId,
          spreadsheetUrl: created.spreadsheetUrl,
          title: created.properties?.title || title,
        };
      } catch (err) {
        setError(err.message || 'Failed to create master spreadsheet.');
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [credentials, ensureValidToken]
  );

  // Refresh metadata, applications, and tickets from Google Sheets
  const refreshAllData = useCallback(async () => {
    if (!spreadsheetId || !credentials) return;
    setSyncing(true);
    setError(null);
    try {
      await withValidToken(async (token) => {
        const metadata = await sheetsService.fetchSpreadsheetMetadata(spreadsheetId, token);
        const liveSheets = (metadata.sheets || []).map((s) => s.properties);
        setSpreadsheetTitle(metadata.properties?.title || spreadsheetTitle);
        setAllSheets(liveSheets);
        localStorage.setItem(LOCAL_STORAGE_KEYS.ALL_SHEETS, JSON.stringify(liveSheets));
        await loadWorkspaceData(spreadsheetId, liveSheets, token);
      });
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setSyncing(false);
    }
  }, [spreadsheetId, credentials, spreadsheetTitle, withValidToken, loadWorkspaceData]);

  // Background-safe Dashboard worksheet sync helper
  const syncDashboardInBackground = useCallback(
    async (nextApps, nextTickets) => {
      if (!spreadsheetId) return;
      try {
        const stats = computeDashboardStats(nextApps, nextTickets);
        await withValidToken((token) =>
          sheetsService.syncDashboardSheet(spreadsheetId, token, stats, nextApps, nextTickets)
        );
      } catch (err) {
        console.warn('Dashboard worksheet sync skipped:', err.message);
      }
    },
    [spreadsheetId, withValidToken]
  );

  // Create a new application + its formatted Google Sheets worksheet
  const createApplication = useCallback(
    async ({ name, prefix, description = '', status = 'Active' }) => {
      const cleanName = sanitizeWorksheetName(name);
      const cleanPrefix = String(prefix || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 6);

      if (!cleanName) throw new Error('Application name is required.');
      if (!cleanPrefix || cleanPrefix.length < 2) {
        throw new Error('Ticket prefix must be 2–6 alphanumeric characters.');
      }
      if (
        cleanName.toLowerCase() === SYSTEM_SHEETS.DASHBOARD.toLowerCase() ||
        cleanName.toLowerCase() === SYSTEM_SHEETS.REGISTRY.toLowerCase()
      ) {
        throw new Error(`"${cleanName}" is reserved for system worksheets.`);
      }
      if (applications.some((a) => a.name.toLowerCase() === cleanName.toLowerCase())) {
        throw new Error(`An application named "${cleanName}" already exists.`);
      }
      if (applications.some((a) => a.prefix.toUpperCase() === cleanPrefix)) {
        throw new Error(`Prefix "${cleanPrefix}" is already used by another application.`);
      }

      setSyncing(true);
      try {
        const newApp = await withValidToken(async (token) => {
          // Check if a worksheet with this exact title already exists
          const existingSheet = allSheets.find(
            (s) => s.title.toLowerCase() === cleanName.toLowerCase()
          );

          let sheetProps;
          if (existingSheet) {
            sheetProps = existingSheet;
            await sheetsService.applyTicketSheetFormatting(
              spreadsheetId,
              sheetProps.sheetId,
              token
            );
          } else {
            sheetProps = await sheetsService.createApplicationSheet(
              spreadsheetId,
              token,
              cleanName
            );
          }

          const appRecord = {
            appId: `APP-${Date.now().toString(36).toUpperCase()}`,
            name: cleanName,
            prefix: cleanPrefix,
            worksheetName: sheetProps.title,
            sheetId: sheetProps.sheetId,
            status,
            nextSequence: 1,
            description: description.trim(),
            createdDate: getTodayISO(),
          };

          await sheetsService.appendApplicationRecord(
            spreadsheetId,
            token,
            applicationToRow(appRecord)
          );

          return { appRecord, sheetProps };
        });

        const updatedSheets = allSheets.some((s) => s.sheetId === newApp.sheetProps.sheetId)
          ? allSheets
          : [...allSheets, newApp.sheetProps];
        const nextApps = [...applications, newApp.appRecord];

        setAllSheets(updatedSheets);
        setApplications(nextApps);
        localStorage.setItem(LOCAL_STORAGE_KEYS.ALL_SHEETS, JSON.stringify(updatedSheets));
        updateSelectedWorksheet(newApp.appRecord.worksheetName);

        syncDashboardInBackground(nextApps, tickets);
        return newApp.appRecord;
      } finally {
        setSyncing(false);
      }
    },
    [
      applications,
      allSheets,
      spreadsheetId,
      tickets,
      withValidToken,
      updateSelectedWorksheet,
      syncDashboardInBackground,
    ]
  );

  // Update application metadata and optionally rename its worksheet in Google Sheets
  const updateApplication = useCallback(
    async (appId, updates) => {
      const existing = applications.find((a) => a.appId === appId);
      if (!existing) throw new Error('Application not found.');

      const nextName = sanitizeWorksheetName(updates.name ?? existing.name);
      if (!nextName) throw new Error('Application name cannot be empty.');
      if (
        nextName.toLowerCase() !== existing.name.toLowerCase() &&
        applications.some((a) => a.appId !== appId && a.name.toLowerCase() === nextName.toLowerCase())
      ) {
        throw new Error(`Another application already uses the name "${nextName}".`);
      }

      setSyncing(true);
      try {
        const renamed = nextName !== existing.worksheetName;
        const updatedApp = {
          ...existing,
          name: nextName,
          worksheetName: nextName,
          status: updates.status ?? existing.status,
          description: updates.description !== undefined ? updates.description.trim() : existing.description,
        };

        await withValidToken(async (token) => {
          if (renamed && existing.sheetId !== null) {
            await sheetsService.renameWorksheet(spreadsheetId, existing.sheetId, token, nextName);
          }
          await sheetsService.updateApplicationRecordById(
            spreadsheetId,
            token,
            appId,
            applicationToRow(updatedApp)
          );
        });

        const nextApps = applications.map((a) => (a.appId === appId ? updatedApp : a));
        const nextTickets = tickets.map((t) =>
          t.appId === appId
            ? { ...t, appName: updatedApp.name, worksheetName: updatedApp.worksheetName }
            : t
        );
        const nextSheets = allSheets.map((s) =>
          s.sheetId === existing.sheetId ? { ...s, title: nextName } : s
        );

        setApplications(nextApps);
        setTickets(nextTickets);
        setAllSheets(nextSheets);
        localStorage.setItem(LOCAL_STORAGE_KEYS.ALL_SHEETS, JSON.stringify(nextSheets));

        if (selectedWorksheet === existing.worksheetName) {
          updateSelectedWorksheet(nextName);
        }

        syncDashboardInBackground(nextApps, nextTickets);
        return updatedApp;
      } finally {
        setSyncing(false);
      }
    },
    [
      applications,
      tickets,
      allSheets,
      spreadsheetId,
      selectedWorksheet,
      withValidToken,
      updateSelectedWorksheet,
      syncDashboardInBackground,
    ]
  );

  // Re-apply header formatting, frozen rows, filters, dropdowns, and conditional formatting to all app sheets
  const reapplyAllFormatting = useCallback(async () => {
    if (!spreadsheetId || applications.length === 0) return;
    setSyncing(true);
    try {
      await withValidToken(async (token) => {
        for (const app of applications) {
          if (app.sheetId !== null && app.sheetId !== undefined) {
            await sheetsService.applyTicketSheetFormatting(spreadsheetId, app.sheetId, token);
          }
        }
      });
    } finally {
      setSyncing(false);
    }
  }, [spreadsheetId, applications, withValidToken]);

  // Serialized ticket creation with registry sequence + live collision checking
  const createTicket = useCallback(
    async (appId, payload) => {
      const app = applications.find((a) => a.appId === appId);
      if (!app) throw new Error('Selected application not found.');

      const prevQueue = creationQueuesRef.current.get(appId) || Promise.resolve();
      const task = prevQueue
        .catch(() => {})
        .then(async () => {
          setSyncing(true);
          try {
            const result = await withValidToken(async (token) => {
              // 1. Read live registry sequence and existing Ticket IDs to guarantee zero collisions
              const [regRows, existingIds] = await Promise.all([
                sheetsService.fetchApplicationRegistryRows(spreadsheetId, token),
                sheetsService.fetchExistingTicketIds(spreadsheetId, app.worksheetName, token),
              ]);

              const liveAppRow = regRows
                .slice(1)
                .find((r) => String(r[0] || '').trim() === appId);
              let seq = liveAppRow ? Math.max(1, parseInt(liveAppRow[6], 10) || 1) : app.nextSequence;

              let candidateId = formatTicketId(app.prefix, seq);
              while (existingIds.has(candidateId.toUpperCase())) {
                seq += 1;
                candidateId = formatTicketId(app.prefix, seq);
              }

              const createdDate = getNowDateTimeISO();
              const completedDate =
                payload.status === 'Done' ? payload.completedDate || getTodayISO() : '';
              const startedDate =
                payload.status === 'In Progress'
                  ? payload.startedDate || getTodayISO()
                  : payload.startedDate || '';

              const newTicket = {
                ...payload,
                ticketId: candidateId,
                createdDate,
                completedDate,
                startedDate,
                appId: app.appId,
                appName: app.name,
                appPrefix: app.prefix,
                worksheetName: app.worksheetName,
                sheetId: app.sheetId,
              };

              // 2. Append ticket row to the application's worksheet
              await sheetsService.appendTicketRow(
                spreadsheetId,
                app.worksheetName,
                token,
                ticketToRow(newTicket)
              );

              // 3. Increment nextSequence in Application Registry
              const nextSeq = seq + 1;
              await sheetsService.updateApplicationSequence(spreadsheetId, token, appId, nextSeq);

              return { newTicket, nextSeq };
            });

            const updatedApps = applications.map((a) =>
              a.appId === appId ? { ...a, nextSequence: result.nextSeq } : a
            );
            const nextTicketsForSync = [
              result.newTicket,
              ...tickets.filter(
                (t) => !(t.ticketId === result.newTicket.ticketId && t.appId === result.newTicket.appId)
              ),
            ];

            setApplications((prev) =>
              prev.map((a) => (a.appId === appId ? { ...a, nextSequence: result.nextSeq } : a))
            );
            setTickets((prevTickets) => {
              const exists = prevTickets.some(
                (t) => t.ticketId === result.newTicket.ticketId && t.appId === result.newTicket.appId
              );
              return exists ? prevTickets : [result.newTicket, ...prevTickets];
            });
            syncDashboardInBackground(updatedApps, nextTicketsForSync);

            return result.newTicket;
          } finally {
            setSyncing(false);
          }
        });

      creationQueuesRef.current.set(appId, task);
      return task;
    },
    [applications, spreadsheetId, withValidToken, syncDashboardInBackground]
  );

  // Batch import tickets from CSV into a target application with unique sequential IDs
  const importTicketsBatch = useCallback(
    async (appId, ticketPayloads) => {
      const app = applications.find((a) => a.appId === appId);
      if (!app) throw new Error('Target application not found.');
      if (!ticketPayloads || ticketPayloads.length === 0) return [];

      const prevQueue = creationQueuesRef.current.get(appId) || Promise.resolve();
      const task = prevQueue
        .catch(() => {})
        .then(async () => {
          setSyncing(true);
          try {
            const result = await withValidToken(async (token) => {
              const [regRows, existingIds] = await Promise.all([
                sheetsService.fetchApplicationRegistryRows(spreadsheetId, token),
                sheetsService.fetchExistingTicketIds(spreadsheetId, app.worksheetName, token),
              ]);

              const liveAppRow = regRows
                .slice(1)
                .find((r) => String(r[0] || '').trim() === appId);
              let seq = liveAppRow ? Math.max(1, parseInt(liveAppRow[6], 10) || 1) : app.nextSequence;

              const createdTickets = [];
              const rowsToAppend = [];

              for (const payload of ticketPayloads) {
                let candidateId = formatTicketId(app.prefix, seq);
                while (existingIds.has(candidateId.toUpperCase())) {
                  seq += 1;
                  candidateId = formatTicketId(app.prefix, seq);
                }
                existingIds.add(candidateId.toUpperCase());
                seq += 1;

                const t = {
                  ...payload,
                  ticketId: candidateId,
                  createdDate: payload.createdDate || getNowDateTimeISO(),
                  completedDate:
                    payload.status === 'Done' ? payload.completedDate || getTodayISO() : '',
                  appId: app.appId,
                  appName: app.name,
                  appPrefix: app.prefix,
                  worksheetName: app.worksheetName,
                  sheetId: app.sheetId,
                };
                createdTickets.push(t);
                rowsToAppend.push(ticketToRow(t));
              }

              await sheetsService.batchAppendTicketRows(
                spreadsheetId,
                app.worksheetName,
                token,
                rowsToAppend
              );

              await sheetsService.updateApplicationSequence(spreadsheetId, token, appId, seq);

              return { createdTickets, nextSeq: seq };
            });

            const createdDesc = [...result.createdTickets].reverse();
            const createdKeys = new Set(createdDesc.map((t) => `${t.appId}:${t.ticketId}`));
            const updatedApps = applications.map((a) =>
              a.appId === appId ? { ...a, nextSequence: result.nextSeq } : a
            );
            const nextTicketsForSync = [
              ...createdDesc,
              ...tickets.filter((t) => !createdKeys.has(`${t.appId}:${t.ticketId}`)),
            ];

            setApplications((prev) =>
              prev.map((a) => (a.appId === appId ? { ...a, nextSequence: result.nextSeq } : a))
            );
            setTickets((prevTickets) => [
              ...createdDesc,
              ...prevTickets.filter((t) => !createdKeys.has(`${t.appId}:${t.ticketId}`)),
            ]);
            syncDashboardInBackground(updatedApps, nextTicketsForSync);

            return result.createdTickets;
          } finally {
            setSyncing(false);
          }
        });

      creationQueuesRef.current.set(appId, task);
      return task;
    },
    [applications, spreadsheetId, withValidToken, syncDashboardInBackground]
  );

  // Update an existing ticket by locating it dynamically via its immutable Ticket ID
  const updateTicket = useCallback(
    async (existingTicket, updates) => {
      const app = applications.find((a) => a.appId === existingTicket.appId);
      const worksheetName = app?.worksheetName || existingTicket.worksheetName;

      // Enforce immutable Ticket ID and Created Date
      const nextStatus = updates.status ?? existingTicket.status;
      let completedDate = updates.completedDate ?? existingTicket.completedDate ?? '';
      if (nextStatus === 'Done' && !completedDate) {
        completedDate = getTodayISO();
      } else if (nextStatus !== 'Done' && existingTicket.status === 'Done') {
        completedDate = '';
      }

      let startedDate = updates.startedDate ?? existingTicket.startedDate ?? '';
      if (nextStatus === 'In Progress' && !startedDate) {
        startedDate = getTodayISO();
      }

      const mergedTicket = {
        ...existingTicket,
        ...updates,
        ticketId: existingTicket.ticketId,
        createdDate: existingTicket.createdDate,
        completedDate,
        startedDate,
        worksheetName,
      };

      setSyncing(true);
      try {
        await withValidToken((token) =>
          sheetsService.updateTicketRowById(
            spreadsheetId,
            worksheetName,
            token,
            existingTicket.ticketId,
            ticketToRow(mergedTicket)
          )
        );

        const nextTickets = tickets.map((t) =>
          t.ticketId === existingTicket.ticketId && t.appId === existingTicket.appId
            ? mergedTicket
            : t
        );
        setTickets(nextTickets);
        syncDashboardInBackground(applications, nextTickets);
        return mergedTicket;
      } finally {
        setSyncing(false);
      }
    },
    [applications, tickets, spreadsheetId, withValidToken, syncDashboardInBackground]
  );

  // Delete a ticket by locating it dynamically via its immutable Ticket ID
  const deleteTicket = useCallback(
    async (ticket) => {
      const app = applications.find((a) => a.appId === ticket.appId);
      const worksheetName = app?.worksheetName || ticket.worksheetName;
      const sheetObj = allSheets.find((s) => s.title === worksheetName);
      const sheetId = app?.sheetId ?? sheetObj?.sheetId ?? ticket.sheetId;

      if (sheetId === null || sheetId === undefined) {
        throw new Error(`Could not resolve worksheet ID for "${worksheetName}". Please refresh.`);
      }

      setSyncing(true);
      try {
        await withValidToken((token) =>
          sheetsService.deleteTicketRowById(
            spreadsheetId,
            worksheetName,
            sheetId,
            token,
            ticket.ticketId
          )
        );

        const nextTickets = tickets.filter(
          (t) => !(t.ticketId === ticket.ticketId && t.appId === ticket.appId)
        );
        setTickets(nextTickets);
        syncDashboardInBackground(applications, nextTickets);
      } finally {
        setSyncing(false);
      }
    },
    [applications, allSheets, tickets, spreadsheetId, withValidToken, syncDashboardInBackground]
  );

  return {
    // State
    storageLoaded,
    credentials,
    spreadsheetId,
    spreadsheetTitle,
    selectedWorksheet,
    allSheets,
    accessToken,
    applications,
    tickets,
    loading,
    syncing,
    error,
    authFailed,

    // Setters
    saveCredentials,
    updateSpreadsheetId,
    setSelectedWorksheet: updateSelectedWorksheet,
    clearError: () => setError(null),

    // Connection & Session Actions
    authenticate,
    createNewMasterSpreadsheet,
    disconnectSpreadsheet,
    logout,
    refreshAllData,
    reapplyAllFormatting,

    // Application CRUD
    createApplication,
    updateApplication,

    // Ticket CRUD & Batch
    createTicket,
    updateTicket,
    deleteTicket,
    importTicketsBatch,
  };
};
