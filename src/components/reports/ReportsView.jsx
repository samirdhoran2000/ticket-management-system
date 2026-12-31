import React, { useState, useMemo } from 'react';
import { Download, CheckCircle2, Clock, Users, AlertOctagon } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { PRIORITIES, SEVERITIES } from '../../constants';
import { computeDashboardStats, computeMonthlyTrends } from '../../utils/ticketUtils';
import { exportTicketsToCsv } from '../../utils/csvUtils';
import StatCard from '../dashboard/StatCard';

const ReportsView = ({ applications, tickets }) => {
  const [selectedAppId, setSelectedAppId] = useState('');

  const scopedTickets = useMemo(() => {
    if (!selectedAppId) return tickets;
    return tickets.filter((t) => t.appId === selectedAppId);
  }, [tickets, selectedAppId]);

  const stats = useMemo(
    () => computeDashboardStats(applications, scopedTickets),
    [applications, scopedTickets]
  );

  const resolutionRate = useMemo(() => {
    if (scopedTickets.length === 0) return '0%';
    return `${Math.round((stats.completedTickets / scopedTickets.length) * 100)}%`;
  }, [scopedTickets.length, stats.completedTickets]);

  const avgCycleDays = useMemo(() => {
    const completedWithDates = scopedTickets.filter(
      (t) => t.status === 'Done' && t.createdDate && t.completedDate
    );
    if (completedWithDates.length === 0) return '—';
    const totalDays = completedWithDates.reduce((acc, t) => {
      const start = new Date(t.createdDate);
      const end = new Date(t.completedDate);
      const diff = Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
      return acc + diff;
    }, 0);
    return `${(totalDays / completedWithDates.length).toFixed(1)}d`;
  }, [scopedTickets]);

  const assigneeData = useMemo(() => {
    const map = new Map();
    scopedTickets.forEach((t) => {
      const key = t.assignee?.trim() || 'Unassigned';
      if (!map.has(key)) map.set(key, { name: key, open: 0, done: 0 });
      if (t.status === 'Done') {
        map.get(key).done += 1;
      } else if (t.status !== 'Cancelled') {
        map.get(key).open += 1;
      }
    });
    return Array.from(map.values())
      .sort((a, b) => b.open + b.done - (a.open + a.done))
      .slice(0, 10);
  }, [scopedTickets]);

  const monthlyData = useMemo(() => computeMonthlyTrends(scopedTickets), [scopedTickets]);

  const matrix = useMemo(() => {
    return PRIORITIES.map((priority) => {
      const row = { priority };
      SEVERITIES.forEach((sev) => {
        row[sev] = scopedTickets.filter((t) => t.priority === priority && t.severity === sev).length;
      });
      return row;
    });
  }, [scopedTickets]);

  const tooltipStyle = {
    backgroundColor: 'rgba(24, 24, 27, 0.95)',
    border: '1px solid rgba(63, 63, 70, 0.8)',
    borderRadius: '12px',
    color: '#f4f4f5',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Reports &amp; Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Performance metrics, workload balance, and severity-priority risk matrix.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedAppId}
            onChange={(e) => setSelectedAppId(e.target.value)}
            className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200"
          >
            <option value="">All Applications</option>
            {applications.map((a) => (
              <option key={a.appId} value={a.appId}>
                {a.name} ({a.prefix})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => exportTicketsToCsv(scopedTickets, 'ticket-analytics-report.csv')}
            disabled={scopedTickets.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Resolution Rate"
          value={resolutionRate}
          subtitle={`${stats.completedTickets} of ${stats.totalTickets} completed`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Avg. Cycle Time"
          value={avgCycleDays}
          subtitle="Created to Completed"
          icon={Clock}
          tone="indigo"
        />
        <StatCard
          label="Active Assignees"
          value={assigneeData.filter((a) => a.name !== 'Unassigned').length}
          subtitle="Contributors with tickets"
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Critical + Overdue"
          value={stats.criticalTickets + stats.overdueTickets}
          subtitle={`${stats.criticalTickets} critical, ${stats.overdueTickets} overdue`}
          icon={AlertOctagon}
          tone="rose"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Workload by Assignee
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mb-4">
            Open vs. Completed tickets per contributor
          </p>
          <div className="h-64">
            {assigneeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={assigneeData} margin={{ top: 5, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="open" name="Open" stackId="a" fill="#6366f1" />
                  <Bar dataKey="done" name="Completed" stackId="a" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 dark:text-zinc-500">
                No tickets available for workload report
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Monthly Throughput
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mb-4">
            Monthly created vs. completed volume
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 5, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="created" name="Created" fill="#6366f1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Priority vs Severity Matrix */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs overflow-x-auto">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Priority &times; Severity Matrix
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Cross-tabulation of ticket urgency against technical impact
          </p>
        </div>

        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
              <th className="py-2.5 px-3 font-semibold">Priority \ Severity</th>
              {SEVERITIES.map((sev) => (
                <th key={sev} className="py-2.5 px-3 font-semibold text-center">
                  {sev}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
            {matrix.map((row) => (
              <tr key={row.priority}>
                <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-zinc-200">
                  {row.priority}
                </td>
                {SEVERITIES.map((sev) => {
                  const val = row[sev];
                  return (
                    <td key={sev} className="py-2.5 px-3 text-center font-mono">
                      <span
                        className={`inline-flex items-center justify-center min-w-[2rem] px-2 py-0.5 rounded-lg font-semibold ${
                          val === 0
                            ? 'text-slate-300 dark:text-zinc-700'
                            : row.priority === 'Critical' || sev === 'Blocker'
                            ? 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300'
                            : 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                        }`}
                      >
                        {val}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ReportsView;
