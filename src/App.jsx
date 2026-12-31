import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Loader2, Ticket } from 'lucide-react';
import { LOCAL_STORAGE_KEYS, OPEN_STATUSES } from './constants';
import { useGoogleSheets } from './hooks/useGoogleSheets';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';

// Auth / Initialization Screens
import CredentialsUpload from './components/auth/CredentialsUpload';
import SheetConnect from './components/auth/SheetConnect';
import ConnectionError from './components/auth/ConnectionError';

// Layout & Common
import Sidebar from './components/layout/Sidebar';
import TopBar from './components/layout/TopBar';
import ConfirmDialog from './components/common/ConfirmDialog';
import ToastContainer from './components/common/ToastContainer';

// Views & Modals
import DashboardView from './components/dashboard/DashboardView';
import ApplicationsView from './components/applications/ApplicationsView';
import ApplicationFormModal from './components/applications/ApplicationFormModal';
import TicketsView from './components/tickets/TicketsView';
import TicketForm from './components/tickets/TicketForm';
import TicketDetailModal from './components/tickets/TicketDetailModal';
import CsvImportModal from './components/tickets/CsvImportModal';
import ReportsView from './components/reports/ReportsView';
import SettingsView from './components/settings/SettingsView';

function App() {
  const {
    storageLoaded,
    credentials,
    spreadsheetId,
    spreadsheetTitle,
    allSheets,
    accessToken,
    applications,
    tickets,
    loading,
    syncing,
    error,
    authFailed,
    saveCredentials,
    updateSpreadsheetId,
    authenticate,
    createNewMasterSpreadsheet,
    disconnectSpreadsheet,
    logout,
    refreshAllData,
    reapplyAllFormatting,
    createApplication,
    updateApplication,
    createTicket,
    updateTicket,
    deleteTicket,
    importTicketsBatch,
  } = useGoogleSheets();

  const { theme, toggleTheme, accent, setAccent } = useTheme();
  const toast = useToast();

  // Navigation & UI state
  const [activeView, setActiveView] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem(LOCAL_STORAGE_KEYS.SIDEBAR_COLLAPSED) === 'true'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [pendingTicketFilters, setPendingTicketFilters] = useState(null);

  // Modals state
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);

  const [ticketFormOpen, setTicketFormOpen] = useState(false);
  const [ticketFormMode, setTicketFormMode] = useState('create');
  const [editingTicket, setEditingTicket] = useState(null);
  const [defaultTicketAppId, setDefaultTicketAppId] = useState('');

  const [viewingTicket, setViewingTicket] = useState(null);
  const [deletingTicket, setDeletingTicket] = useState(null);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [csvImportAppId, setCsvImportAppId] = useState('');

  // Auto-authenticate when both credentials and spreadsheetId are already persisted
  useEffect(() => {
    if (storageLoaded && credentials && spreadsheetId && !accessToken && !loading && !authFailed) {
      authenticate(spreadsheetId);
    }
  }, [storageLoaded, credentials, spreadsheetId, accessToken, loading, authFailed, authenticate]);

  // Persist sidebar collapsed state
  const handleToggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(LOCAL_STORAGE_KEYS.SIDEBAR_COLLAPSED, String(next));
      return next;
    });
  };

  // Global search automatically switches to All Tickets when typing from another tab
  const handleGlobalSearchChange = (val) => {
    setGlobalSearch(val);
    if (val.trim() && activeView !== 'tickets') {
      setActiveView('tickets');
    }
  };

  const openTicketsCount = useMemo(
    () => tickets.filter((t) => OPEN_STATUSES.includes(t.status)).length,
    [tickets]
  );

  // --- Handlers ---

  const handleOpenCreateApp = () => {
    setEditingApp(null);
    setAppModalOpen(true);
  };

  const handleOpenEditApp = (app) => {
    setEditingApp(app);
    setAppModalOpen(true);
  };

  const handleSaveApp = async (formData) => {
    if (editingApp) {
      const updated = await updateApplication(editingApp.appId, formData);
      toast.success(`Updated application "${updated.name}".`);
    } else {
      const created = await createApplication(formData);
      toast.success(`Created "${created.name}" and formatted worksheet "${created.worksheetName}".`);
    }
  };

  const handleOpenCreateTicket = (appId = '') => {
    setTicketFormMode('create');
    setEditingTicket(null);
    setDefaultTicketAppId(appId || applications[0]?.appId || '');
    setTicketFormOpen(true);
  };

  const handleOpenEditTicket = (ticket) => {
    setTicketFormMode('edit');
    setEditingTicket(ticket);
    setDefaultTicketAppId(ticket.appId);
    setTicketFormOpen(true);
  };

  const handleSaveTicket = async (formData) => {
    if (ticketFormMode === 'edit' && editingTicket) {
      const updated = await updateTicket(editingTicket, formData);
      toast.success(`Updated ticket ${updated.ticketId}.`);
    } else {
      const created = await createTicket(formData.appId, formData);
      toast.success(`Created ticket ${created.ticketId}.`);
    }
  };

  const handleConfirmDeleteTicket = async () => {
    if (!deletingTicket) return;
    try {
      await deleteTicket(deletingTicket);
      toast.success(`Deleted ticket ${deletingTicket.ticketId}.`);
      setDeletingTicket(null);
    } catch (err) {
      toast.error(err.message || 'Failed to delete ticket.');
    }
  };

  const handleCsvImport = async (appId, payloads) => {
    const imported = await importTicketsBatch(appId, payloads);
    toast.success(`Imported ${imported.length} ticket${imported.length === 1 ? '' : 's'} into Google Sheets.`);
  };

  const handleRefresh = async () => {
    try {
      await refreshAllData();
      toast.info('Synced latest data from Google Sheets.');
    } catch (err) {
      toast.error(err.message || 'Sync failed.');
    }
  };

  const handleReapplyFormatting = async () => {
    try {
      await reapplyAllFormatting();
      toast.success('Re-applied headers, filters, dropdowns, and conditional formatting.');
    } catch (err) {
      toast.error(err.message || 'Failed to re-apply formatting.');
    }
  };

  const handleFilterTickets = useCallback((filters) => {
    setPendingTicketFilters(filters);
    setActiveView('tickets');
  }, []);

  // --- Conditional Initialization Screens ---

  if (!storageLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
      </div>
    );
  }

  // 1. No credentials -> Service Account JSON upload screen
  if (!credentials) {
    return (
      <>
        <CredentialsUpload
          onUpload={(json) => {
            saveCredentials(json);
            toast.success('Service Account credentials saved locally.');
          }}
        />
        <ToastContainer toasts={toast.toasts} onRemove={toast.removeToast} />
      </>
    );
  }

  // 2. Credentials available, no spreadsheet connected -> Spreadsheet connection screen
  if (!spreadsheetId) {
    return (
      <>
        <SheetConnect
          credentials={credentials}
          spreadsheetId={spreadsheetId}
          onUpdateId={updateSpreadsheetId}
          onConnect={async (id) => {
            const ok = await authenticate(id);
            if (ok) toast.success('Connected to Google Spreadsheet.');
          }}
          onCreateMaster={async (title) => {
            const res = await createNewMasterSpreadsheet(title);
            toast.success(`Created master spreadsheet "${res.title}".`);
          }}
          loading={loading}
          error={error}
          onLogout={logout}
        />
        <ToastContainer toasts={toast.toasts} onRemove={toast.removeToast} />
      </>
    );
  }

  // 3. Authentication or connection failure -> Error & reconnect screen
  if (!accessToken && authFailed) {
    return (
      <>
        <ConnectionError
          error={error}
          spreadsheetId={spreadsheetId}
          clientEmail={credentials.client_email}
          loading={loading}
          onRetry={() => authenticate(spreadsheetId)}
          onSwitchSheet={disconnectSpreadsheet}
          onLogout={logout}
        />
        <ToastContainer toasts={toast.toasts} onRemove={toast.removeToast} />
      </>
    );
  }

  // 4. Validating stored credentials & spreadsheet on startup
  if (!accessToken) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex flex-col items-center justify-center p-6 text-slate-900 dark:text-zinc-100 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <Ticket className="w-6 h-6 text-white" />
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-zinc-300">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
          Authenticating &amp; syncing Google Sheets workspace...
        </div>
      </div>
    );
  }

  // 5. Authenticated SaaS Workspace
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 flex">
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        spreadsheetTitle={spreadsheetTitle}
        applicationsCount={applications.length}
        openTicketsCount={openTicketsCount}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          globalSearch={globalSearch}
          onGlobalSearchChange={handleGlobalSearchChange}
          onNewTicket={() => handleOpenCreateTicket()}
          canCreateTicket={applications.length > 0}
          onRefresh={handleRefresh}
          syncing={syncing}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {activeView === 'dashboard' && (
            <DashboardView
              applications={applications}
              tickets={tickets}
              onNavigate={setActiveView}
              onOpenCreateApp={handleOpenCreateApp}
              onOpenCreateTicket={handleOpenCreateTicket}
              onViewTicket={setViewingTicket}
              onFilterTickets={handleFilterTickets}
            />
          )}

          {activeView === 'applications' && (
            <ApplicationsView
              applications={applications}
              tickets={tickets}
              onOpenCreateApp={handleOpenCreateApp}
              onEditApp={handleOpenEditApp}
              onViewAppTickets={(appId) => handleFilterTickets({ appId })}
              onCreateTicketForApp={(appId) => handleOpenCreateTicket(appId)}
            />
          )}

          {activeView === 'tickets' && (
            <TicketsView
              applications={applications}
              tickets={tickets}
              globalSearch={globalSearch}
              initialFilters={pendingTicketFilters}
              onClearInitialFilters={() => setPendingTicketFilters(null)}
              onOpenCreateTicket={handleOpenCreateTicket}
              onViewTicket={setViewingTicket}
              onEditTicket={handleOpenEditTicket}
              onDeleteTicket={setDeletingTicket}
              onOpenCsvImport={(appId) => {
                setCsvImportAppId(appId || applications[0]?.appId || '');
                setCsvImportOpen(true);
              }}
            />
          )}

          {activeView === 'reports' && (
            <ReportsView applications={applications} tickets={tickets} />
          )}

          {activeView === 'settings' && (
            <SettingsView
              credentials={credentials}
              spreadsheetId={spreadsheetId}
              spreadsheetTitle={spreadsheetTitle}
              allSheets={allSheets}
              applications={applications}
              syncing={syncing}
              theme={theme}
              onToggleTheme={toggleTheme}
              accent={accent}
              onChangeAccent={setAccent}
              onRefresh={handleRefresh}
              onReapplyFormatting={handleReapplyFormatting}
              onSwitchSpreadsheet={disconnectSpreadsheet}
              onLogout={logout}
            />
          )}
        </main>
      </div>

      {/* Application Create / Edit Modal */}
      <ApplicationFormModal
        isOpen={appModalOpen}
        onClose={() => setAppModalOpen(false)}
        initialApp={editingApp}
        onSubmit={handleSaveApp}
        loading={syncing}
      />

      {/* Reusable Ticket Create / Edit Form */}
      <TicketForm
        isOpen={ticketFormOpen}
        onClose={() => setTicketFormOpen(false)}
        mode={ticketFormMode}
        initialTicket={editingTicket}
        defaultAppId={defaultTicketAppId}
        applications={applications}
        onSubmit={handleSaveTicket}
        loading={syncing}
      />

      {/* Ticket Detail Modal */}
      <TicketDetailModal
        ticket={viewingTicket}
        isOpen={Boolean(viewingTicket)}
        onClose={() => setViewingTicket(null)}
        onEdit={handleOpenEditTicket}
        onDelete={setDeletingTicket}
      />

      {/* CSV Import Modal */}
      <CsvImportModal
        isOpen={csvImportOpen}
        onClose={() => setCsvImportOpen(false)}
        applications={applications}
        defaultAppId={csvImportAppId}
        onImport={handleCsvImport}
        loading={syncing}
      />

      {/* Confirmed Ticket Delete Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingTicket)}
        onClose={() => setDeletingTicket(null)}
        onConfirm={handleConfirmDeleteTicket}
        title={`Delete Ticket ${deletingTicket?.ticketId || ''}?`}
        message={`This will permanently remove "${deletingTicket?.title || ''}" from the "${deletingTicket?.worksheetName || ''}" worksheet in Google Sheets. This action cannot be undone.`}
        confirmLabel="Delete Ticket"
        loading={syncing}
        danger
      />

      <ToastContainer toasts={toast.toasts} onRemove={toast.removeToast} />
    </div>
  );
}

export default App;
