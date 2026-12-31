import React from 'react';
import {
  Plus,
  Edit3,
  Ticket,
  FileSpreadsheet,
  ArrowRight,
  AppWindow,
} from 'lucide-react';
import { AppStatusBadge } from '../common/Badges';
import { CLOSED_STATUSES, OPEN_STATUSES } from '../../constants';
import { formatTicketId } from '../../utils/ticketUtils';

const ApplicationsView = ({
  applications,
  tickets,
  onOpenCreateApp,
  onEditApp,
  onViewAppTickets,
  onCreateTicketForApp,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Applications
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Manage registered applications and their dedicated Google Sheets worksheets.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCreateApp}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Application
        </button>
      </div>

      {applications.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-dashed border-slate-300 dark:border-zinc-700 rounded-2xl p-12 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <AppWindow className="w-7 h-7" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              No applications registered yet
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Add your first application (such as WorkLoop, Hotel Menu, or Tech Amica) to automatically create its formatted worksheet tab and start tracking tickets.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCreateApp}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create First Application
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {applications.map((app) => {
            const appTickets = tickets.filter((t) => t.appId === app.appId);
            const openCount = appTickets.filter((t) => OPEN_STATUSES.includes(t.status)).length;
            const doneCount = appTickets.filter((t) => t.status === 'Done').length;
            const criticalCount = appTickets.filter(
              (t) => t.priority === 'Critical' && !CLOSED_STATUSES.includes(t.status)
            ).length;
            const completionPct =
              appTickets.length > 0 ? Math.round((doneCount / appTickets.length) * 100) : 0;

            return (
              <div
                key={app.appId}
                className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-indigo-400/70 dark:hover:border-indigo-500/50 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-sm flex items-center justify-center shrink-0 border border-indigo-200/70 dark:border-indigo-500/30">
                        {app.prefix}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                          {app.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 flex items-center gap-1 truncate">
                          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          Tab: {app.worksheetName}
                        </p>
                      </div>
                    </div>
                    <AppStatusBadge status={app.status} />
                  </div>

                  {app.description && (
                    <p className="text-xs text-slate-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                      {app.description}
                    </p>
                  )}

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200/70 dark:border-zinc-800 text-center">
                      <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                        {appTickets.length}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">Total</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200/70 dark:border-zinc-800 text-center">
                      <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                        {openCount}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">Open</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200/70 dark:border-zinc-800 text-center">
                      <p className="text-lg font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {criticalCount}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">Critical</p>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                      <span>Completion ({completionPct}%)</span>
                      <span className="font-mono">
                        Next ID: {formatTicketId(app.prefix, app.nextSequence)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditApp(app)}
                      className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      title="Edit application / rename worksheet"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onCreateTicketForApp(app.appId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors cursor-pointer"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      Add Ticket
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onViewAppTickets(app.appId)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                  >
                    Open Board
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ApplicationsView;
