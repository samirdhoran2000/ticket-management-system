import React, { useState, useEffect } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import Modal from '../common/Modal';
import { APP_STATUSES } from '../../constants';
import { suggestAppPrefix } from '../../utils/ticketUtils';

const ApplicationFormModal = ({ isOpen, onClose, initialApp = null, onSubmit, loading }) => {
  const isEdit = Boolean(initialApp);
  const [name, setName] = useState('');
  const [prefix, setPrefix] = useState('');
  const [prefixTouched, setPrefixTouched] = useState(false);
  const [status, setStatus] = useState('Active');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialApp) {
      setName(initialApp.name || '');
      setPrefix(initialApp.prefix || '');
      setPrefixTouched(true);
      setStatus(initialApp.status || 'Active');
      setDescription(initialApp.description || '');
    } else {
      setName('');
      setPrefix('');
      setPrefixTouched(false);
      setStatus('Active');
      setDescription('');
    }
    setError('');
  }, [isOpen, initialApp]);

  const handleNameChange = (val) => {
    setName(val);
    if (!isEdit && !prefixTouched) {
      setPrefix(suggestAppPrefix(val));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Application name is required.');
      return;
    }
    if (!isEdit && (!prefix.trim() || prefix.trim().length < 2)) {
      setError('Ticket prefix must be 2–6 alphanumeric characters (e.g., WL, HM, TA).');
      return;
    }

    try {
      await onSubmit({
        name: name.trim(),
        prefix: prefix.trim().toUpperCase(),
        status,
        description: description.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save application.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Application — ${initialApp.name}` : 'Create New Application'}
      subtitle={
        isEdit
          ? 'Updating the application name will also rename its Google Sheets worksheet.'
          : 'Automatically creates a formatted worksheet and registers it in Application Registry.'
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400 uppercase tracking-wider">
            Application Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="e.g., WorkLoop, Hotel Menu, Tech Amica"
            className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400 uppercase tracking-wider">
              Ticket Prefix <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={prefix}
              disabled={isEdit}
              maxLength={6}
              onChange={(e) => {
                setPrefixTouched(true);
                setPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
              }}
              placeholder="e.g., WL"
              className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm font-mono uppercase text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed"
            />
            <p className="text-[11px] text-slate-500 dark:text-zinc-500">
              {isEdit
                ? 'Prefix is locked to preserve immutable Ticket IDs.'
                : `Sample ID: ${prefix || 'APP'}-0001`}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400 uppercase tracking-wider">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            >
              {APP_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400 uppercase tracking-wider">
            Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of this application or service..."
            className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 resize-none"
          />
        </div>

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
            className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? 'Save Changes' : 'Create Application'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ApplicationFormModal;
