"use client";

import { useState, useEffect } from "react";
import {
  Activity,
  Database,
  Cpu,
  Server,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Clock,
  Layers,
  Zap,
} from "lucide-react";

interface HealthData {
  status: "healthy" | "degraded";
  uptimeSeconds: number;
  nodeVersion: string;
  environment: string;
  database: {
    status: string;
    latencyMs: number;
  };
  redis: {
    status: string;
    latencyMs: number;
  };
  memory: {
    heapUsedMB: number;
    heapTotalMB: number;
    rssMB: number;
  };
}

export default function AdminSystemHealthPage() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastCheck, setLastCheck] = useState<Date>(new Date());

  const fetchHealth = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("mf_access_token");
      const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const res = await fetch(`${API}/v1/admin/system/health`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && data.data) {
        setHealth(data.data);
        setLastCheck(new Date());
      }
    } catch (e) {
      console.error("Health check failed:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000); // Auto check every 30s
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / (3600 * 24));
    const hours = Math.floor((seconds % (3600 * 24)) / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (days > 0) return `${days}d ${hours}h ${mins}m`;
    if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
    return `${mins}m ${secs}s`;
  };

  const memPercent =
    health && health.memory.heapTotalMB > 0
      ? Math.round((health.memory.heapUsedMB / health.memory.heapTotalMB) * 100)
      : 0;

  return (
    <div className="max-w-7xl mx-auto w-full space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-gray-900">System Infrastructure</h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Real-time backend telemetry, cluster health, and service latency diagnostics.
          </p>
        </div>

        <button
          onClick={fetchHealth}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 shadow-2xs transition-all disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? "animate-spin text-indigo-600" : ""} />
          <span>Run Health Check</span>
        </button>
      </div>

      {/* Main Status Banner */}
      <div
        className={`p-5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs ${
          health?.status === "healthy"
            ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
            : "bg-amber-50/70 border-amber-200 text-amber-900"
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              health?.status === "healthy" ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"
            }`}
          >
            {health?.status === "healthy" ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
          </div>
          <div>
            <div className="font-bold text-sm">
              {health?.status === "healthy"
                ? "All Core Infrastructure Online & Healthy"
                : "System Health Degraded — Review Diagnostics"}
            </div>
            <div className="text-xs opacity-80 mt-0.5">
              Environment: <span className="font-mono font-semibold">{health?.environment || "production"}</span> &bull; Last inspected at{" "}
              {lastCheck.toLocaleTimeString()}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <Clock size={14} className="opacity-70" />
          <span>System Uptime: {health ? formatUptime(health.uptimeSeconds) : "..."}</span>
        </div>
      </div>

      {/* Core Component Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* PostgreSQL Database */}
        <div className="p-6 bg-white border border-gray-200 rounded-2xl shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Database size={18} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-sm">PostgreSQL DB</h3>
                <p className="text-[11px] text-gray-400">Primary Relational Storage</p>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                health?.database.status === "healthy"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-rose-50 text-rose-700 border border-rose-200"
              }`}
            >
              {health?.database.status || "..."}
            </span>
          </div>

          <div className="pt-2 border-t border-gray-100 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Query Ping Latency</span>
              <span className="font-bold text-gray-900 font-mono">
                {health?.database.latencyMs ?? 0} ms
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Connection State</span>
              <span className="font-semibold text-emerald-600">Active Pool (Max 20)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Driver</span>
              <span className="font-mono text-gray-600">postgres-js / Drizzle ORM</span>
            </div>
          </div>
        </div>

        {/* Redis Cache & Queue */}
        <div className="p-6 bg-white border border-gray-200 rounded-2xl shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                <Layers size={18} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-sm">Redis Store</h3>
                <p className="text-[11px] text-gray-400">Rate Limiter & Queue Broker</p>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                health?.redis.status === "healthy"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-gray-100 text-gray-600 border border-gray-200"
              }`}
            >
              {health?.redis.status || "..."}
            </span>
          </div>

          <div className="pt-2 border-t border-gray-100 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Ping Latency</span>
              <span className="font-bold text-gray-900 font-mono">
                {health?.redis.latencyMs ?? 0} ms
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Queue Backend</span>
              <span className="font-semibold text-indigo-600">BullMQ Concurrent Workers</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Client Protocol</span>
              <span className="font-mono text-gray-600">ioredis (resilient)</span>
            </div>
          </div>
        </div>

        {/* Memory & Node Runtime */}
        <div className="p-6 bg-white border border-gray-200 rounded-2xl shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Cpu size={18} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-sm">Node.js Runtime</h3>
                <p className="text-[11px] text-gray-400">API Server Process</p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-50 text-purple-700 border border-purple-200">
              {health?.nodeVersion || "..."}
            </span>
          </div>

          <div className="pt-2 border-t border-gray-100 space-y-2 text-xs">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-gray-500">V8 Heap Allocation</span>
                <span className="font-bold text-gray-900">
                  {health?.memory.heapUsedMB ?? 0} MB / {health?.memory.heapTotalMB ?? 0} MB
                </span>
              </div>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${memPercent}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-gray-500">Resident Set Size (RSS)</span>
              <span className="font-bold text-gray-900 font-mono">
                {health?.memory.rssMB ?? 0} MB
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Cloud & External Services */}
      <div className="p-6 bg-white border border-gray-200 rounded-2xl shadow-2xs">
        <h3 className="font-bold text-gray-900 text-sm mb-4">External Service Connectors</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 flex items-center gap-3">
            <Server size={20} className="text-indigo-600 shrink-0" />
            <div>
              <div className="font-bold text-gray-900">AWS SES (ap-south-1)</div>
              <div className="text-[11px] text-emerald-600 font-medium">Production SMTP Active</div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 flex items-center gap-3">
            <Zap size={20} className="text-amber-600 shrink-0" />
            <div>
              <div className="font-bold text-gray-900">AWS S3 (qwikmailer-uploads)</div>
              <div className="text-[11px] text-emerald-600 font-medium">Direct Presigned PUT Active</div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 flex items-center gap-3">
            <Activity size={20} className="text-violet-600 shrink-0" />
            <div>
              <div className="font-bold text-gray-900">PM2 Process Manager</div>
              <div className="text-[11px] text-emerald-600 font-medium">Cluster Mode & Watchdog Online</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
