import React, { useState, useEffect, useMemo } from 'react';
import { ChevronDown, ChevronUp, Loader2, AlertCircle, Lock } from 'lucide-react';
import Modal from '../common/Modal';
import {
  ENVIRONMENTS,
  PRIORITIES,
  SEVERITIES,
  STATUSES,
  TICKET_TYPES,
} from '../../constants';
import { formatTicketId, getNowDateTimeISO, getTodayISO } from '../../utils/ticketUtils';

/**
 * Reusable TicketForm component for BOTH Create and Edit operations.
 * - Create mode: Empty form with automatic previewed ID (collision-checked on save) & Created Date.
 * - Edit mode: Populated with existing ticket; Ticket ID, Application, and Created Date are immutable.
 * - Auto-manages Completed Date when Status changes to Done.
 * - Dynamically emphasizes relevant fields based on Ticket Type.
 */
const TicketForm = ({
  isOpen,
  onClose,
  mode = 'create', // 'create' | 'edit'
  initialTicket = null,
  defaultAppId = '',
  applications = [],
  onSubmit,
  loading = false,
}) => {
  const isEdit = mode === 'edit' && Boolean(initialTicket);

  const [form, setForm] = useState({
    appId: '',
    ticketId: '',
    title: '',
    description: '',
    ticketType: 'Bug',
    priority: 'Medium',
    status: 'Backlog',
    createdDate: getNowDateTimeISO(),
    module: '',
    assignee: '',
    environment: '',
    stepsToReproduce: '',
    expectedResult: '',
    actualResult: '',
    acceptanceCriteria: '',
    dueDate: '',
    completedDate: '',
    severity: 'Minor',
    reporter: '',
    startedDate: '',
    gitBranchPr: '',
    referenceAttachment: '',
    remarks: '',
  });

  const [showOptional, setShowOptional] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setSubmitError('');

    if (isEdit && initialTicket) {
      setForm({
        appId: initialTicket.appId || '',
        ticketId: initialTicket.ticketId || '',
        title: initialTicket.title || '',
        description: initialTicket.description || '',
        ticketType: initialTicket.ticketType || 'Task',
        priority: initialTicket.priority || 'Medium',
        status: initialTicket.status || 'Backlog',
        createdDate: initialTicket.createdDate || getNowDateTimeISO(),
        module: initialTicket.module || '',
        assignee: initialTicket.assignee || '',
        environment: initialTicket.environment || '',
        stepsToReproduce: initialTicket.stepsToReproduce || '',
        expectedResult: initialTicket.expectedResult || '',
        actualResult: initialTicket.actualResult || '',
        acceptanceCriteria: initialTicket.acceptanceCriteria || '',
        dueDate: initialTicket.dueDate || '',
        completedDate: initialTicket.completedDate || '',
        severity: initialTicket.severity || 'Minor',
        reporter: initialTicket.reporter || '',
        startedDate: initialTicket.startedDate || '',
        gitBranchPr: initialTicket.gitBranchPr || '',
        referenceAttachment: initialTicket.referenceAttachment || '',
        remarks: initialTicket.remarks || '',
      });
      // Expand optional section automatically if any optional field is already populated
      const hasOptional = Boolean(
        initialTicket.reporter ||
          initialTicket.startedDate ||
          initialTicket.gitBranchPr ||
          initialTicket.referenceAttachment ||
          initialTicket.remarks
      );
      setShowOptional(hasOptional);
    } else {
      const initialApp = defaultAppId || applications[0]?.appId || '';
      setForm({
        appId: initialApp,
        ticketId: '',
        title: '',
        description: '',
        ticketType: 'Bug',
        priority: 'Medium',
        status: 'Backlog',
        createdDate: getNowDateTimeISO(),
        module: '',
        assignee: '',
        environment: '',
        stepsToReproduce: '',
        expectedResult: '',
        actualResult: '',
        acceptanceCriteria: '',
        dueDate: '',
        completedDate: '',
        severity: 'Minor',
        reporter: '',
        startedDate: '',
        gitBranchPr: '',
        referenceAttachment: '',
        remarks: '',
      });
      setShowOptional(false);
    }
  }, [isOpen, isEdit, initialTicket, defaultAppId, applications]);

  const selectedApp = useMemo(
    () => applications.find((a) => a.appId === form.appId),
    [applications, form.appId]
  );

  const displayTicketId = isEdit
    ? form.ticketId
    : selectedApp
    ? `${formatTicketId(selectedApp.prefix, selectedApp.nextSequence)} (auto)`
    : 'Auto-generated';

  // Determine which contextual fields are directly relevant to the chosen Ticket Type
  const isBugLike = form.ticketType === 'Bug';
  const isFeatureLike = ['Feature', 'Improvement', 'Task', 'Technical Debt'].includes(form.ticketType);
  const showReproBlock = isBugLike || Boolean(form.stepsToReproduce || form.expectedResult || form.actualResult);
  const showAcceptanceBlock =
    isFeatureLike ||
    form.ticketType === 'Research / Investigation' ||
    form.ticketType === 'Maintenance' ||
    Boolean(form.acceptanceCriteria);

  const handleChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };

      // Automatically manage Completed Date and Started Date when Status changes
      if (field === 'status') {
        if (value === 'Done' && !prev.completedDate) {
          next.completedDate = getTodayISO();
        } else if (value !== 'Done' && prev.status === 'Done') {
          next.completedDate = '';
        }
        if (value === 'In Progress' && !prev.startedDate) {
          next.startedDate = getTodayISO();
        }
      }

      return next;
    });

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.appId) nextErrors.appId = 'Please select an application.';
    if (!form.title.trim()) nextErrors.title = 'Title is required.';
    if (form.title.trim().length > 200) nextErrors.title = 'Title must be 200 characters or fewer.';
    if (!form.ticketType) nextErrors.ticketType = 'Ticket type is required.';
    if (!form.priority) nextErrors.priority = 'Priority is required.';
    if (!form.status) nextErrors.status = 'Status is required.';
    const createdDateOnly = form.createdDate ? form.createdDate.slice(0, 10) : '';
    if (form.dueDate && createdDateOnly && form.dueDate < createdDateOnly) {
      nextErrors.dueDate = 'Due date cannot be earlier than Created Date.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setSubmitError(err.message || 'Failed to save ticket to Google Sheets.');
    }
  };

  const inputClass =
    'w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed';

  const labelClass = 'block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Ticket ${form.ticketId}` : 'Create New Ticket'}
      subtitle={
        isEdit
          ? `Application: ${selectedApp?.name || initialTicket?.appName || ''} • Ticket ID and Created Date are immutable.`
          : 'Ticket ID and Created Date are generated automatically and synced to Google Sheets.'
      }
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Immutable Identity Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
          <div>
            <label className={labelClass}>
              Application <span className="text-red-500">*</span>
            </label>
            <select
              value={form.appId}
              disabled={isEdit}
              onChange={(e) => handleChange('appId', e.target.value)}
              className={inputClass}
            >
              <option value="">Select application...</option>
              {applications.map((app) => (
                <option key={app.appId} value={app.appId}>
                  {app.name} ({app.prefix})
                </option>
              ))}
            </select>
            {errors.appId && <p className="text-xs text-red-500 mt-1">{errors.appId}</p>}
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">
              <Lock className="w-3 h-3" /> Ticket ID
            </label>
            <input type="text" value={displayTicketId} disabled className={`${inputClass} font-mono`} />
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">
              <Lock className="w-3 h-3" /> Created Date
            </label>
            <input type="text" value={form.createdDate} disabled className={`${inputClass} font-mono`} />
          </div>
        </div>

        {/* Essential Fields */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Essential Information
          </h3>

          <div>
            <label className={labelClass}>
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="Concise summary of the issue, feature, or task..."
              className={inputClass}
            />
            {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Detailed context, background, or requirements..."
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className={labelClass}>
                Ticket Type <span className="text-red-500">*</span>
              </label>
              <select
                value={form.ticketType}
                onChange={(e) => handleChange('ticketType', e.target.value)}
                className={inputClass}
              >
                {TICKET_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>
                Priority <span className="text-red-500">*</span>
              </label>
              <select
                value={form.priority}
                onChange={(e) => handleChange('priority', e.target.value)}
                className={inputClass}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>
                Status <span className="text-red-500">*</span>
              </label>
              <select
                value={form.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className={inputClass}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Important Context Fields */}
        <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-zinc-800">
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Tracking &amp; Technical Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className={labelClass}>Module / Area</label>
              <input
                type="text"
                value={form.module}
                onChange={(e) => handleChange('module', e.target.value)}
                placeholder="e.g., Auth, Billing, Menu"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Assignee</label>
              <input
                type="text"
                value={form.assignee}
                onChange={(e) => handleChange('assignee', e.target.value)}
                placeholder="Developer or owner"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Environment</label>
              <select
                value={form.environment}
                onChange={(e) => handleChange('environment', e.target.value)}
                className={inputClass}
              >
                <option value="">Select environment...</option>
                {ENVIRONMENTS.map((env) => (
                  <option key={env} value={env}>
                    {env}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Severity</label>
              <select
                value={form.severity}
                onChange={(e) => handleChange('severity', e.target.value)}
                className={inputClass}
              >
                {SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelClass}>Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => handleChange('dueDate', e.target.value)}
                className={inputClass}
              />
              {errors.dueDate && <p className="text-xs text-red-500 mt-1">{errors.dueDate}</p>}
            </div>

            <div>
              <label className={labelClass}>
                Completed Date{' '}
                <span className="font-normal text-slate-400 dark:text-zinc-500">
                  (auto-filled when Status = Done)
                </span>
              </label>
              <input
                type="date"
                value={form.completedDate}
                onChange={(e) => handleChange('completedDate', e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Dynamic Bug Reproduction Fields */}
          {showReproBlock && (
            <div className="space-y-3.5 p-4 rounded-xl bg-rose-50/50 dark:bg-rose-500/5 border border-rose-200/70 dark:border-rose-500/20">
              <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                Bug Reproduction Details
              </p>
              <div>
                <label className={labelClass}>Steps to Reproduce</label>
                <textarea
                  rows={2}
                  value={form.stepsToReproduce}
                  onChange={(e) => handleChange('stepsToReproduce', e.target.value)}
                  placeholder="1. Go to...&#10;2. Click on...&#10;3. Observe error..."
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>Expected Result</label>
                  <textarea
                    rows={2}
                    value={form.expectedResult}
                    onChange={(e) => handleChange('expectedResult', e.target.value)}
                    placeholder="What should happen?"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Actual Result</label>
                  <textarea
                    rows={2}
                    value={form.actualResult}
                    onChange={(e) => handleChange('actualResult', e.target.value)}
                    placeholder="What actually happened?"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Dynamic Acceptance Criteria Block */}
          {showAcceptanceBlock && (
            <div>
              <label className={labelClass}>Acceptance Criteria</label>
              <textarea
                rows={2}
                value={form.acceptanceCriteria}
                onChange={(e) => handleChange('acceptanceCriteria', e.target.value)}
                placeholder="Conditions that must be satisfied to mark this ticket Done..."
                className={inputClass}
              />
            </div>
          )}
        </div>

        {/* Expandable Optional Details Section */}
        <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowOptional((prev) => !prev)}
            className="w-full px-4 py-3 bg-slate-50 dark:bg-zinc-950 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800/60 transition-colors cursor-pointer"
          >
            <span>Optional Details (Reporter, Started Date, Git Branch / PR, References, Remarks)</span>
            {showOptional ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showOptional && (
            <div className="p-4 space-y-3.5 bg-white dark:bg-zinc-900">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className={labelClass}>Reporter</label>
                  <input
                    type="text"
                    value={form.reporter}
                    onChange={(e) => handleChange('reporter', e.target.value)}
                    placeholder="Reported by"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Started Date</label>
                  <input
                    type="date"
                    value={form.startedDate}
                    onChange={(e) => handleChange('startedDate', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Git Branch / PR</label>
                  <input
                    type="text"
                    value={form.gitBranchPr}
                    onChange={(e) => handleChange('gitBranchPr', e.target.value)}
                    placeholder="feat/auth-fix or PR #42"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Reference / Attachment URL</label>
                <input
                  type="text"
                  value={form.referenceAttachment}
                  onChange={(e) => handleChange('referenceAttachment', e.target.value)}
                  placeholder="https://... (Figma, Loom, Drive, Screenshot link)"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Remarks</label>
                <textarea
                  rows={2}
                  value={form.remarks}
                  onChange={(e) => handleChange('remarks', e.target.value)}
                  placeholder="Additional notes or follow-up comments..."
                  className={inputClass}
                />
              </div>
            </div>
          )}
        </div>

        {submitError && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-400 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-zinc-800">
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
            {isEdit ? 'Save Changes' : 'Create Ticket'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default TicketForm;
