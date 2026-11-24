"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  Mail,
  Ban,
  ArrowUpRight,
  RefreshCw,
  FolderKanban,
  FileText,
  LifeBuoy,
  Activity,
  CheckCircle2,
  Clock,
  Send,
  ExternalLink,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { format } from "date-fns";

interface AdminStats {
  totalUsers: number;
  verifiedUsers: number;
  suspendedUsers: number;
  totalProjects: number;
  totalEmails: number;
  emailsDelivered: number;
  emailsBounced: number;
  emailsFailed: number;
  emailsQueued: number;
  emailsSent: number;
  totalForms: number;
  activeForms: number;
  totalFormViews: number;
  totalFormSubmissions: number;
  suppressedAddresses: number;
  totalDomains: number;
  openTickets: number;
  activityChart: Array<{
    date: string;
    emails: number;
    users: number;
    submissions: number;
  }>;
  recentUsers: Array<{
    id: string;
    name: string | null;
    email: string;
    plan: string;
    role: string;
    createdAt: string;
  }>;
  recentTickets: Array<{
    id: string;
    subject: string;
    status: string;
    createdAt: string;
  }>;
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartMetric, setChartMetric] = useState<"emails" | "users" | "submissions">("emails");
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  const fetchStats = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("mf_access_token");
      const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const res = await fetch(`${API}/v1/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && data.data) {
        setStats(data.data);
        setLastRefreshed(new Date());
      }
    } catch (e) {
      console.error("Failed to load admin stats:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const deliveryRate =
    stats && stats.totalEmails > 0
      ? Math.round(((stats.emailsDelivered || stats.emailsSent) / stats.totalEmails) * 100)
      : 100;

  return (
    <div className="max-w-7xl mx-auto w-full space-y-7 pb-10">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight text-gray-900">Platform Overview</h1>
            <span className="px-2 py-0.5 text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/60 rounded-full">
              Live Production
            </span>
          </div>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Global metrics, activity trends, and platform operational health.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-xs text-gray-400 hidden md:block">
            Updated {format(lastRefreshed, "h:mm:ss a")}
          </div>
          <button
            onClick={fetchStats}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-gray-300 shadow-2xs transition-all disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? "animate-spin text-indigo-600" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* System Health Strip */}
      <div className="p-3.5 bg-white border border-gray-200/90 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold text-gray-800">Core Services Operational</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-50 rounded-lg border border-gray-100">
            <CheckCircle2 size={13} className="text-emerald-500" />
            <span className="font-medium">PostgreSQL DB</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-50 rounded-lg border border-gray-100">
            <CheckCircle2 size={13} className="text-emerald-500" />
            <span className="font-medium">Redis Cluster</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-50 rounded-lg border border-gray-100">
            <CheckCircle2 size={13} className="text-emerald-500" />
            <span className="font-medium">Mail Worker</span>
          </div>
          <Link
            href="/admin/system"
            className="flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800 ml-1 hover:underline"
          >
            <span>Diagnostics</span>
            <ExternalLink size={12} />
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Total Users */}
        <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-2xs relative overflow-hidden group hover:border-gray-300 transition-all">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Users</span>
            <Users size={16} className="text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-gray-900">
            {loading ? "..." : (stats?.totalUsers ?? 0).toLocaleString()}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-gray-500">
            <span className="text-emerald-600 font-semibold">{stats?.verifiedUsers ?? 0} verified</span>
            <span>&bull;</span>
            <span className="text-rose-500 font-semibold">{stats?.suspendedUsers ?? 0} suspended</span>
          </div>
        </div>

        {/* Total Projects */}
        <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-2xs relative overflow-hidden group hover:border-gray-300 transition-all">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Projects / Teams</span>
            <FolderKanban size={16} className="text-blue-600" />
          </div>
          <div className="text-2xl font-black text-gray-900">
            {loading ? "..." : (stats?.totalProjects ?? 0).toLocaleString()}
          </div>
          <div className="mt-2 text-[11px] text-gray-500">
            {stats?.totalDomains ?? 0} custom domains attached
          </div>
        </div>

        {/* Total Emails */}
        <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-2xs relative overflow-hidden group hover:border-gray-300 transition-all">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Emails Processed</span>
            <Mail size={16} className="text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-gray-900">
            {loading ? "..." : (stats?.totalEmails ?? 0).toLocaleString()}
          </div>
          <div className="mt-2 text-[11px] text-emerald-600 font-semibold">
            {deliveryRate}% estimated delivery rate
          </div>
        </div>

        {/* Forms & Submissions */}
        <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-2xs relative overflow-hidden group hover:border-gray-300 transition-all">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Forms</span>
            <FileText size={16} className="text-violet-600" />
          </div>
          <div className="text-2xl font-black text-gray-900">
            {loading ? "..." : (stats?.totalForms ?? 0).toLocaleString()}
          </div>
          <div className="mt-2 text-[11px] text-violet-600 font-semibold">
            {(stats?.totalFormSubmissions ?? 0).toLocaleString()} submissions
          </div>
        </div>

        {/* Support Tickets */}
        <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-2xs relative overflow-hidden group hover:border-gray-300 transition-all">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Support Tickets</span>
            <LifeBuoy size={16} className="text-amber-600" />
          </div>
          <div className="text-2xl font-black text-gray-900">
            {loading ? "..." : (stats?.openTickets ?? 0).toLocaleString()}
          </div>
          <div className="mt-2 text-[11px] text-amber-600 font-semibold">
            {(stats?.openTickets ?? 0) > 0 ? "Awaiting admin reply" : "All caught up"}
          </div>
        </div>

        {/* Global Suppressions */}
        <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-2xs relative overflow-hidden group hover:border-gray-300 transition-all">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Suppressions</span>
            <Ban size={16} className="text-rose-600" />
          </div>
          <div className="text-2xl font-black text-gray-900">
            {loading ? "..." : (stats?.suppressedAddresses ?? 0).toLocaleString()}
          </div>
          <div className="mt-2 text-[11px] text-gray-500">
            Bounced & spam blocklist
          </div>
        </div>
      </div>

      {/* 30-Day Activity Chart */}
      <div className="p-6 bg-white border border-gray-200 rounded-2xl shadow-2xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-bold text-gray-900 text-base">30-Day Platform Activity</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Daily volume trend across the platform.
            </p>
          </div>

          {/* Metric Selector Pills */}
          <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl">
            <button
              onClick={() => setChartMetric("emails")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                chartMetric === "emails"
                  ? "bg-white text-gray-900 shadow-2xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              Emails ({stats?.totalEmails ?? 0})
            </button>
            <button
              onClick={() => setChartMetric("users")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                chartMetric === "users"
                  ? "bg-white text-gray-900 shadow-2xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              New Users ({stats?.totalUsers ?? 0})
            </button>
            <button
              onClick={() => setChartMetric("submissions")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                chartMetric === "submissions"
                  ? "bg-white text-gray-900 shadow-2xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              Submissions ({stats?.totalFormSubmissions ?? 0})
            </button>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats?.activityChart || []}>
              <defs>
                <linearGradient id="metricGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={chartMetric === "emails" ? "#10b981" : chartMetric === "users" ? "#6366f1" : "#8b5cf6"}
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="95%"
                    stopColor={chartMetric === "emails" ? "#10b981" : chartMetric === "users" ? "#6366f1" : "#8b5cf6"}
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#9CA3AF", fontSize: 11 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#9CA3AF", fontSize: 11 }}
                dx={-8}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderRadius: "12px",
                  border: "1px solid #E5E7EB",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey={chartMetric}
                stroke={chartMetric === "emails" ? "#10b981" : chartMetric === "users" ? "#6366f1" : "#8b5cf6"}
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#metricGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2-Column Split: Recent Users & Recent Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registrations */}
        <div className="p-5 bg-white border border-gray-200 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-bold text-gray-900 text-sm">Recent User Registrations</h4>
              <p className="text-xs text-gray-500 mt-0.5">Latest signups on Qwik Mailer</p>
            </div>
            <Link
              href="/admin/users"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 hover:underline"
            >
              View all <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="divide-y divide-gray-100">
            {(!stats?.recentUsers || stats.recentUsers.length === 0) ? (
              <div className="py-6 text-center text-xs text-gray-400">No recent users found.</div>
            ) : (
              stats.recentUsers.map((u) => (
                <div key={u.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{u.name || "Unnamed User"}</p>
                    <p className="text-gray-500 truncate">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-gray-100 text-gray-700 capitalize">
                      {u.plan}
                    </span>
                    <span className="text-[11px] text-gray-400">
                      {format(new Date(u.createdAt), "MMM d")}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Support Inquiries */}
        <div className="p-5 bg-white border border-gray-200 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-bold text-gray-900 text-sm">Open Support Inquiries</h4>
              <p className="text-xs text-gray-500 mt-0.5">Tickets needing admin response</p>
            </div>
            <Link
              href="/admin/support"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 hover:underline"
            >
              View all <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="divide-y divide-gray-100">
            {(!stats?.recentTickets || stats.recentTickets.length === 0) ? (
              <div className="py-8 text-center text-xs text-gray-400">
                <CheckCircle2 size={24} className="mx-auto text-emerald-500 mb-1.5" />
                No pending support tickets!
              </div>
            ) : (
              stats.recentTickets.map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{t.subject}</p>
                    <p className="text-[11px] text-gray-400 flex items-center gap-1 mt-0.5">
                      <Clock size={11} />
                      {format(new Date(t.createdAt), "MMM d, h:mm a")}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold rounded-full capitalize shrink-0 ${
                      t.status === "open"
                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                        : "bg-blue-50 text-blue-700 border border-blue-200"
                    }`}
                  >
                    {t.status.replace("_", " ")}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Admin Actions */}
      <div className="p-5 bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl text-white shadow-md">
        <h4 className="font-bold text-sm mb-3 text-gray-200">Admin Quick Access</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <Link
            href="/admin/forms"
            className="p-3 bg-white/10 hover:bg-white/15 rounded-xl transition-all border border-white/10 flex items-center gap-2.5 font-medium"
          >
            <FileText size={16} className="text-violet-400 shrink-0" />
            <span>Manage Forms</span>
          </Link>
          <Link
            href="/admin/projects"
            className="p-3 bg-white/10 hover:bg-white/15 rounded-xl transition-all border border-white/10 flex items-center gap-2.5 font-medium"
          >
            <FolderKanban size={16} className="text-blue-400 shrink-0" />
            <span>Manage Projects</span>
          </Link>
          <Link
            href="/admin/logs"
            className="p-3 bg-white/10 hover:bg-white/15 rounded-xl transition-all border border-white/10 flex items-center gap-2.5 font-medium"
          >
            <Send size={16} className="text-emerald-400 shrink-0" />
            <span>Email Logs</span>
          </Link>
          <Link
            href="/admin/system"
            className="p-3 bg-white/10 hover:bg-white/15 rounded-xl transition-all border border-white/10 flex items-center gap-2.5 font-medium"
          >
            <Activity size={16} className="text-rose-400 shrink-0" />
            <span>System Health</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
