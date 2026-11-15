import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Search,
  Filter,
  Download,
  AlertTriangle,
  Flag,
  FlagOff,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  FileSpreadsheet,
  FileCode,
  ArrowDownRight,
  ArrowUpRight,
} from 'lucide-react';
import { adminApi, PlatformTransaction } from '../../api/adminClient';

export const AdminTransactionsView: React.FC = () => {
  const [transactions, setTransactions] = useState<PlatformTransaction[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [minAmount, setMinAmount] = useState<string>('');
  const [maxAmount, setMaxAmount] = useState<string>('');
  const [page, setPage] = useState(0);
  const limit = 15;

  const categoriesList = [
    'All',
    'Food & Dining',
    'Shopping',
    'Travel & Transport',
    'Bills & Utilities',
    'Entertainment',
    'Investments & Savings',
    'Healthcare',
    'Education',
    'Salary & Income',
  ];

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getTransactions({
        query: search,
        category: category !== 'All' ? category : undefined,
        status: status !== 'All' ? status : undefined,
        min: minAmount ? parseFloat(minAmount) : undefined,
        max: maxAmount ? parseFloat(maxAmount) : undefined,
        limit,
        offset: page * limit,
      });

      let list = res.transactions;
      if (typeFilter !== 'all') {
        list = list.filter((t) => t.type === typeFilter);
      }
      setTransactions(list);
      setTotal(res.total);
    } catch (err) {
      console.error('Failed to fetch platform transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [search, category, status, typeFilter, minAmount, maxAmount, page]);

  const handleToggleFlag = async (tx: PlatformTransaction) => {
    const newStatus = tx.status === 'flagged' ? 'completed' : 'flagged';
    try {
      await adminApi.flagTransaction(tx.id, newStatus);
      setTransactions((prev) =>
        prev.map((t) => (t.id === tx.id ? { ...t, status: newStatus } : t))
      );
    } catch (err) {
      alert('Failed to update transaction flag status');
    }
  };

  const exportCSV = () => {
    const headers = ['ID', 'User ID', 'User Name', 'Merchant', 'Category', 'Method', 'Amount', 'Type', 'Status', 'Date'];
    const rows = transactions.map((t) => [
      t.id,
      t.userId,
      `"${t.userName}"`,
      `"${t.merchant}"`,
      `"${t.category}"`,
      t.method,
      t.amount,
      t.type,
      t.status,
      t.date,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `khanak_transactions_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportJSON = () => {
    const jsonStr = JSON.stringify(transactions, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `khanak_transactions_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      {/* Top Banner & Export Options */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-emerald-400" />
              Cross-Platform Transaction Ledger
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live multi-user financial transaction monitoring, anomaly detection, and export capabilities.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={exportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
              title="Download filtered transactions as CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={exportJSON}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
              title="Download filtered transactions as JSON"
            >
              <FileCode className="w-3.5 h-3.5 text-indigo-400" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search */}
          <div className="relative flex items-center lg:col-span-2">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search user, merchant..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          {/* Category Filter */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 flex items-center">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(0);
              }}
              className="w-full bg-transparent border-none text-slate-300 text-xs outline-none cursor-pointer"
            >
              {categoriesList.map((c) => (
                <option key={c} value={c} className="bg-slate-900 text-white">
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Type Filter */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 flex items-center">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as any);
                setPage(0);
              }}
              className="w-full bg-transparent border-none text-slate-300 text-xs outline-none cursor-pointer"
            >
              <option value="all" className="bg-slate-900 text-white">All Types</option>
              <option value="expense" className="bg-slate-900 text-white">Expense Only</option>
              <option value="income" className="bg-slate-900 text-white">Income Only</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 flex items-center">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(0);
              }}
              className="w-full bg-transparent border-none text-slate-300 text-xs outline-none cursor-pointer"
            >
              <option value="All" className="bg-slate-900 text-white">All Statuses</option>
              <option value="completed" className="bg-slate-900 text-white">Completed</option>
              <option value="flagged" className="bg-slate-900 text-white">Flagged / Suspicious</option>
            </select>
          </div>

          {/* Min Amount */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 flex items-center">
            <input
              type="number"
              placeholder="Min amount (₹)"
              value={minAmount}
              onChange={(e) => {
                setMinAmount(e.target.value);
                setPage(0);
              }}
              className="w-full bg-transparent border-none text-slate-300 text-xs outline-none placeholder:text-slate-600"
            />
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-4 py-3.5">Transaction ID</th>
                <th className="px-4 py-3.5">User</th>
                <th className="px-4 py-3.5">Merchant / Counterparty</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Payment Method</th>
                <th className="px-4 py-3.5 text-right">Amount</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Date & Time</th>
                <th className="px-4 py-3.5 text-center">Audit Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-emerald-500 mb-2" />
                    Querying cross-ledger transaction stream...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    No transactions match the selected criteria.
                  </td>
                </tr>
              ) : (
                transactions.map((t) => (
                  <tr
                    key={t.id}
                    className={`hover:bg-slate-800/40 transition-colors ${
                      t.status === 'flagged' ? 'bg-rose-500/5' : ''
                    }`}
                  >
                    {/* ID */}
                    <td className="px-4 py-3.5 font-mono text-[11px] text-slate-500">
                      {t.id}
                    </td>

                    {/* User */}
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-white truncate">{t.userName}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{t.userId}</p>
                    </td>

                    {/* Merchant */}
                    <td className="px-4 py-3.5 font-medium text-slate-200">
                      {t.merchant}
                    </td>

                    {/* Category */}
                    <td className="px-4 py-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                        {t.category}
                      </span>
                    </td>

                    {/* Method */}
                    <td className="px-4 py-3.5 text-slate-400">
                      {t.method}
                    </td>

                    {/* Amount */}
                    <td className="px-4 py-3.5 text-right">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          t.amount > 0 ? 'text-emerald-400' : 'text-slate-100'
                        }`}
                      >
                        {t.amount > 0 ? (
                          <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <ArrowDownRight className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        {t.amount > 0 ? '+' : ''}
                        {formatCurrency(t.amount)}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          t.status === 'flagged'
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3.5 text-right text-slate-400 text-[11px]">
                      {new Date(t.date).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-center">
                      <button
                        onClick={() => handleToggleFlag(t)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                          t.status === 'flagged'
                            ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                            : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        }`}
                        title={t.status === 'flagged' ? 'Resolve / Unflag' : 'Flag as suspicious'}
                      >
                        {t.status === 'flagged' ? (
                          <>
                            <FlagOff className="w-3 h-3" />
                            <span>Unflag</span>
                          </>
                        ) : (
                          <>
                            <Flag className="w-3 h-3" />
                            <span>Flag</span>
                          </>
                        )}
                      </button>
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
            Showing {transactions.length > 0 ? page * limit + 1 : 0} to{' '}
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
