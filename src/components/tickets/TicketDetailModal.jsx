import React from 'react';
import {
  Edit3,
  Trash2,
  Calendar,
  User,
  GitBranch,
  Link as LinkIcon,
  Layers,
  Server,
  Clock,
} from 'lucide-react';
import Modal from '../common/Modal';
import { PriorityBadge, SeverityBadge, StatusBadge, TypeBadge } from '../common/Badges';
import { isTicketOverdue } from '../../utils/ticketUtils';

const DetailField = ({ label, value, mono = false, isLink = false }) => {
  if (!value) return null;
  return (
    <div className="space-y-1">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
        {label}
      </p>
      {isLink && /^https?:\/\//i.test(value) ? (
        <a
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline break-all inline-flex items-center gap-1"
        >
          <LinkIcon className="w-3.5 h-3.5 shrink-0" />
          {value}
        </a>
      ) : (
        <p
          className={`text-sm text-slate-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed ${
            mono ? 'font-mono' : ''
          }`}
        >
          {value}
        </p>
      )}
    </div>
  );
};

const TicketDetailModal = ({ ticket, isOpen, onClose, onEdit, onDelete }) => {
  if (!ticket) return null;
  const overdue = isTicketOverdue(ticket);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${ticket.ticketId} — ${ticket.title}`}
      subtitle={`Application: ${ticket.appName} • Worksheet: ${ticket.worksheetName}`}
      size="xl"
    >
      <div className="space-y-6">
        {/* Badges & Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <TypeBadge type={ticket.ticketType} />
            <SeverityBadge severity={ticket.severity} />
            {overdue && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/40">
                <Clock className="w-3 h-3" />
                Overdue
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(ticket);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(ticket);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs">
          <div className="space-y-0.5">
            <span className="text-slate-400 dark:text-zinc-500 flex items-center gap-1">
              <User className="w-3 h-3" /> Assignee
            </span>
            <p className="font-medium text-slate-800 dark:text-zinc-200">
              {ticket.assignee || 'Unassigned'}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-400 dark:text-zinc-500 flex items-center gap-1">
              <Layers className="w-3 h-3" /> Module
            </span>
            <p className="font-medium text-slate-800 dark:text-zinc-200">
              {ticket.module || '—'}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-400 dark:text-zinc-500 flex items-center gap-1">
              <Server className="w-3 h-3" /> Environment
            </span>
            <p className="font-medium text-slate-800 dark:text-zinc-200">
              {ticket.environment || '—'}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-400 dark:text-zinc-500 flex items-center gap-1">
              <User className="w-3 h-3" /> Reporter
            </span>
            <p className="font-medium text-slate-800 dark:text-zinc-200">
              {ticket.reporter || '—'}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-400 dark:text-zinc-500 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Created
            </span>
            <p className="font-mono font-medium text-slate-800 dark:text-zinc-200">
              {ticket.createdDate || '—'}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-400 dark:text-zinc-500 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Started
            </span>
            <p className="font-mono font-medium text-slate-800 dark:text-zinc-200">
              {ticket.startedDate || '—'}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-400 dark:text-zinc-500 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Due Date
            </span>
            <p
              className={`font-mono font-medium ${
                overdue ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-zinc-200'
              }`}
            >
              {ticket.dueDate || '—'}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-400 dark:text-zinc-500 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Completed
            </span>
            <p className="font-mono font-medium text-emerald-600 dark:text-emerald-400">
              {ticket.completedDate || '—'}
            </p>
          </div>
        </div>

        {/* Content Fields */}
        <div className="space-y-4">
          <DetailField label="Description" value={ticket.description || 'No description provided.'} />
          <DetailField label="Steps to Reproduce" value={ticket.stepsToReproduce} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DetailField label="Expected Result" value={ticket.expectedResult} />
            <DetailField label="Actual Result" value={ticket.actualResult} />
          </div>
          <DetailField label="Acceptance Criteria" value={ticket.acceptanceCriteria} />

          {ticket.gitBranchPr && (
            <div className="flex items-center gap-2 text-xs font-mono text-slate-700 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-950 px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-800">
              <GitBranch className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>{ticket.gitBranchPr}</span>
            </div>
          )}

          <DetailField label="Reference / Attachment" value={ticket.referenceAttachment} isLink />
          <DetailField label="Remarks" value={ticket.remarks} />
        </div>
      </div>
    </Modal>
  );
};

export default TicketDetailModal;
