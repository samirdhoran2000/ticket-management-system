import React, { useState } from 'react';
import { Upload, ShieldCheck, AlertCircle, Ticket, FileJson } from 'lucide-react';
import { validateServiceAccountCredentials } from '../../utils/googleAuth';

const CredentialsUpload = ({ onUpload }) => {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');

  const processFile = (file) => {
    if (!file) return;
    setError('');
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result);
        const validation = validateServiceAccountCredentials(json);
        if (!validation.valid) {
          setError(validation.error);
          return;
        }
        onUpload(json);
      } catch {
        setError('Invalid JSON file. Please upload a valid Google Service Account key file.');
      }
    };
    reader.onerror = () => {
      setError('Failed to read the selected file.');
    };
    reader.readAsText(file);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    processFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    processFile(file);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex flex-col items-center justify-center p-6 text-slate-900 dark:text-zinc-100">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 shadow-lg shadow-indigo-500/25">
            <Ticket className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">TicketFlow</h1>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
              Multi-Application Ticket Management backed by Google Sheets
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold">Step 1: Upload Service Account Key</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Upload your Google Cloud Service Account JSON credentials to authenticate directly with the Google Sheets API.
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className="relative group"
          >
            <input
              type="file"
              onChange={handleFileUpload}
              accept=".json,application/json"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${
                dragActive
                  ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-500/10'
                  : 'border-slate-300 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-950/60 group-hover:border-indigo-400 dark:group-hover:border-indigo-500/70'
              }`}
            >
              <div className="mx-auto w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-500/15 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Upload className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-zinc-200">
                Click to browse or drop <span className="font-mono text-indigo-600 dark:text-indigo-400">credentials.json</span>
              </p>
              <p className="text-xs text-slate-500 dark:text-zinc-500 mt-1 flex items-center justify-center gap-1">
                <FileJson className="w-3.5 h-3.5" />
                Requires <code className="font-mono">client_email</code> and <code className="font-mono">private_key</code>
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-400 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800/80 text-xs text-slate-600 dark:text-zinc-400 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-slate-700 dark:text-zinc-300">Frontend-only architecture</p>
              <p className="mt-0.5 leading-relaxed">
                Your key is stored locally in your browser&apos;s <code className="font-mono">localStorage</code> and used solely to sign RS256 JWTs for Google OAuth2 token exchange.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CredentialsUpload;
