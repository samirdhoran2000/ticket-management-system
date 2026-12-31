import React from 'react';
import { AlertTriangle, RefreshCw, Link2, LogOut, Loader2 } from 'lucide-react';

const ConnectionError = ({
  error,
  spreadsheetId,
  clientEmail,
  loading,
  onRetry,
  onSwitchSheet,
  onLogout,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex items-center justify-center p-6 text-slate-900 dark:text-zinc-100">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-red-100 dark:bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Connection Failed</h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Unable to authenticate or validate the connected Google Spreadsheet.
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-xs text-red-700 dark:text-red-300 leading-relaxed">
          {error || 'An unknown error occurred while connecting to Google Sheets.'}
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 space-y-1.5 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-zinc-500">Service Account:</span>
            <span className="font-mono text-slate-700 dark:text-zinc-300 truncate">{clientEmail}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-zinc-500">Spreadsheet ID:</span>
            <span className="font-mono text-slate-700 dark:text-zinc-300 truncate">{spreadsheetId}</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onRetry}
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            Retry Connection
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onSwitchSheet}
              className="py-2 px-3 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
              Switch Sheet
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="py-2 px-3 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Change Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConnectionError;
