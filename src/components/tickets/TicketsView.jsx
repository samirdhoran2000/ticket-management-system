import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Download,
  Upload,
  Eye,
  Edit3,
  Trash2,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  Clock,
} from 'lucide-react';
import { OPEN_STATUSES, PRIORITIES, SEVERITIES, STATUSES, TICKET_TYPES } from '../../constants';
import { isTicketOverdue } from '../../utils/ticketUtils';
import { exportTicketsToCsv } from '../../utils/csvUtils';
import { PriorityBadge, StatusBadge, TypeBadge } from '../common/Badges';

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const PRIORITY_RANK = { Critical: 4, High: 3, Medium: 2, Low: 1 };

const TicketsView = ({
  applications,
  tickets,
  globalSearch,
  initialFilters = null,
  onClearInitialFilters,
  onOpenCreateTicket,
  onViewTicket,
  onEditTicket,
  onDeleteTicket,
  onOpenCsvImport,
}) => {
  const [appFilter, setAppFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [statusGroup, setStatusGroup] = useState(''); // '' | 'open'
  const [priorityFilter, setPriorityFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);

  const [sortBy, setSortBy] = useState('createdDate');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Sync incoming navigation filters (e.g., clicking a KPI card or an Application card)
  useEffect(() => {
    if (!initialFilters) return;
    setAppFilter(initialFilters.appId || '');
    setStatusFilter(initialFilters.status || '');
    setStatusGroup(initialFilters.statusGroup || '');
    setPriorityFilter(initialFilters.priority || '');
    setTypeFilter(initialFilters.type || '');
    setSeverityFilter(initialFilters.severity || '');
    setOverdueOnly(Boolean(initialFilters.overdueOnly));
    setPage(1);
    onClearInitialFilters?.();
  }, [initialFilters, onClearInitialFilters]);

  const filteredTickets = useMemo(() => {
    const q = (globalSearch || '').trim().toLowerCase();

    return tickets.filter((t) => {
      if (appFilter && t.appId !== appFilter) return false;
      if (statusFilter && t.status !== statusFilter) return false;
      if (statusGroup === 'open' && !OPEN_STATUSES.includes(t.status)) return false;
      if (priorityFilter && t.priority !== priorityFilter) return false;
      if (typeFilter && t.ticketType !== typeFilter) return false;
      if (severityFilter && t.severity !== severityFilter) return false;
      if (overdueOnly && !isTicketOverdue(t)) return false;

      if (q) {
        const haystack = [
          t.ticketId,
          t.title,
          t.description,
          t.appName,
          t.module,
          t.assignee,
          t.reporter,
          t.gitBranchPr,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    tickets,
    appFilter,
    statusFilter,
    statusGroup,
    priorityFilter,
    typeFilter,
    severityFilter,
    overdueOnly,
    globalSearch,
  ]);

  const sortedTickets = useMemo(() => {
    const copy = [...filteredTickets];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'priority') {
        cmp = (PRIORITY_RANK[a.priority] || 0) - (PRIORITY_RANK[b.priority] || 0);
      } else {
        const va = String(a[sortBy] || '').toLowerCase();
        const vb = String(b[sortBy] || '').toLowerCase();
        cmp = va.localeCompare(vb);
      }
      if (cmp === 0 && sortBy !== 'ticketId') {
        cmp = String(a.ticketId || '').localeCompare(String(b.ticketId || ''));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [filteredTickets, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedTickets.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedTickets = sortedTickets.slice((safePage - 1) * pageSize, safePage * pageSize);

  const hasActiveFilters = Boolean(
    appFilter || statusFilter || statusGroup || priorityFilter || typeFilter || severityFilter || overdueOnly
  );

  const clearAllFilters = () => {
    setAppFilter('');
    setStatusFilter('');
    setStatusGroup('');
    setPriorityFilter('');
    setTypeFilter('');
    setSeverityFilter('');
    setOverdueOnly(false);
    setPage(1);
  };

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const handleExport = () => {
    const appObj = applications.find((a) => a.appId === appFilter);
    const suffix = appObj ? appObj.prefix.toLowerCase() : 'all-apps';
    exportTicketsToCsv(sortedTickets, `tickets-${suffix}.csv`);
  };

  const selectClass =
    'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            All Tickets
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Showing {sortedTickets.length} of {tickets.length} tickets across {applications.length} application
            {applications.length === 1 ? '' : 's'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenCsvImport(appFilter)}
            disabled={applications.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import CSV
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={sortedTickets.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => onOpenCreateTicket(appFilter)}
            disabled={applications.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Ticket
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-zinc-400 mr-1">
          <Filter className="w-3.5 h-3.5" />
          Filters
        </div>

        <select
          value={appFilter}
          onChange={(e) => {
            setAppFilter(e.target.value);
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="">All Applications</option>
          {applications.map((a) => (
            <option key={a.appId} value={a.appId}>
              {a.name} ({a.prefix})
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setStatusGroup('');
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value);
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="">All Priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="">All Types</option>
          {TICKET_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={severityFilter}
          onChange={(e) => {
            setSeverityFilter(e.target.value);
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="">All Severities</option>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            setOverdueOnly((prev) => !prev);
            setPage(1);
          }}
          className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
            overdueOnly
              ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300'
              : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Overdue Only
        </button>

        {statusGroup === 'open' && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-medium">
            Open Tickets Only
            <button type="button" onClick={() => setStatusGroup('')} className="cursor-pointer">
              <X className="w-3 h-3" />
            </button>
          </span>
        )}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        )}
      </div>

      {/* Tickets Table */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-950/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('ticketId')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Ticket ID <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('title')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Title <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">App</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('priority')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Priority <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Status <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">Assignee</th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('dueDate')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Due Date <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80 text-sm">
              {paginatedTickets.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-xs text-slate-400 dark:text-zinc-500">
                    {applications.length === 0
                      ? 'Create an application first to start adding tickets.'
                      : 'No tickets match your current search or filter criteria.'}
                  </td>
                </tr>
              ) : (
                paginatedTickets.map((t) => {
                  const overdue = isTicketOverdue(t);
                  return (
                    <tr
                      key={`${t.appId}-${t.ticketId}`}
                      className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onViewTicket(t)}
                          className="hover:underline cursor-pointer"
                        >
                          {t.ticketId}
                        </button>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <button
                          type="button"
                          onClick={() => onViewTicket(t)}
                          className="text-left font-medium text-slate-900 dark:text-zinc-100 hover:text-indigo-600 dark:hover:text-indigo-400 line-clamp-1 cursor-pointer"
                        >
                          {t.title}
                        </button>
                        {t.module && (
                          <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">
                            {t.module}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                        {t.appName}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <TypeBadge type={t.ticketType} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                        {t.assignee || <span className="text-slate-400 dark:text-zinc-600">—</span>}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono whitespace-nowrap">
                        {t.dueDate ? (
                          <span
                            className={
                              overdue
                                ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                : 'text-slate-600 dark:text-zinc-300'
                            }
                          >
                            {t.dueDate}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-zinc-600">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onViewTicket(t)}
                            title="View details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditTicket(t)}
                            title="Edit ticket"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTicket(t)}
                            title="Delete ticket"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg px-2 py-1 text-xs"
            >
              {PAGE_SIZE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span>
              Page <strong>{safePage}</strong> of <strong>{totalPages}</strong>
            </span>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketsView;
