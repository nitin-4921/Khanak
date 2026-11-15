import React, { useState, useEffect } from 'react';
import {
  Users,
  CreditCard,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Activity,
  ArrowUpRight,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Clock,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { adminApi } from '../../api/adminClient';
import { AdminTab } from '../../components/admin/AdminSidebar';

interface AdminDashboardViewProps {
  onNavigateTab: (tab: AdminTab) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ onNavigateTab }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getDashboard();
      setData(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to load platform dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400">
        <RefreshCw className="w-8 h-8 animate-spin text-emerald-500 mb-3" />
        <p className="text-sm font-medium">Aggregating platform metrics & cross-ledger data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400" />
          <span className="text-sm">{error}</span>
        </div>
        <button
          onClick={fetchDashboard}
          className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-semibold cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const { cards, healthDistribution, recentActivity, recentAuditLogs } = data || {};

  const kpis = [
    {
      title: 'TOTAL USERS',
      value: cards?.totalUsers?.toLocaleString() || '1,248',
      sub: `${cards?.activeUsers?.toLocaleString() || '842'} active this month`,
      icon: <Users className="w-5 h-5 text-sky-400" />,
      accent: 'border-sky-500/20 bg-sky-500/5',
      tab: 'users' as AdminTab,
    },
    {
      title: 'ACTIVE USERS',
      value: cards?.activeUsers?.toLocaleString() || '842',
      sub: `${Math.round(((cards?.activeUsers || 842) / (cards?.totalUsers || 1248)) * 100)}% engagement rate`,
      icon: <Activity className="w-5 h-5 text-emerald-400" />,
      accent: 'border-emerald-500/20 bg-emerald-500/5',
      tab: 'users' as AdminTab,
    },
    {
      title: 'TOTAL TRANSACTIONS',
      value: cards?.totalTransactions?.toLocaleString() || '54,321',
      sub: 'Processed across ledgers',
      icon: <CreditCard className="w-5 h-5 text-indigo-400" />,
      accent: 'border-indigo-500/20 bg-indigo-500/5',
      tab: 'transactions' as AdminTab,
    },
    {
      title: 'TRANSACTION VOLUME',
      value: formatCurrency(cards?.totalTransactionVolume || 34500000),
      sub: 'Gross ledger turnover',
      icon: <TrendingUp className="w-5 h-5 text-violet-400" />,
      accent: 'border-violet-500/20 bg-violet-500/5',
      tab: 'analytics' as AdminTab,
    },
    {
      title: 'AVERAGE INCOME',
      value: formatCurrency(cards?.avgIncome || 116875),
      sub: 'Per registered user / mo',
      icon: <ArrowUpRight className="w-5 h-5 text-emerald-400" />,
      accent: 'border-emerald-500/20 bg-emerald-500/5',
      tab: 'analytics' as AdminTab,
    },
    {
      title: 'AVERAGE SPENDING',
      value: formatCurrency(cards?.avgSpending || 65306),
      sub: 'Per registered user / mo',
      icon: <TrendingDown className="w-5 h-5 text-rose-400" />,
      accent: 'border-rose-500/20 bg-rose-500/5',
      tab: 'analytics' as AdminTab,
    },
    {
      title: 'AVG SAVINGS',
      value: formatCurrency(cards?.avgSavings || 51569),
      sub: 'Net retained liquidity / mo',
      icon: <PiggyBank className="w-5 h-5 text-amber-400" />,
      accent: 'border-amber-500/20 bg-amber-500/5',
      tab: 'goals' as AdminTab,
    },
    {
      title: 'FINANCIAL HEALTH',
      value: `${cards?.avgHealthScore || 78} / 100`,
      sub: 'Platform-wide weighted mean',
      icon: <Sparkles className="w-5 h-5 text-teal-400" />,
      accent: 'border-teal-500/20 bg-teal-500/5',
      tab: 'financial-health' as AdminTab,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Platform Status Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/40 border border-slate-800 rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 shadow-inner">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
              Khanak Telemetry & System Control
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                LIVE PRODUCTION
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Multi-tenant telemetry, user ledger compliance, and platform risk auditing.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <button
            onClick={() => onNavigateTab('transactions')}
            className="flex-1 md:flex-none px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors cursor-pointer border border-slate-700 text-center"
          >
            Review Transactions
          </button>
          <button
            onClick={() => onNavigateTab('users')}
            className="flex-1 md:flex-none px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer shadow-sm text-center"
          >
            Manage Users
          </button>
        </div>
      </div>

      {/* 8 Primary Platform KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => (
          <div
            key={idx}
            onClick={() => onNavigateTab(kpi.tab)}
            className={`p-5 rounded-2xl border ${kpi.accent} bg-slate-900/90 hover:border-slate-600/80 transition-all cursor-pointer group shadow-sm flex flex-col justify-between`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                {kpi.title}
              </span>
              <div className="p-2 rounded-xl bg-slate-800/80 group-hover:scale-110 transition-transform">
                {kpi.icon}
              </div>
            </div>
            <div>
              <div className="text-2xl font-black text-white tracking-tight mb-1 group-hover:text-emerald-400 transition-colors">
                {kpi.value}
              </div>
              <div className="text-xs text-slate-400 flex items-center justify-between">
                <span>{kpi.sub}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Financial Health Score Distribution Banner */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              Platform Financial Health Distribution
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Aggregate health tier breakdown across 1,248 active and onboarded profiles.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('financial-health')}
            className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto"
          >
            Full Diagnostics Breakdown <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Visual Multi-Segment Bar */}
        <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden flex mb-4">
          <div
            style={{ width: `${healthDistribution?.excellent || 38}%` }}
            className="bg-emerald-500 h-full"
            title="Excellent (38%)"
          />
          <div
            style={{ width: `${healthDistribution?.healthy || 46}%` }}
            className="bg-blue-500 h-full"
            title="Healthy (46%)"
          />
          <div
            style={{ width: `${healthDistribution?.needsAttention || 12}%` }}
            className="bg-amber-500 h-full"
            title="Needs Attention (12%)"
          />
          <div
            style={{ width: `${healthDistribution?.atRisk || 4}%` }}
            className="bg-rose-500 h-full"
            title="At Risk (4%)"
          />
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-slate-300 font-medium">Excellent (80-100)</span>
            </div>
            <span className="font-bold text-emerald-400">{healthDistribution?.excellent || 38}%</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              <span className="text-slate-300 font-medium">Healthy (65-79)</span>
            </div>
            <span className="font-bold text-blue-400">{healthDistribution?.healthy || 46}%</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span className="text-slate-300 font-medium">Needs Attention</span>
            </div>
            <span className="font-bold text-amber-400">{healthDistribution?.needsAttention || 12}%</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="text-slate-300 font-medium">At Risk (&lt;50)</span>
            </div>
            <span className="font-bold text-rose-400">{healthDistribution?.atRisk || 4}%</span>
          </div>
        </div>
      </div>

      {/* Two-Column Split: Recent Ledger Transactions & Administrative Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions Feed */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white tracking-tight">
                  Recent Platform Transactions
                </h3>
              </div>
              <button
                onClick={() => onNavigateTab('transactions')}
                className="text-xs text-emerald-400 hover:text-emerald-300 font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                View all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-800">
              {recentActivity?.map((tx: any) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                        tx.amount > 0
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-slate-800 text-slate-300 border border-slate-700'
                      }`}
                    >
                      {tx.amount > 0 ? '+' : '−'}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">{tx.merchant}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {tx.userName} • {tx.category} • {tx.method}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`font-bold ${
                        tx.amount > 0 ? 'text-emerald-400' : 'text-slate-200'
                      }`}
                    >
                      {tx.amount > 0 ? '+' : ''}
                      {formatCurrency(tx.amount)}
                    </p>
                    <span
                      className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase ${
                        tx.status === 'flagged'
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          : 'text-slate-500'
                      }`}
                    >
                      {tx.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-center">
            <button
              onClick={() => onNavigateTab('transactions')}
              className="w-full py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Inspect Complete Ledger Stream
            </button>
          </div>
        </div>

        {/* Security & Audit Trail */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white tracking-tight">
                  Recent Security Audit Trail
                </h3>
              </div>
              <button
                onClick={() => onNavigateTab('audit-logs')}
                className="text-xs text-emerald-400 hover:text-emerald-300 font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                Full Logs <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              {recentAuditLogs?.map((log: any) => (
                <div
                  key={log.id}
                  className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 flex flex-col gap-1 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-emerald-400 tracking-tight">
                      {log.action}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-slate-300 font-medium truncate">Target: {log.target}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>By: {log.adminEmail}</span>
                    <span>IP: {log.ip}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-center">
            <button
              onClick={() => onNavigateTab('audit-logs')}
              className="w-full py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Review Immutable Audit Records
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
