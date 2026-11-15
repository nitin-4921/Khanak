import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Eye,
  UserX,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Activity,
  ArrowUpDown,
  RefreshCw,
  X,
  Target,
  CreditCard,
  ShieldCheck,
  DollarSign,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { adminApi, PlatformUser } from '../../api/adminClient';

export const AdminUsersView: React.FC = () => {
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const limit = 10;

  // Selected User Detail Modal
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [userDetail, setUserDetail] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getUsers({
        query: search,
        status: statusFilter,
        sortBy,
        sortDir,
        limit,
        offset: page * limit,
      });
      setUsers(res.users);
      setTotal(res.total);
    } catch (err) {
      console.error('Failed to fetch platform users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search, statusFilter, sortBy, sortDir, page]);

  const handleOpenUserDetail = async (id: string) => {
    setSelectedUserId(id);
    setLoadingDetail(true);
    try {
      const detail = await adminApi.getUserById(id);
      setUserDetail(detail);
    } catch (err) {
      console.error('Failed to load user details:', err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleToggleUserStatus = async (user: PlatformUser) => {
    const newStatus = user.status === 'active' ? 'suspended' : 'active';
    try {
      await adminApi.updateUserStatus(user.id, newStatus);
      // Optimistic update
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status: newStatus } : u))
      );
      if (userDetail && userDetail.user.id === user.id) {
        setUserDetail({ ...userDetail, user: { ...userDetail.user, status: newStatus } });
      }
    } catch (err) {
      alert('Failed to update user status');
    }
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
      {/* Header & Search Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-400" />
              Platform User Directory
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Browse, audit individual personal ledgers, and manage account statuses ({total} registered).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative flex items-center min-w-[240px] flex-1 md:flex-initial">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Search user, email, occupation..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(0);
                }}
                className="bg-transparent border-none text-slate-300 text-xs outline-none cursor-pointer"
              >
                <option value="All" className="bg-slate-900 text-white">All Statuses</option>
                <option value="active" className="bg-slate-900 text-white">Active</option>
                <option value="suspended" className="bg-slate-900 text-white">Suspended</option>
              </select>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(0);
                }}
                className="bg-transparent border-none text-slate-300 text-xs outline-none cursor-pointer"
              >
                <option value="createdAt" className="bg-slate-900 text-white">Join Date</option>
                <option value="totalBalance" className="bg-slate-900 text-white">Balance</option>
                <option value="monthlyIncome" className="bg-slate-900 text-white">Income</option>
                <option value="healthScore" className="bg-slate-900 text-white">Health Score</option>
              </select>
              <button
                onClick={() => setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                className="text-[10px] font-bold text-emerald-400 px-1 hover:text-emerald-300"
                title="Toggle sort direction"
              >
                {sortDir.toUpperCase()}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-4 py-3.5">User Profile</th>
                <th className="px-4 py-3.5">Occupation & Age</th>
                <th className="px-4 py-3.5 text-right">Income</th>
                <th className="px-4 py-3.5 text-right">Expenses</th>
                <th className="px-4 py-3.5 text-right">Balance</th>
                <th className="px-4 py-3.5 text-center">Health Score</th>
                <th className="px-4 py-3.5 text-center">Goals</th>
                <th className="px-4 py-3.5 text-center">Txs</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Joined</th>
                <th className="px-4 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-emerald-500 mb-2" />
                    Loading platform user records...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-500">
                    No users found matching current filters.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-800/40 transition-colors">
                    {/* User Profile */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-bold text-xs shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{u.name}</p>
                          <p className="text-[10px] text-slate-500 truncate">{u.email}</p>
                          <span className="text-[9px] text-slate-600 font-mono">{u.id}</span>
                        </div>
                      </div>
                    </td>

                    {/* Occupation & Age */}
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-200">{u.occupation}</p>
                      <p className="text-[10px] text-slate-500">{u.age} yrs</p>
                    </td>

                    {/* Income */}
                    <td className="px-4 py-3.5 text-right font-medium text-emerald-400">
                      {formatCurrency(u.monthlyIncome)}
                    </td>

                    {/* Expenses */}
                    <td className="px-4 py-3.5 text-right font-medium text-slate-300">
                      {formatCurrency(u.monthlyExpenses)}
                    </td>

                    {/* Balance */}
                    <td className="px-4 py-3.5 text-right font-bold text-white">
                      {formatCurrency(u.totalBalance)}
                    </td>

                    {/* Financial Health Score */}
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.healthScore >= 80
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : u.healthScore >= 65
                            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                            : u.healthScore >= 50
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {u.healthScore} / 100
                      </span>
                    </td>

                    {/* Goals */}
                    <td className="px-4 py-3.5 text-center font-semibold text-slate-300">
                      {u.goalCount}
                    </td>

                    {/* Transaction Count */}
                    <td className="px-4 py-3.5 text-center font-semibold text-slate-300">
                      {u.transactionCount}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          u.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>

                    {/* Joined */}
                    <td className="px-4 py-3.5 text-right text-slate-400 text-[11px]">
                      {new Date(u.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenUserDetail(u.id)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                          title="Inspect user financial ledger"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleToggleUserStatus(u)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            u.status === 'active'
                              ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400'
                              : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400'
                          }`}
                          title={u.status === 'active' ? 'Suspend user' : 'Activate user'}
                        >
                          {u.status === 'active' ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                        </button>
                      </div>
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
            Showing {users.length > 0 ? page * limit + 1 : 0} to{' '}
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

      {/* User Ledger Detail Modal / Slideover */}
      {selectedUserId && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl relative">
            <button
              onClick={() => {
                setSelectedUserId(null);
                setUserDetail(null);
              }}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {loadingDetail || !userDetail ? (
              <div className="py-20 text-center text-slate-400">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-500 mb-3" />
                <p className="text-sm">Fetching user ledger & security telemetry...</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold text-lg shadow-inner">
                      {userDetail.user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                        {userDetail.user.name}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            userDetail.user.status === 'active'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {userDetail.user.status}
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400">
                        {userDetail.user.email} • {userDetail.user.occupation} ({userDetail.user.age} yrs)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleUserStatus(userDetail.user)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                        userDetail.user.status === 'active'
                          ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30'
                          : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {userDetail.user.status === 'active' ? 'Suspend Account' : 'Activate Account'}
                    </button>
                  </div>
                </div>

                {/* Financial Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Balance</span>
                    <p className="text-base font-bold text-white mt-0.5">{formatCurrency(userDetail.user.totalBalance)}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Monthly Income</span>
                    <p className="text-base font-bold text-emerald-400 mt-0.5">{formatCurrency(userDetail.user.monthlyIncome)}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Monthly Expenses</span>
                    <p className="text-base font-bold text-rose-400 mt-0.5">{formatCurrency(userDetail.user.monthlyExpenses)}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Health Score</span>
                    <p className="text-base font-bold text-teal-400 mt-0.5">{userDetail.user.healthScore} / 100</p>
                  </div>
                </div>

                {/* 7-Component Financial Health Breakdown */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    Financial Health Components
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    {userDetail.financialHealthBreakdown?.map((comp: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80">
                        <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
                          <span>{comp.label}</span>
                          <span className="font-bold text-emerald-400">{comp.score}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            style={{ width: `${comp.score}%` }}
                            className="h-full bg-emerald-500 rounded-full"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Budget Envelopes Limits vs Actuals */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-indigo-400" />
                    Monthly Budget Envelopes (Limits vs Actuals)
                  </h4>
                  <div className="space-y-2.5">
                    {userDetail.budgets?.map((b: any, idx: number) => {
                      const pct = Math.round((b.spent / b.limit) * 100);
                      return (
                        <div key={idx} className="text-xs">
                          <div className="flex items-center justify-between text-slate-300 mb-1">
                            <span className="font-medium">{b.name}</span>
                            <span className="text-[11px] text-slate-400">
                              {formatCurrency(b.spent)} / {formatCurrency(b.limit)} ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              style={{ width: `${Math.min(100, pct)}%` }}
                              className={`h-full rounded-full ${
                                pct > 90 ? 'bg-rose-500' : pct > 75 ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Goals */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-amber-400" />
                    Active Sinking Funds & Savings Goals
                  </h4>
                  <div className="space-y-2">
                    {userDetail.goals?.map((g: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800/80 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-white">{g.title}</p>
                          <p className="text-[10px] text-slate-400">
                            {formatCurrency(g.currentAmount)} saved of {formatCurrency(g.targetAmount)} ({g.percentage}%)
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {g.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* User Recent Transactions */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                    Recent Account Transactions
                  </h4>
                  <div className="divide-y divide-slate-800/80 max-h-48 overflow-y-auto">
                    {userDetail.transactions?.map((tx: any) => (
                      <div key={tx.id} className="py-2 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-medium text-slate-200">{tx.merchant}</p>
                          <p className="text-[10px] text-slate-500">
                            {tx.category} • {tx.method} • {new Date(tx.date).toLocaleDateString()}
                          </p>
                        </div>
                        <span className={`font-bold ${tx.amount > 0 ? 'text-emerald-400' : 'text-slate-300'}`}>
                          {tx.amount > 0 ? '+' : ''}{formatCurrency(tx.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
