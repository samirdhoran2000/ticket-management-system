import React, { useMemo } from 'react';
import {
  AppWindow,
  Ticket,
  FolderOpen,
  Loader,
  CheckCircle2,
  Flame,
  Clock,
  Plus,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import { CHART_COLORS, PRIORITIES, STATUSES, TICKET_TYPES } from '../../constants';
import { computeDashboardStats, computeMonthlyTrends, isTicketOverdue } from '../../utils/ticketUtils';
import StatCard from './StatCard';
import { PriorityBadge, StatusBadge } from '../common/Badges';

const DashboardView = ({
  applications,
  tickets,
  onNavigate,
  onOpenCreateApp,
  onOpenCreateTicket,
  onViewTicket,
  onFilterTickets,
}) => {
  const stats = useMemo(() => computeDashboardStats(applications, tickets), [applications, tickets]);

  const statusData = useMemo(
    () =>
      STATUSES.map((status) => ({
        name: status,
        value: tickets.filter((t) => t.status === status).length,
        color: CHART_COLORS.statuses[status] || '#6366f1',
      })).filter((d) => d.value > 0),
    [tickets]
  );

  const typeData = useMemo(
    () =>
      TICKET_TYPES.map((type) => ({
        name: type === 'Research / Investigation' ? 'Research' : type,
        fullName: type,
        value: tickets.filter((t) => t.ticketType === type).length,
        color: CHART_COLORS.types[type] || '#6366f1',
      })).filter((d) => d.value > 0),
    [tickets]
  );

  const priorityData = useMemo(
    () =>
      PRIORITIES.map((priority) => ({
        name: priority,
        value: tickets.filter((t) => t.priority === priority).length,
        color: CHART_COLORS.priorities[priority] || '#6366f1',
      })),
    [tickets]
  );

  const appDistributionData = useMemo(
    () =>
      applications.map((app) => {
        const appTickets = tickets.filter((t) => t.appId === app.appId);
        const done = appTickets.filter((t) => t.status === 'Done').length;
        const open = appTickets.filter((t) => t.status !== 'Done' && t.status !== 'Cancelled').length;
        return {
          name: app.name,
          prefix: app.prefix,
          open,
          done,
          total: appTickets.length,
        };
      }),
    [applications, tickets]
  );

  const monthlyData = useMemo(() => computeMonthlyTrends(tickets), [tickets]);

  const recentTickets = useMemo(() => {
    return [...tickets]
      .sort((a, b) => (b.createdDate || '').localeCompare(a.createdDate || '') || b.ticketId.localeCompare(a.ticketId))
      .slice(0, 6);
  }, [tickets]);

  const overdueList = useMemo(() => {
    return tickets
      .filter((t) => isTicketOverdue(t))
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''))
      .slice(0, 5);
  }, [tickets]);

  const tooltipStyle = {
    backgroundColor: 'rgba(24, 24, 27, 0.95)',
    border: '1px solid rgba(63, 63, 70, 0.8)',
    borderRadius: '12px',
    color: '#f4f4f5',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Live overview across all registered applications and Google Sheets worksheets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCreateApp}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Application
          </button>
          {applications.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenCreateTicket()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Ticket
            </button>
          )}
        </div>
      </div>

      {/* Empty Workspace Onboarding Banner */}
      {applications.length === 0 && (
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl p-6 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold">Get started by creating your first application</h2>
            <p className="text-sm text-indigo-100 max-w-xl">
              Each application automatically gets its own formatted worksheet in your master Google Spreadsheet with headers, filters, dropdown validations, and sequential ticket IDs.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCreateApp}
            className="px-4 py-2.5 rounded-xl bg-white text-indigo-700 font-semibold text-sm hover:bg-indigo-50 transition-colors shrink-0 cursor-pointer"
          >
            Create First Application
          </button>
        </div>
      )}

      {/* 7 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-7 gap-3.5">
        <StatCard
          label="Applications"
          value={stats.totalApplications}
          icon={AppWindow}
          tone="indigo"
          onClick={() => onNavigate('applications')}
        />
        <StatCard
          label="Total Tickets"
          value={stats.totalTickets}
          icon={Ticket}
          tone="blue"
          onClick={() => onFilterTickets({})}
        />
        <StatCard
          label="Open Tickets"
          value={stats.openTickets}
          icon={FolderOpen}
          tone="amber"
          onClick={() => onFilterTickets({ statusGroup: 'open' })}
        />
        <StatCard
          label="In Progress"
          value={stats.inProgressTickets}
          icon={Loader}
          tone="violet"
          onClick={() => onFilterTickets({ status: 'In Progress' })}
        />
        <StatCard
          label="Completed"
          value={stats.completedTickets}
          icon={CheckCircle2}
          tone="emerald"
          onClick={() => onFilterTickets({ status: 'Done' })}
        />
        <StatCard
          label="Critical Open"
          value={stats.criticalTickets}
          icon={Flame}
          tone="red"
          onClick={() => onFilterTickets({ priority: 'Critical' })}
        />
        <StatCard
          label="Overdue"
          value={stats.overdueTickets}
          icon={Clock}
          tone="rose"
          onClick={() => onFilterTickets({ overdueOnly: true })}
        />
      </div>

      {/* Charts Row 1: Monthly Creation & Completion + Tickets by Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Monthly Ticket Creation &amp; Completion
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Tickets opened vs. marked Done per month
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData} margin={{ top: 5, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Tickets by Status
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Workflow distribution</p>
          </div>
          <div className="h-64">
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 dark:text-zinc-500">
                No ticket data yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Tickets by Type, Tickets by Priority, Application-wise Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Tickets by Type
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Breakdown by category</p>
          </div>
          <div className="h-60">
            {typeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeData} layout="vertical" margin={{ top: 0, right: 16, left: 12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis type="category" dataKey="name" width={88} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="value" name="Tickets" radius={[0, 6, 6, 0]}>
                    {typeData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 dark:text-zinc-500">
                No ticket data yet
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Tickets by Priority
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Urgency levels</p>
          </div>
          <div className="h-60">
            {tickets.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData} margin={{ top: 5, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="value" name="Tickets" radius={[6, 6, 0, 0]}>
                    {priorityData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 dark:text-zinc-500">
                No ticket data yet
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Application-wise Distribution
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Open vs. Completed by app</p>
          </div>
          <div className="h-60">
            {appDistributionData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={appDistributionData} margin={{ top: 5, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="prefix" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="open" name="Open" stackId="a" fill="#6366f1" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="done" name="Completed" stackId="a" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 dark:text-zinc-500">
                No applications registered yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Tickets & Overdue Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Recent Tickets
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Latest items across all worksheets</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tickets')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View all
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentTickets.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-zinc-500 py-8 text-center">
              No tickets created yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              {recentTickets.map((t) => (
                <div
                  key={`${t.appId}-${t.ticketId}`}
                  onClick={() => onViewTicket(t)}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-zinc-800/50 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        {t.ticketId}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-zinc-500 truncate">
                        {t.appName}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-800 dark:text-zinc-100 truncate mt-0.5">
                      {t.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <PriorityBadge priority={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Overdue Attention
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Past due date &amp; still open</p>
            </div>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400">
              {stats.overdueTickets}
            </span>
          </div>

          {overdueList.length === 0 ? (
            <div className="py-8 text-center text-xs text-emerald-600 dark:text-emerald-400">
              All scheduled tickets are on track.
            </div>
          ) : (
            <div className="space-y-2.5">
              {overdueList.map((t) => (
                <div
                  key={`${t.appId}-${t.ticketId}`}
                  onClick={() => onViewTicket(t)}
                  className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200/70 dark:border-rose-500/20 hover:border-rose-400 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-rose-700 dark:text-rose-300">
                      {t.ticketId}
                    </span>
                    <span className="text-rose-600 dark:text-rose-400 font-medium">
                      Due {t.dueDate}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-800 dark:text-zinc-200 truncate mt-1">
                    {t.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    {t.appName} {t.assignee ? `• ${t.assignee}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
