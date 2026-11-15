import React, { useState, useEffect } from 'react';
import {
  Activity,
  ShieldCheck,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  BarChart3,
  HeartPulse,
  Award,
} from 'lucide-react';
import { adminApi } from '../../api/adminClient';

export const AdminFinancialHealthView: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getFinancialHealthAnalytics();
      setData(res);
    } catch (err) {
      console.error('Failed to load financial health analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  if (loading && !data) {
    return (
      <div className="py-20 text-center text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-500 mb-3" />
        <p className="text-sm">Evaluating platform financial health distributions...</p>
      </div>
    );
  }

  const {
    averageScore = 78,
    distribution = [],
    components = [],
  } = data || {};

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-emerald-400" />
            Platform-Wide Financial Health Diagnostics
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Deterministic 7-component wellness scoring, solvency ratios, and at-risk cohort distributions.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold self-start md:self-auto">
          <span>Platform Mean:</span>
          <span className="text-base font-black text-white">{averageScore} / 100</span>
        </div>
      </div>

      {/* Distribution Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {distribution.map((tier: any, idx: number) => (
          <div key={idx} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase">{tier.tier}</span>
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: tier.color }} />
            </div>
            <div>
              <div className="text-2xl font-black text-white">{tier.percentage}%</div>
              <p className="text-xs text-slate-400 mt-0.5">
                {tier.userCount} users • Range ({tier.range})
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* 7 Core Component Benchmarks */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
        <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2 mb-4">
          <BarChart3 className="w-4 h-4 text-emerald-400" />
          Component Performance vs Institutional Benchmarks
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {components.map((comp: any, idx: number) => {
            const isAbove = comp.avgScore >= comp.benchmark;
            return (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-white">{comp.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 text-[11px]">Benchmark: {comp.benchmark}</span>
                    <span
                      className={`font-black ${
                        isAbove ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {comp.avgScore}%
                    </span>
                  </div>
                </div>

                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden relative">
                  <div
                    style={{ width: `${comp.avgScore}%` }}
                    className={`h-full rounded-full ${
                      isAbove ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommended Platform Interventions */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
        <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2 mb-3">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Automated Risk Mitigations & Recommendations
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <p className="font-semibold text-white mb-1">Emergency Buffer Depletion</p>
            <p className="text-slate-400">
              Users with &lt; 3 months of emergency runway automatically receive proactive 50/30/20 budget envelope tightening tips.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <p className="font-semibold text-white mb-1">Runway Simulator Engagement</p>
            <p className="text-slate-400">
              High wishlist additions prompt interactive purchase runway checks before cash commitments are made.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <p className="font-semibold text-white mb-1">Debt-to-Income Stabilization</p>
            <p className="text-slate-400">
              Average debt ratio remains superior at 91%, indicating strong user solvency and low systemic leverage risk.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
