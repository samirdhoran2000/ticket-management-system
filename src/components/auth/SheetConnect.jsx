import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Copy,
  Check,
  PlusCircle,
  ArrowRight,
  LogOut,
  AlertCircle,
  Loader2,
  Link2,
} from 'lucide-react';
import { DEFAULT_SPREADSHEET_TITLE } from '../../constants';
import { extractSpreadsheetId } from '../../utils/ticketUtils';

const SheetConnect = ({
  credentials,
  spreadsheetId,
  onUpdateId,
  onConnect,
  onCreateMaster,
  loading,
  error,
  onLogout,
}) => {
  const [inputVal, setInputVal] = useState(spreadsheetId || '');
  const [newSheetTitle, setNewSheetTitle] = useState(DEFAULT_SPREADSHEET_TITLE);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [copied, setCopied] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(credentials.client_email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleConnectSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    const parsedId = extractSpreadsheetId(inputVal);
    if (!parsedId) {
      setLocalError('Please paste a valid Google Spreadsheet URL or ID.');
      return;
    }
    onUpdateId(parsedId);
    await onConnect(parsedId);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    try {
      await onCreateMaster(newSheetTitle.trim() || DEFAULT_SPREADSHEET_TITLE);
    } catch (err) {
      setLocalError(err.message || 'Could not create spreadsheet.');
    }
  };

  const displayError = localError || error;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex flex-col items-center justify-center p-6 text-slate-900 dark:text-zinc-100">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/25">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Connect Master Spreadsheet</h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Connect an existing Google Sheet or create a new master workbook for all your applications.
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-5">
          {/* Service Account Email Banner */}
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                Service Account (Requires Editor Access)
              </span>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Email'}
              </button>
            </div>
            <p className="text-xs font-mono text-slate-800 dark:text-zinc-200 break-all bg-white/80 dark:bg-zinc-950/70 px-2.5 py-1.5 rounded-lg border border-amber-200/70 dark:border-zinc-800">
              {credentials.client_email}
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-400/90">
              Share your Google Spreadsheet with this email as an <strong>Editor</strong> before connecting.
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(false);
                setLocalError('');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                !showCreateForm
                  ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              Connect Existing
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(true);
                setLocalError('');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                showCreateForm
                  ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Create New Master
            </button>
          </div>

          {!showCreateForm ? (
            <form onSubmit={handleConnectSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400 uppercase tracking-wider">
                  Spreadsheet ID or Full URL
                </label>
                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/1BxiMVs0... or ID"
                  className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                />
                {inputVal && extractSpreadsheetId(inputVal) !== inputVal.trim() && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-mono">
                    Detected ID: {extractSpreadsheetId(inputVal)}
                  </p>
                )}
              </div>

              {displayError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-400 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{displayError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !inputVal.trim()}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Validating & Connecting...
                  </>
                ) : (
                  <>
                    Connect Spreadsheet
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400 uppercase tracking-wider">
                  Master Spreadsheet Title
                </label>
                <input
                  type="text"
                  value={newSheetTitle}
                  onChange={(e) => setNewSheetTitle(e.target.value)}
                  placeholder={DEFAULT_SPREADSHEET_TITLE}
                  className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                />
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Automatically initializes <strong>Dashboard</strong> and <strong>Application Registry</strong> tabs with formatting and filters.
                </p>
              </div>

              {displayError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-400 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{displayError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !newSheetTitle.trim()}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating Master Spreadsheet...
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-4 h-4" />
                    Create & Connect Spreadsheet
                  </>
                )}
              </button>
            </form>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 flex justify-center">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Use a different Service Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SheetConnect;
