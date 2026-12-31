import React from 'react';

const STATUS_STYLES = {
  Backlog: 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300 border-slate-200 dark:border-zinc-700',
  'To Do': 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300 border-sky-200 dark:border-sky-500/30',
  'In Progress': 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30',
  'On Hold': 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
  'In Review': 'bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300 border-purple-200 dark:border-purple-500/30',
  Testing: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300 border-cyan-200 dark:border-cyan-500/30',
  Reopened: 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300 border-orange-200 dark:border-orange-500/30',
  Done: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
  Cancelled: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700',
};

const PRIORITY_STYLES = {
  Critical: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400 border-red-200 dark:border-red-500/30',
  High: 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400 border-orange-200 dark:border-orange-500/30',
  Medium: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300 border-yellow-200 dark:border-yellow-500/30',
  Low: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400 border-blue-200 dark:border-blue-500/30',
};

const TYPE_STYLES = {
  Bug: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
  Feature: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30',
  Improvement: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300 border-teal-200 dark:border-teal-500/30',
  Task: 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300 border-slate-200 dark:border-zinc-700',
  'Technical Debt': 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
  'Research / Investigation': 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300 border-violet-200 dark:border-violet-500/30',
  Maintenance: 'bg-stone-100 text-stone-700 dark:bg-zinc-800 dark:text-zinc-300 border-stone-200 dark:border-zinc-700',
};

const SEVERITY_STYLES = {
  Blocker: 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300 border-red-300 dark:border-red-500/40',
  Critical: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400 border-rose-200 dark:border-rose-500/30',
  Major: 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300 border-orange-200 dark:border-orange-500/30',
  Minor: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 border-blue-200 dark:border-blue-500/30',
  Trivial: 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 border-slate-200 dark:border-zinc-700',
};

const APP_STATUS_STYLES = {
  Active: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
  Maintenance: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
  Archived: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700',
};

const baseClass = 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap';

export const StatusBadge = ({ status }) => (
  <span className={`${baseClass} ${STATUS_STYLES[status] || STATUS_STYLES.Backlog}`}>
    {status || 'Backlog'}
  </span>
);

export const PriorityBadge = ({ priority }) => (
  <span className={`${baseClass} ${PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium}`}>
    {priority || 'Medium'}
  </span>
);

export const TypeBadge = ({ type }) => (
  <span className={`${baseClass} ${TYPE_STYLES[type] || TYPE_STYLES.Task}`}>
    {type || 'Task'}
  </span>
);

export const SeverityBadge = ({ severity }) => {
  if (!severity) return null;
  return (
    <span className={`${baseClass} ${SEVERITY_STYLES[severity] || SEVERITY_STYLES.Minor}`}>
      {severity}
    </span>
  );
};

export const AppStatusBadge = ({ status }) => (
  <span className={`${baseClass} ${APP_STATUS_STYLES[status] || APP_STATUS_STYLES.Active}`}>
    {status || 'Active'}
  </span>
);
