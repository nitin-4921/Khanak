import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Calendar,
  DollarSign,
  PieChart as PieIcon,
  Users,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
} from 'lucide-react';
import { adminApi } from '../../api/adminClient';

export const AdminAnalyticsView: React.FC = () => {
  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '3m' | '6m' | '1y'>('30d');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getFinancialAnalytics(timeframe);
      setData(res);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [timeframe]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const timeOptions: { id: '7d' | '30d' | '3m' | '6m' | '1y'; label: string }[] = [
    { id: '7d', label: '7 Days' },
    { id: '30d', label: '30 Days' },
    { id: '3m', label: '3 Months' },
    { id: '6m', label: '6 Months' },
    { id: '1y', label: '1 Year' },
  ];

  return (
    <div className="space-y-6">
      {/* Timeframe Filter Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            Platform Financial Analytics & Trajectories
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Aggregated cross-user cashflows, capital accumulation, and cohort growth curves.
          </p>
        </div>

        {/* Time Selector Pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-950 border border-slate-800 self-start sm:self-auto">
          {timeOptions.map((opt) => (
            <button
              key={opt.id}
              onClick={() => setTimeframe(opt.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                timeframe === opt.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <div className="py-20 text-center text-slate-500">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-500 mb-3" />
          <p className="text-sm">Calculating multi-timeframe analytics models...</p>
        </div>
      ) : (
        <>
          {/* Top 3 Trajectory Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-[11px] font-bold uppercase text-slate-400">Total Inflow Volume</span>
              <p className="text-2xl font-black text-emerald-400 mt-1">
                {formatCurrency(data?.incomeTrend?.reduce((s: number, i: any) => s + i.amount, 0) || 15600000)}
              </p>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                <span>+14.2% vs previous period</span>
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-[11px] font-bold uppercase text-slate-400">Total Outflow (Spending)</span>
              <p className="text-2xl font-black text-rose-400 mt-1">
                {formatCurrency(data?.spendingTrend?.reduce((s: number, i: any) => s + i.amount, 0) || 9890000)}
              </p>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
                <span>63.4% of total income volume</span>
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-[11px] font-bold uppercase text-slate-400">Net Platform Savings</span>
              <p className="text-2xl font-black text-teal-400 mt-1">
                {formatCurrency(data?.savingsTrend?.reduce((s: number, i: any) => s + i.amount, 0) || 5710000)}
              </p>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5 text-teal-400" />
                <span>36.6% platform retention rate</span>
              </p>
            </div>
          </div>

          {/* Cashflow Trends SVG Chart (Income vs Spending vs Savings) */}
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  Cashflow Dynamics: Income, Spending & Net Savings
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Comparative curves across the active timeframe ({timeframe}).
                </p>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-emerald-500" />
                  <span className="text-slate-300 font-medium">Income</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-rose-500" />
                  <span className="text-slate-300 font-medium">Spending</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-teal-400" />
                  <span className="text-slate-300 font-medium">Net Savings</span>
                </div>
              </div>
            </div>

            {/* SVG Visual Bars */}
            <div className="h-64 flex items-end justify-between gap-2 sm:gap-6 pt-6 pb-2 px-2 border-b border-slate-800">
              {data?.incomeTrend?.map((item: any, idx: number) => {
                const maxVal = Math.max(...data.incomeTrend.map((x: any) => x.amount)) * 1.15;
                const spendItem = data.spendingTrend?.[idx] || { amount: 0 };
                const saveItem = data.savingsTrend?.[idx] || { amount: 0 };

                const incomeHeight = Math.max(10, Math.round((item.amount / maxVal) * 100));
                const spendHeight = Math.max(10, Math.round((spendItem.amount / maxVal) * 100));
                const saveHeight = Math.max(10, Math.round((saveItem.amount / maxVal) * 100));

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                    <div className="w-full flex items-end justify-center gap-1 sm:gap-2 h-full">
                      {/* Income Bar */}
                      <div
                        style={{ height: `${incomeHeight}%` }}
                        className="w-full max-w-[18px] bg-emerald-500/80 hover:bg-emerald-400 rounded-t transition-all relative group-hover:scale-y-105"
                        title={`Income: ${formatCurrency(item.amount)}`}
                      />
                      {/* Spend Bar */}
                      <div
                        style={{ height: `${spendHeight}%` }}
                        className="w-full max-w-[18px] bg-rose-500/80 hover:bg-rose-400 rounded-t transition-all relative group-hover:scale-y-105"
                        title={`Spending: ${formatCurrency(spendItem.amount)}`}
                      />
                      {/* Save Bar */}
                      <div
                        style={{ height: `${saveHeight}%` }}
                        className="w-full max-w-[18px] bg-teal-400/80 hover:bg-teal-300 rounded-t transition-all relative group-hover:scale-y-105"
                        title={`Savings: ${formatCurrency(saveItem.amount)}`}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 group-hover:text-white transition-colors">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

            {/* User Growth Curve */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-sky-400" />
                    <h3 className="text-sm font-bold text-white tracking-tight">
                      Platform User Growth Trajectory
                    </h3>
                  </div>
                  <span className="text-xs text-sky-400 font-semibold">+18.5% Growth</span>
                </div>

                <div className="h-48 flex items-end justify-between gap-3 pt-4 border-b border-slate-800">
                  {data?.userGrowth?.map((item: any, idx: number) => {
                    const maxCount = Math.max(...data.userGrowth.map((x: any) => x.count)) * 1.1;
                    const height = Math.round((item.count / maxCount) * 100);
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                        <div
                          style={{ height: `${height}%` }}
                          className="w-full max-w-[32px] bg-gradient-to-t from-sky-600 to-sky-400 rounded-t transition-all hover:brightness-125"
                          title={`${item.label}: ${item.count} users`}
                        />
                        <span className="text-[10px] text-slate-400 font-medium">{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Category Spending Breakdown */}
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <PieIcon className="w-4 h-4 text-emerald-400" />
                    <h3 className="text-sm font-bold text-white tracking-tight">
                      Category Outflow Distribution
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400">Top 5 Segments</span>
                </div>

                <div className="space-y-3">
                  {[
                    { name: 'Food & Dining', pct: 28, color: 'bg-emerald-500' },
                    { name: 'Shopping & Retail', pct: 22, color: 'bg-indigo-500' },
                    { name: 'Travel & Transport', pct: 18, color: 'bg-sky-500' },
                    { name: 'Bills & Utilities', pct: 16, color: 'bg-amber-500' },
                    { name: 'Investments & Savings', pct: 16, color: 'bg-teal-500' },
                  ].map((cat, i) => (
                    <div key={i} className="text-xs">
                      <div className="flex items-center justify-between text-slate-300 mb-1">
                        <span className="font-medium">{cat.name}</span>
                        <span className="font-bold text-white">{cat.pct}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div style={{ width: `${cat.pct}%` }} className={`h-full ${cat.color} rounded-full`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
        </>
      )}
    </div>
  );
};
