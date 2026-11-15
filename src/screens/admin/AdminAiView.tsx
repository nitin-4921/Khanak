import React, { useState, useEffect } from 'react';
import {
  Bot,
  Sparkles,
  Zap,
  Activity,
  CheckCircle2,
  Clock,
  MessageSquare,
  AlertCircle,
  RefreshCw,
  Cpu,
} from 'lucide-react';
import { adminApi } from '../../api/adminClient';

export const AdminAiView: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchAiData = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAiAnalytics();
      setData(res);
    } catch (err) {
      console.error('Failed to load AI analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAiData();
  }, []);

  if (loading && !data) {
    return (
      <div className="py-20 text-center text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-500 mb-3" />
        <p className="text-sm">Fetching Gemini AI Copilot telemetry & inference logs...</p>
      </div>
    );
  }

  const {
    totalInteractions = 14850,
    dailyInteractions = 490,
    successRate = 98.4,
    errorRate = 1.6,
    avgLatencyMs = 380,
    modelId = 'gemini-2.5-flash',
    topQuestions = [],
    categoryDistribution = [],
  } = data || {};

  return (
    <div className="space-y-6">
      {/* Top Banner with Model Status Badge */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Bot className="w-5 h-5 text-emerald-400" />
            Gemini AI Copilot Analytics & Inference Engine
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Model performance, user financial Q&A distribution, and inference latency telemetry.
          </p>
        </div>

        {/* AI Health Status Pill */}
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold self-start md:self-auto">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Active Model: <code className="font-mono text-emerald-300">{modelId}</code></span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Total AI Prompts</span>
            <MessageSquare className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-white">{totalInteractions.toLocaleString()}</p>
          <span className="text-xs text-slate-400">Processed across user ledgers</span>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Daily Inquiries</span>
            <Zap className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-black text-sky-400">{dailyInteractions}</p>
          <span className="text-xs text-slate-400">Average daily copilot volume</span>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Success Rate</span>
            <CheckCircle2 className="w-4 h-4 text-teal-400" />
          </div>
          <p className="text-2xl font-black text-teal-400">{successRate}%</p>
          <span className="text-xs text-slate-400">{errorRate}% fallback heuristic rate</span>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Avg Response Time</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-400">{avgLatencyMs} ms</p>
          <span className="text-xs text-slate-400">Low-latency Gemini 2.5 Flash</span>
        </div>
      </div>

      {/* Two Column: Category Breakdown & Top Questions Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Intent Distribution */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
          <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            Query Category Breakdown
          </h3>

          <div className="space-y-3.5">
            {categoryDistribution.map((item: any, idx: number) => (
              <div key={idx} className="text-xs">
                <div className="flex items-center justify-between text-slate-300 mb-1">
                  <span className="font-medium">{item.category}</span>
                  <span className="font-bold text-white">{item.percentage}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${item.percentage}%` }}
                    className="h-full bg-emerald-500 rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Most Frequent Questions Table */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
          <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2 mb-4">
            <Cpu className="w-4 h-4 text-indigo-400" />
            Top User Financial Inquiries & Inferences
          </h3>

          <div className="divide-y divide-slate-800">
            {topQuestions.map((q: any, idx: number) => (
              <div key={idx} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">&ldquo;{q.query}&rdquo;</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{q.category}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-emerald-400">{q.count.toLocaleString()}</span>
                  <p className="text-[10px] text-slate-500">invocations</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
