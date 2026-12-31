import React, { useState } from 'react';
import { Upload, FileSpreadsheet, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import Modal from '../common/Modal';
import { mapCsvToTicketPayloads } from '../../utils/csvUtils';

const CsvImportModal = ({ isOpen, onClose, applications, defaultAppId = '', onImport, loading }) => {
  const [targetAppId, setTargetAppId] = useState(defaultAppId || applications[0]?.appId || '');
  const [parsedRows, setParsedRows] = useState([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const payloads = mapCsvToTicketPayloads(String(ev.target.result || ''));
        setParsedRows(payloads);
      } catch (err) {
        setParsedRows([]);
        setError(err.message || 'Could not parse CSV file.');
      }
    };
    reader.onerror = () => setError('Failed to read CSV file.');
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImport = async () => {
    if (!targetAppId) {
      setError('Select a target application first.');
      return;
    }
    if (parsedRows.length === 0) {
      setError('Upload a valid CSV file with at least one ticket row.');
      return;
    }
    setError('');
    try {
      await onImport(targetAppId, parsedRows);
      setParsedRows([]);
      setFileName('');
      onClose();
    } catch (err) {
      setError(err.message || 'Import failed.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Import Tickets from CSV"
      subtitle="Unique sequential Ticket IDs are assigned automatically for the selected application."
      size="md"
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400 uppercase tracking-wider">
            Target Application
          </label>
          <select
            value={targetAppId || applications[0]?.appId || ''}
            onChange={(e) => setTargetAppId(e.target.value)}
            className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
          >
            {applications.map((app) => (
              <option key={app.appId} value={app.appId}>
                {app.name} ({app.prefix})
              </option>
            ))}
          </select>
        </div>

        <div className="relative">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          />
          <div className="border-2 border-dashed border-slate-300 dark:border-zinc-700 rounded-xl p-6 text-center bg-slate-50/70 dark:bg-zinc-950/60 hover:border-indigo-400 transition-colors">
            <Upload className="w-6 h-6 text-indigo-500 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-zinc-200">
              {fileName || 'Click to select a .csv file'}
            </p>
            <p className="text-xs text-slate-500 dark:text-zinc-500 mt-1">
              Required column: <strong>Title</strong>. Supports all 22 standard ticket columns.
            </p>
          </div>
        </div>

        {parsedRows.length > 0 && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Ready to import <strong>{parsedRows.length}</strong> ticket{parsedRows.length === 1 ? '' : 's'} into Google Sheets.
            </span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-400 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={loading || parsedRows.length === 0}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
            Import {parsedRows.length > 0 ? `(${parsedRows.length})` : ''}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default CsvImportModal;
