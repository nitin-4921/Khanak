import React, { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  Filter,
  ShieldAlert,
  Clock,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  UserCheck,
  Flag,
  Tag,
  Eye,
} from 'lucide-react';
import { adminApi, AuditLogEntry } from '../../api/adminClient';

export const AdminAuditLogsView: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('All');
  const [page, setPage] = useState(0);
  const limit = 25;

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAuditLogs({
        query: search,
        action: actionFilter !== 'All' ? actionFilter : undefined,
        limit,
        offset: page * limit,
      });
      setLogs(res.logs);
      setTotal(res.total);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [search, actionFilter, page]);

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'ADMIN_LOGIN':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'VIEW_USER_LEDGER':
        return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
      case 'USER_STATUS_CHANGE':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'FLAG_TRANSACTION':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'CREATE_CATEGORY':
      case 'UPDATE_CATEGORY':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      case 'CREATE_REWARD_RULE':
        return 'bg-teal-500/10 text-teal-400 border-teal-500/20';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-emerald-400" />
            Immutable Administrative Audit Logs
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Tamper-evident chronological audit history recording administrator actions, ledger inspections, and security events.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex items-center min-w-[200px]">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search target, admin, IP..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 flex items-center">
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(0);
              }}
              className="bg-transparent border-none text-slate-300 text-xs outline-none cursor-pointer"
            >
              <option value="All" className="bg-slate-900 text-white">All Action Types</option>
              <option value="VIEW_USER_LEDGER" className="bg-slate-900 text-white">View User Ledger</option>
              <option value="USER_STATUS_CHANGE" className="bg-slate-900 text-white">User Status Change</option>
              <option value="FLAG_TRANSACTION" className="bg-slate-900 text-white">Flag Transaction</option>
              <option value="CREATE_CATEGORY" className="bg-slate-900 text-white">Category Management</option>
              <option value="CREATE_REWARD_RULE" className="bg-slate-900 text-white">Reward Configuration</option>
            </select>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-4 py-3.5">Timestamp</th>
                <th className="px-4 py-3.5">Administrator</th>
                <th className="px-4 py-3.5">Action Event</th>
                <th className="px-4 py-3.5">Target Entity</th>
                <th className="px-4 py-3.5">Details & Metadata</th>
                <th className="px-4 py-3.5 text-right">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-emerald-500 mb-2" />
                    Querying immutable audit log storage...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No audit records found matching current query.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                    {/* Timestamp */}
                    <td className="px-4 py-3.5 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>

                    {/* Admin */}
                    <td className="px-4 py-3.5 font-medium text-white">
                      {log.adminEmail}
                    </td>

                    {/* Action */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getActionBadge(
                          log.action
                        )}`}
                      >
                        {log.action}
                      </span>
                    </td>

                    {/* Target */}
                    <td className="px-4 py-3.5 font-semibold text-slate-200">
                      {log.target}
                    </td>

                    {/* Details */}
                    <td className="px-4 py-3.5 text-slate-400">
                      {log.details || '—'}
                    </td>

                    {/* IP */}
                    <td className="px-4 py-3.5 text-right font-mono text-[11px] text-slate-500">
                      {log.ip}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="px-4 py-3 bg-slate-950/60 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>
            Showing {logs.length > 0 ? page * limit + 1 : 0} to{' '}
            {Math.min((page + 1) * limit, total)} of {total} records
          </span>

          <div className="flex items-center gap-2">
            <button
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-semibold text-white">
              {page + 1} / {Math.max(1, totalPages)}
            </span>
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
