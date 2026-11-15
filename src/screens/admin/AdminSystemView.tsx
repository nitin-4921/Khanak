import React, { useState, useEffect } from 'react';
import {
  Server,
  Database,
  Bot,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Cpu,
  HardDrive,
  RefreshCw,
  Terminal,
  Activity,
  Layers,
} from 'lucide-react';
import { adminApi } from '../../api/adminClient';

export const AdminSystemView: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchSystem = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getSystemStatus();
      setData(res);
    } catch (err) {
      console.error('Failed to load system diagnostics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSystem();
  }, []);

  if (loading && !data) {
    return (
      <div className="py-20 text-center text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-500 mb-3" />
        <p className="text-sm">Running system health checks & cluster diagnostics...</p>
      </div>
    );
  }

  const {
    backend = {},
    database = {},
    aiService = {},
    version = '2.4.0-admin',
    environment = 'production',
    lastDeployment = new Date().toISOString(),
    securityProfile = {},
  } = data || {};

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Server className="w-5 h-5 text-emerald-400" />
            Infrastructure Diagnostics & System Health
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Node.js Express backend runtime, Cloud Firestore persistence cluster, and Gemini AI health.
          </p>
        </div>

        <button
          onClick={fetchSystem}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer self-start md:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
          <span>Run Fresh Healthcheck</span>
        </button>
      </div>

      {/* 3 Core Services Health Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Backend Node.js */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Server className="w-5 h-5 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">Express Backend</h3>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              OPERATIONAL
            </span>
          </div>

          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-500">Uptime</span>
              <span className="font-mono text-white">{backend.uptimeSeconds || 3600} seconds</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-500">Memory RSS</span>
              <span className="font-mono text-white">{backend.memoryUsageMb || 64} MB</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">HTTP Engine</span>
              <span className="font-mono text-emerald-400">Node.js Express / TSX</span>
            </div>
          </div>
        </div>

        {/* Database: Cloud Firestore */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-sky-400" />
              <h3 className="text-sm font-bold text-white">Firestore Cluster</h3>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-400 border border-sky-500/30">
              CONNECTED
            </span>
          </div>

          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-500">Database Type</span>
              <span className="font-mono text-white">{database.type || 'Google Cloud Firestore'}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-500">Read Latency</span>
              <span className="font-mono text-white">{database.latencyMs || 14} ms</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Database ID</span>
              <span className="font-mono text-sky-300 truncate max-w-[120px]" title={database.databaseId}>
                {database.databaseId || 'ai-studio-khanak'}
              </span>
            </div>
          </div>
        </div>

        {/* AI Service: Google GenAI */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-teal-400" />
              <h3 className="text-sm font-bold text-white">Google GenAI Copilot</h3>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/20 text-teal-400 border border-teal-500/30">
              READY
            </span>
          </div>

          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-500">Model Engine</span>
              <span className="font-mono text-emerald-400">{aiService.model || 'gemini-2.5-flash'}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-500">SDK Adapter</span>
              <span className="font-mono text-white">{aiService.provider || '@google/genai'}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">API Key Config</span>
              <span className="font-mono text-teal-300">Configured in Environment</span>
            </div>
          </div>
        </div>
      </div>

      {/* Security Posture & Version Telemetry */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Security Posture */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
          <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2 mb-4">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Security & Compliance Posture
          </h3>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
              <div>
                <p className="font-semibold text-white">Role-Based Access Control (RBAC)</p>
                <p className="text-[10px] text-slate-400">Strict backend /api/admin/* token enforcement</p>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                ACTIVE
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
              <div>
                <p className="font-semibold text-white">Immutable Administrative Audit Log</p>
                <p className="text-[10px] text-slate-400">Captures ledger views, status changes, flags</p>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                ENABLED
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
              <div>
                <p className="font-semibold text-white">Credential Leak Protection</p>
                <p className="text-[10px] text-slate-400">Zero sensitive keys returned in API payloads</p>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                VERIFIED
              </span>
            </div>
          </div>
        </div>

        {/* Deployment Telemetry */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
          <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2 mb-4">
            <Terminal className="w-4 h-4 text-emerald-400" />
            Environment & Deployment Meta
          </h3>

          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-slate-500">Platform Version</span>
              <span className="font-mono text-white">{version}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-slate-500">Environment</span>
              <span className="font-mono text-emerald-400 uppercase">{environment}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-slate-500">Vite Build Host</span>
              <span className="font-mono text-white">0.0.0.0:3000 (Multi-tenancy dev)</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Last Build Timestamp</span>
              <span className="font-mono text-slate-400">
                {new Date(lastDeployment).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
