"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  BarChart2,
  Check,
  ClipboardList,
  Clock,
  Copy,
  Eye,
  FileText,
  FlaskConical,
  Key,
  Mail,
  MousePointerClick,
  Send,
  Users,
  Webhook,
  X,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Modal from "@/components/Modal";
import { formatIST } from "@/lib/dateUtils";
import { useSandbox } from "@/lib/sandboxContext";

type PeriodKey = "24h" | "7d" | "30d" | "90d";
type SeriesKey = "sent" | "delivered" | "opened" | "failed" | "bounced";
type ChartType = "area" | "bar";
type RecentFilter = "all" | "delivered" | "issues";

interface Stats {
  sent: number;
  delivered: number;
  failed?: number;
  bounced: number;
  complained?: number;
  opened: number;
  uniqueOpened?: number;
  clicked: number;
  clickRate?: number;
  deliveryRate: number;
  openRate: number;
  bounceRate: number;
  trends?: {
    sent: number;
    deliveryRate: number;
    openRate: number;
    bounceRate: number;
  };
}

interface MeInfo {
  name?: string;
  monthlyEmailCount?: number;
  planLimit?: number;
  extraEmailQuota?: number;
}

interface EmailLogItem {
  id: string;
  messageId?: string | null;
  fromEmail?: string;
  toEmail: string;
  subject: string;
  status: string;
  openCount?: number;
  clickCount?: number;
  bounceReason?: string | null;
  textBody?: string | null;
  createdAt: string;
  events?: Array<{
    id: string;
    type: string;
    occurredAt: string;
  }>;
}

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

const PERIOD_OPTIONS: Array<{ key: PeriodKey; label: string; days: number; title: string }> = [
  { key: "24h", label: "24h", days: 7, title: "Last 24 hours" },
  { key: "7d", label: "7d", days: 7, title: "Last 7 days" },
  { key: "30d", label: "30d", days: 30, title: "Last 30 days" },
  { key: "90d", label: "90d", days: 90, title: "Last 90 days" },
];

const SERIES_CONFIG: Array<{
  key: SeriesKey;
  label: string;
  color: string;
  gradientId?: string;
  dashed?: string;
}> = [
    { key: "sent", label: "Sent", color: "#111827", gradientId: "sentGrad" },
    { key: "delivered", label: "Delivered", color: "#10b981", gradientId: "deliveredGrad" },
    { key: "opened", label: "Opened", color: "#6366f1" },
    { key: "failed", label: "Failed", color: "#f59e0b", dashed: "3 3" },
    { key: "bounced", label: "Bounced", color: "#ef4444", dashed: "4 2" },
  ];

const STATUS_META: Record<string, { badge: string; dot: string }> = {
  delivered: { badge: "badge-success", dot: "bg-emerald-500" },
  bounced: { badge: "badge-danger", dot: "bg-rose-500" },
  failed: { badge: "badge-danger", dot: "bg-rose-500" },
  complained: { badge: "badge-danger", dot: "bg-rose-600" },
  queued: { badge: "badge-info", dot: "bg-sky-500" },
  sending: { badge: "badge-warning", dot: "bg-amber-500 animate-pulse" },
};

const QUICK_ACTIONS = [
  {
    label: "Senders",
    hint: "Verify domains",
    href: "/dashboard/senders",
    icon: Mail,
  },
  {
    label: "API Keys",
    hint: "Manage tokens",
    href: "/dashboard/api-keys",
    icon: Key,
  },
  {
    label: "Forms",
    hint: "Build & collect",
    href: "/dashboard/forms",
    icon: ClipboardList,
  },
  {
    label: "Templates",
    hint: "HTML layouts",
    href: "/dashboard/templates",
    icon: FileText,
  },
  {
    label: "Webhooks",
    hint: "Event streams",
    href: "/dashboard/webhooks",
    icon: Webhook,
  },
  {
    label: "Team",
    hint: "Access roles",
    href: "/dashboard/team",
    icon: Users,
  },
];

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;

  const sentItem = payload.find((p: any) => p.dataKey === "sent");
  const deliveredItem = payload.find((p: any) => p.dataKey === "delivered");
  const dayDelivery =
    sentItem?.value > 0 && deliveredItem
      ? Math.round((deliveredItem.value / sentItem.value) * 100)
      : null;

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-md px-3.5 py-2.5 text-xs min-w-[160px]">
      <div className="flex items-center justify-between gap-3 pb-1.5 mb-1.5 border-b border-gray-100">
        <span className="font-semibold text-gray-900">{label}</span>
        {dayDelivery !== null && (
          <span className="text-[11px] font-medium text-emerald-600 tabular-nums">
            {dayDelivery}% deliv.
          </span>
        )}
      </div>
      <div className="space-y-1">
        {payload.map((p: any) => (
          <div key={p.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-gray-600">
              <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
              {p.name}
            </span>
            <span className="font-semibold text-gray-900 tabular-nums">
              {Number(p.value || 0).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [period, setPeriod] = useState<PeriodKey>("30d");
  const [chartType, setChartType] = useState<ChartType>("area");
  const [stats, setStats] = useState<Stats | null>(null);
  const [daily, setDaily] = useState<any[]>([]);
  const [recent, setRecent] = useState<EmailLogItem[]>([]);
  const [activeJobs, setActiveJobs] = useState<any[]>([]);
  const [me, setMe] = useState<MeInfo | null>(null);

  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState("Overview");
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const [visibleSeries, setVisibleSeries] = useState<Record<SeriesKey, boolean>>({
    sent: true,
    delivered: true,
    opened: false,
    failed: true,
    bounced: true,
  });

  const [recentFilter, setRecentFilter] = useState<RecentFilter>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedEmail, setSelectedEmail] = useState<EmailLogItem | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  const { sandboxMode, sandboxToggling, toggleSandbox } = useSandbox();

  useEffect(() => {
    setGreeting(getTimeGreeting());
    try {
      const stored = localStorage.getItem("mf_user");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.name) setMe((prev) => prev ?? { name: parsed.name });
      }
    } catch {
      // ignore invalid storage
    }
  }, []);

  const loadDashboardData = useCallback(async (selectedPeriod: PeriodKey) => {
    const token = localStorage.getItem("mf_access_token");
    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
        const headers = { Authorization: `Bearer ${token}` };
        const periodMeta = PERIOD_OPTIONS.find((p) => p.key === selectedPeriod) ?? PERIOD_OPTIONS[2];

        const [statsRes, dailyRes, logsRes, meRes] = await Promise.all([
          fetch(`${API}/v1/analytics?period=${selectedPeriod}`, { headers }),
          fetch(`${API}/v1/analytics/daily?days=${periodMeta.days}`, { headers }),
          fetch(`${API}/v1/logs?page=1&limit=10`, { headers }),
          fetch(`${API}/v1/auth/me`, { headers }).catch(() => null),
        ]);

        if (statsRes.status === 401 || dailyRes.status === 401 || logsRes.status === 401) {
          localStorage.removeItem("mf_access_token");
          localStorage.removeItem("mf_user");
          window.location.href = "/login";
          return;
        }

        const [statsData, dailyData, logsData] = await Promise.all([
          statsRes.json(),
          dailyRes.json(),
          logsRes.json(),
        ]);

        if (statsData.success) setStats(statsData.data);
        if (logsData.success) setRecent(logsData.data.items || []);

        if (dailyData.success) {
          const dataMap = new Map<string, any>();
          dailyData.data.forEach((d: any) => {
            const dateStr = formatIST(d.date, false);
            dataMap.set(dateStr, d);
          });

          const formatted = [];
          for (let i = periodMeta.days - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = formatIST(d, false);
            if (dataMap.has(dateStr)) {
              formatted.push({ ...dataMap.get(dateStr), date: dateStr });
            } else {
              formatted.push({
                date: dateStr,
                sent: 0,
                delivered: 0,
                failed: 0,
                bounced: 0,
                opened: 0,
              });
            }
          }
          setDaily(formatted);
        }

        if (meRes && meRes.ok) {
          const meData = await meRes.json();
          if (meData.success) setMe(meData.data);
        }
      } catch (err) {
        console.error("Failed to load dashboard data:", err);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    loadDashboardData(period);
  }, [period, loadDashboardData]);

  // Poll for active jobs every 5 seconds
  useEffect(() => {
    async function fetchActiveJobs() {
      try {
        const token = localStorage.getItem("mf_access_token");
        if (!token) return;
        const res = await fetch(`${API}/v1/analytics/active-jobs`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (json.success) setActiveJobs(json.data);
      } catch {
        // silent poll
      }
    }

    fetchActiveJobs();
    const intervalId = setInterval(fetchActiveJobs, 5000);
    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!selectedEmail) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedEmail(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedEmail]);

  const handleInspectEmail = async (email: EmailLogItem) => {
    setSelectedEmail(email);
    setInspectLoading(true);
    try {
      const token = localStorage.getItem("mf_access_token");
      if (!token) return;
      const res = await fetch(`${API}/v1/logs/${email.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success && json.data) {
        setSelectedEmail(json.data);
      }
    } catch {
      // keep base summary
    } finally {
      setInspectLoading(false);
    }
  };

  const handleCopy = (text: string, id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
  };

  const toggleSeries = (key: SeriesKey) => {
    setVisibleSeries((prev) => {
      const activeCount = Object.values(prev).filter(Boolean).length;
      if (prev[key] && activeCount === 1) return prev;
      return { ...prev, [key]: !prev[key] };
    });
  };

  const firstName = useMemo(() => {
    const full = me?.name?.trim();
    if (!full) return "";
    return full.split(/\s+/)[0];
  }, [me?.name]);

  const sparkBars = useMemo(() => {
    const slice = daily.slice(-7);
    const max = Math.max(1, ...slice.map((d) => Number(d.sent || 0)));
    return slice.map((d) => ({
      date: d.date,
      sent: Number(d.sent || 0),
      heightPct: Number(d.sent || 0) > 0 ? Math.max(18, Math.round((Number(d.sent) / max) * 100)) : 8,
    }));
  }, [daily]);

  const chartSummary = useMemo(() => {
    const sentTotal = daily.reduce((sum, d) => sum + Number(d.sent || 0), 0);
    const deliveredTotal = daily.reduce((sum, d) => sum + Number(d.delivered || 0), 0);
    const peak = Math.max(0, ...daily.map((d) => Number(d.sent || 0)));
    return { sentTotal, deliveredTotal, peak };
  }, [daily]);

  const filteredRecent = useMemo(() => {
    const items = recent.filter((item) => {
      if (recentFilter === "delivered") return item.status === "delivered";
      if (recentFilter === "issues") {
        return ["bounced", "failed", "complained", "queued", "sending"].includes(item.status);
      }
      return true;
    });
    return items.slice(0, 5);
  }, [recent, recentFilter]);

  const maxVolume = useMemo(() => {
    if (!daily.length) return 0;
    return Math.max(
      ...daily.map((d) =>
        Math.max(
          visibleSeries.sent ? Number(d.sent || 0) : 0,
          visibleSeries.delivered ? Number(d.delivered || 0) : 0,
          visibleSeries.opened ? Number(d.opened || 0) : 0,
          visibleSeries.failed ? Number(d.failed || 0) : 0,
          visibleSeries.bounced ? Number(d.bounced || 0) : 0,
        ),
      ),
    );
  }, [daily, visibleSeries]);

  const yMax = Math.max(5, Math.ceil(maxVolume * 1.2));

  if (loading || !stats) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="skeleton h-10 w-64 rounded-md" />
          <div className="skeleton h-9 w-72 rounded-md" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton h-36 rounded-xl" />
          ))}
        </div>
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="skeleton h-96 rounded-xl lg:col-span-7" />
          <div className="skeleton h-96 rounded-xl lg:col-span-5" />
        </div>
      </div>
    );
  }

  const safeOpenRate = Math.min(100, Number(stats.openRate || 0));
  const uniqueOpensDisplay = stats.uniqueOpened ?? Math.min(stats.opened, stats.delivered);
  const totalQuota = (me?.planLimit ?? 0) + (me?.extraEmailQuota ?? 0);
  const monthlyUsed = me?.monthlyEmailCount ?? 0;
  const quotaPct = totalQuota > 0 ? Math.min(100, (monthlyUsed / totalQuota) * 100) : 0;
  const quotaBarPct =
    monthlyUsed > 0 && totalQuota > 0 ? Math.max(2, quotaPct) : 0;

  const activePeriodMeta = PERIOD_OPTIONS.find((p) => p.key === period) ?? PERIOD_OPTIONS[2];

  const deliveredPct =
    stats.sent > 0 ? Math.min(100, Math.round((stats.delivered / stats.sent) * 100)) : 0;
  const issueCount = Number(stats.bounced || 0) + Number(stats.failed || 0);
  const issuePct = stats.sent > 0 ? Math.min(100 - deliveredPct, Math.round((issueCount / stats.sent) * 100)) : 0;

  return (
    <div className="space-y-6 pb-4">
      {/* Canvas Header (Vercel / Linear Style) */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px_auto] xl:items-center gap-4 pt-1">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-gray-950 truncate">
              {greeting}
              {firstName ? `, ${firstName}` : ""}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border shrink-0 ${sandboxMode
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-white text-gray-600 border-gray-200"
                }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${sandboxMode ? "bg-amber-500" : "bg-emerald-500"
                  }`}
              />
              {sandboxMode ? "Sandbox" : "Live"}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1 truncate">
            {sandboxMode
              ? "Outbound traffic is routed to your Test Inbox."
              : `${stats.deliveryRate}% delivery rate across ${stats.sent.toLocaleString()} emails (${activePeriodMeta.title.toLowerCase()}).`}
          </p>
        </div>

        {/* Center: Clean Wide Quota Bar & Count Only (fixed track so siblings never shift) */}
        <div
          className="w-full xl:w-[360px] shrink-0"
          title={
            totalQuota > 0
              ? `${monthlyUsed.toLocaleString()} of ${totalQuota.toLocaleString()} monthly emails used (${quotaPct < 0.01 && monthlyUsed > 0 ? "<0.01" : quotaPct.toFixed(1)}%)`
              : `${monthlyUsed.toLocaleString()} emails sent this month`
          }
        >
          <div className="flex items-center justify-end text-xs mb-1.5">
            <span className="text-gray-700 font-semibold tabular-nums">
              {totalQuota > 0
                ? `${monthlyUsed.toLocaleString()} / ${totalQuota.toLocaleString()}`
                : `${monthlyUsed.toLocaleString()} sent`}
            </span>
          </div>
          <div className="w-full h-1.5 bg-gray-200/80 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${quotaPct > 90 ? "bg-rose-500" : "bg-gray-900"
                }`}
              style={{ width: `${quotaBarPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 xl:justify-self-end">
          {/* Segmented Period Selector */}
          <div className="inline-flex items-center p-0.5 bg-white border border-gray-200 rounded-lg shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setPeriod(opt.key)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${period === opt.key
                  ? "bg-gray-900 text-white"
                  : "text-gray-500 hover:text-gray-900"
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleSandbox}
            disabled={sandboxToggling}
            title={sandboxMode ? "Sandbox ON — click to switch to Live" : "Sandbox OFF — click to enable"}
            className={`inline-flex items-center justify-center gap-1.5 w-[112px] py-1.5 rounded-lg text-xs font-medium transition-colors border shadow-[0_1px_2px_rgba(0,0,0,0.02)] ${sandboxMode
              ? "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
              : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
              }`}
          >
            {sandboxToggling ? (
              <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <FlaskConical size={13} className={sandboxMode ? "text-amber-600" : "text-gray-400"} />
            )}
            <span>{sandboxMode ? "Sandbox ON" : "Sandbox OFF"}</span>
          </button>

          <Link
            href="/dashboard/inbox"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gray-950 text-white text-xs font-semibold hover:bg-gray-800 transition-colors shadow-sm"
          >
            <Send size={13} /> Send Email
          </Link>
        </div>
      </div>

      {/* 4 Precision KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Sent + Interactive 7d Mini Bars */}
        <Link
          href="/dashboard/logs"
          className="group bg-white border border-gray-200/90 hover:border-gray-300 rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-sm transition-all flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-gray-500">Total Sent</span>
              <span className="text-xs font-medium text-emerald-600 tabular-nums">
                {(stats.trends?.sent ?? 0) >= 0 ? "+" : ""}
                {stats.trends?.sent ?? 0}%
              </span>
            </div>
            <div className="text-[28px] font-semibold tracking-tight text-gray-950 tabular-nums leading-none">
              {stats.sent.toLocaleString()}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 flex items-end justify-between gap-2">
            <span className="text-[11px] text-gray-400 truncate">
              {hoveredBarIdx !== null && sparkBars[hoveredBarIdx]
                ? `${sparkBars[hoveredBarIdx].date}: ${sparkBars[hoveredBarIdx].sent} sent`
                : `${activePeriodMeta.title}`}
            </span>
            <div className="flex items-end gap-1 h-5 shrink-0">
              {sparkBars.map((b, idx) => (
                <div
                  key={b.date}
                  onMouseEnter={() => setHoveredBarIdx(idx)}
                  onMouseLeave={() => setHoveredBarIdx(null)}
                  className={`w-1.5 rounded-t-[2px] transition-all ${b.sent > 0
                    ? hoveredBarIdx === idx
                      ? "bg-gray-950"
                      : "bg-gray-400"
                    : "bg-gray-200"
                    }`}
                  style={{ height: `${b.heightPct}%` }}
                />
              ))}
            </div>
          </div>
        </Link>

        {/* Card 2: Delivery Rate + Segmented Ratio Bar */}
        <Link
          href="/dashboard/logs"
          className="group bg-white border border-gray-200/90 hover:border-gray-300 rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-sm transition-all flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-gray-500">Delivery Rate</span>
              <span
                className={`text-xs font-medium tabular-nums ${(stats.trends?.deliveryRate ?? 0) >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
              >
                {(stats.trends?.deliveryRate ?? 0) >= 0 ? "+" : ""}
                {stats.trends?.deliveryRate ?? 0}%
              </span>
            </div>
            <div className="text-[28px] font-semibold tracking-tight text-gray-950 tabular-nums leading-none">
              {stats.deliveryRate}%
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 space-y-1.5">
            <div className="flex justify-between text-[11px] text-gray-400 tabular-nums">
              <span>{stats.delivered.toLocaleString()} delivered</span>
              <span>{Number(stats.failed || 0).toLocaleString()} failed</span>
            </div>
            <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden flex">
              <div className="h-full bg-emerald-500" style={{ width: `${deliveredPct}%` }} />
              <div className="h-full bg-rose-400" style={{ width: `${issuePct}%` }} />
            </div>
          </div>
        </Link>

        {/* Card 3: Open Rate + Engagement */}
        <Link
          href="/dashboard/analytics"
          className="group bg-white border border-gray-200/90 hover:border-gray-300 rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-sm transition-all flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-gray-500">Open Rate</span>
              <span
                className={`text-xs font-medium tabular-nums ${(stats.trends?.openRate ?? 0) >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
              >
                {(stats.trends?.openRate ?? 0) >= 0 ? "+" : ""}
                {stats.trends?.openRate ?? 0}%
              </span>
            </div>
            <div className="text-[28px] font-semibold tracking-tight text-gray-950 tabular-nums leading-none">
              {safeOpenRate}%
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400 tabular-nums">
            <span>
              {uniqueOpensDisplay.toLocaleString()} unique · {stats.opened.toLocaleString()} opens
            </span>
            <span className="text-gray-600 font-medium">
              {stats.clickRate ?? 0}% CTR
            </span>
          </div>
        </Link>

        {/* Card 4: Bounce Rate */}
        <Link
          href="/dashboard/suppression"
          className="group bg-white border border-gray-200/90 hover:border-gray-300 rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-sm transition-all flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-gray-500">Bounce Rate</span>
              <span
                className={`text-xs font-medium tabular-nums ${(stats.trends?.bounceRate ?? 0) <= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
              >
                {(stats.trends?.bounceRate ?? 0) > 0 ? "+" : ""}
                {stats.trends?.bounceRate ?? 0}%
              </span>
            </div>
            <div className="text-[28px] font-semibold tracking-tight text-gray-950 tabular-nums leading-none">
              {stats.bounceRate}%
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] tabular-nums">
            <span className="text-gray-400">
              {stats.bounced.toLocaleString()} bounced · {Number(stats.complained || 0)} spam
            </span>
            <span
              className={`font-medium ${stats.bounceRate <= 2 ? "text-emerald-600" : "text-rose-600"
                }`}
            >
              {stats.bounceRate <= 2 ? "Healthy" : "Review"}
            </span>
          </div>
        </Link>
      </div>

      {/* Active Sending Queue (only shown when live jobs exist) */}
      {activeJobs.length > 0 && (
        <div
          className="bg-white border border-gray-200/90 rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
          style={{ borderLeft: "3px solid #111827" }}
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm text-gray-900 flex items-center gap-2">
              <Zap size={14} className="text-gray-700" /> Active Sending Queue
            </h3>
            <span className="text-xs text-gray-500">{activeJobs.length} running</span>
          </div>
          <div className="space-y-3">
            {activeJobs.map((job: any) => {
              const total = Number(job.total || 0);
              const delivered = Number(job.delivered || 0);
              const failed = Number(job.failed || 0);
              const pending = Number(job.pending || 0);
              const processed = delivered + failed;
              const percent = total > 0 ? Math.round((processed / total) * 100) : 0;

              return (
                <div key={job.batch_id || job.subject} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-medium text-gray-800">{job.subject || "Email Batch"}</span>
                    <span className="text-gray-500 tabular-nums">
                      {processed} / {total} ({percent}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${total > 0 ? (delivered / total) * 100 : 0}%` }}
                    />
                    <div
                      className="h-full bg-rose-500 transition-all duration-500"
                      style={{ width: `${total > 0 ? (failed / total) * 100 : 0}%` }}
                    />
                    {pending > 0 && (
                      <div
                        className="h-full bg-gray-400 opacity-50"
                        style={{ width: `${total > 0 ? (pending / total) * 100 : 0}%` }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Two-Column Workspace */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Email Volume Chart */}
        <div className="lg:col-span-7 bg-white border border-gray-200/90 rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div>
              <h3 className="font-semibold text-sm text-gray-900">Email Volume</h3>
              <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500 tabular-nums">
                <span>
                  <strong className="text-gray-900 font-semibold">
                    {chartSummary.sentTotal.toLocaleString()}
                  </strong>{" "}
                  sent
                </span>
                <span className="text-gray-300">·</span>
                <span>
                  <strong className="text-emerald-600 font-semibold">
                    {chartSummary.deliveredTotal.toLocaleString()}
                  </strong>{" "}
                  delivered
                </span>
                <span className="text-gray-300">·</span>
                <span>Peak {chartSummary.peak.toLocaleString()}/day</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Inline Series Toggles */}
              <div className="hidden sm:flex items-center gap-2.5">
                {SERIES_CONFIG.map((s) => {
                  const active = visibleSeries[s.key];
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => toggleSeries(s.key)}
                      className={`inline-flex items-center gap-1.5 text-xs transition-opacity ${active
                        ? "text-gray-700 font-medium"
                        : "text-gray-400 opacity-55 hover:opacity-100"
                        }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: active ? s.color : "#d1d5db" }}
                      />
                      {s.label}
                    </button>
                  );
                })}
              </div>

              {/* Area / Bar Switcher */}
              <div className="inline-flex items-center p-0.5 bg-gray-100 rounded-md border border-gray-200/70">
                <button
                  type="button"
                  title="Area chart"
                  onClick={() => setChartType("area")}
                  className={`p-1 rounded transition-colors ${chartType === "area"
                    ? "bg-white text-gray-900 shadow-2xs"
                    : "text-gray-400 hover:text-gray-700"
                    }`}
                >
                  <Activity size={13} />
                </button>
                <button
                  type="button"
                  title="Bar chart"
                  onClick={() => setChartType("bar")}
                  className={`p-1 rounded transition-colors ${chartType === "bar"
                    ? "bg-white text-gray-900 shadow-2xs"
                    : "text-gray-400 hover:text-gray-700"
                    }`}
                >
                  <BarChart2 size={13} />
                </button>
              </div>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={275}>
            {chartType === "area" ? (
              <AreaChart data={daily} margin={{ top: 8, right: 4, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="sentGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#111827" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="#111827" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="deliveredGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.16} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={20}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, yMax]}
                />
                <Tooltip content={<ChartTooltip />} />
                {SERIES_CONFIG.map(
                  (s) =>
                    visibleSeries[s.key] && (
                      <Area
                        key={s.key}
                        type="monotone"
                        dataKey={s.key}
                        name={s.label}
                        stroke={s.color}
                        strokeWidth={s.dashed ? 1.5 : 2}
                        strokeDasharray={s.dashed}
                        fill={s.gradientId ? `url(#${s.gradientId})` : "none"}
                        activeDot={{ r: 3.5, strokeWidth: 0 }}
                      />
                    ),
                )}
              </AreaChart>
            ) : (
              <BarChart data={daily} margin={{ top: 8, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={20}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, yMax]}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f9fafb" }} />
                {SERIES_CONFIG.map(
                  (s) =>
                    visibleSeries[s.key] && (
                      <Bar
                        key={s.key}
                        dataKey={s.key}
                        name={s.label}
                        fill={s.color}
                        radius={[3, 3, 0, 0]}
                        maxBarSize={24}
                      />
                    ),
                )}
              </BarChart>
            )}
          </ResponsiveContainer>

          <div className="mt-4 pt-3.5 border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="text-gray-400">{activePeriodMeta.title}</span>
            <Link
              href="/dashboard/analytics"
              className="text-gray-600 hover:text-gray-950 font-medium inline-flex items-center gap-1 transition-colors"
            >
              Detailed analytics <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>

        {/* Right: Quick Actions + Compact Quota Bar + Recent Emails */}
        <div className="lg:col-span-5 space-y-4">
          {/* Quick Actions */}
          <div className="bg-white border border-gray-200/90 rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <h3 className="font-semibold text-sm text-gray-900 mb-3">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_ACTIONS.map(({ label, hint, href, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  className="group flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-gray-50/70 border border-gray-200/80 hover:bg-white hover:border-gray-300 hover:shadow-2xs transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      size={15}
                      className="text-gray-500 group-hover:text-gray-900 transition-colors shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-gray-900 truncate">{label}</div>
                      <div className="text-[11px] text-gray-400 truncate">{hint}</div>
                    </div>
                  </div>
                  <ArrowUpRight
                    size={12}
                    className="text-gray-300 opacity-0 group-hover:opacity-100 group-hover:text-gray-600 transition-opacity shrink-0"
                  />
                </Link>
              ))}
            </div>
          </div>

          {/* Recent Emails */}
          <div className="bg-white border border-gray-200/90 rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-semibold text-sm text-gray-900">Recent Emails</h3>
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center text-[11px] bg-gray-100 rounded-md p-0.5">
                  {(
                    [
                      { key: "all", label: "All" },
                      { key: "delivered", label: "Delivered" },
                      { key: "issues", label: "Issues" },
                    ] as Array<{ key: RecentFilter; label: string }>
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setRecentFilter(tab.key)}
                      className={`px-2 py-0.5 rounded font-medium transition-colors ${recentFilter === tab.key
                        ? "bg-white text-gray-900 shadow-2xs"
                        : "text-gray-500 hover:text-gray-800"
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <Link
                  href="/dashboard/logs"
                  className="text-xs text-gray-500 hover:text-gray-900 font-medium"
                >
                  View all
                </Link>
              </div>
            </div>

            <div className="divide-y divide-gray-100">
              {filteredRecent.length === 0 ? (
                <div className="text-xs text-center py-6 text-gray-400">
                  {recentFilter === "all" ? "No emails sent yet." : "No matching emails."}
                </div>
              ) : (
                filteredRecent.map((email) => {
                  const meta = STATUS_META[email.status] ?? {
                    badge: "badge-muted",
                    dot: "bg-gray-400",
                  };
                  return (
                    <div
                      key={email.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleInspectEmail(email)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleInspectEmail(email);
                        }
                      }}
                      className="group flex items-center justify-between gap-2.5 py-2.5 px-2 -mx-2 rounded-lg hover:bg-gray-50/90 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dot}`} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-medium text-gray-900 truncate">
                              {email.toEmail}
                            </p>
                            <button
                              type="button"
                              title="Copy recipient"
                              onClick={(e) => handleCopy(email.toEmail, `rec-${email.id}`, e)}
                              className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gray-700 transition-opacity"
                            >
                              {copiedId === `rec-${email.id}` ? (
                                <Check size={11} className="text-emerald-600" />
                              ) : (
                                <Copy size={11} />
                              )}
                            </button>
                          </div>
                          <p className="text-xs text-gray-400 truncate mt-0.5">
                            {email.subject || "(no subject)"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={meta.badge}>{email.status}</span>
                        <span className="text-[10px] text-gray-400 tabular-nums">
                          {formatIST(email.createdAt, false)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Email Inspector Modal */}
      {selectedEmail && (
        <Modal onClose={() => setSelectedEmail(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl shadow-xl border border-gray-200 max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-gray-100">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={(STATUS_META[selectedEmail.status] ?? { badge: "badge-muted" }).badge}>
                    {selectedEmail.status}
                  </span>
                  <span className="text-xs text-gray-400 flex items-center gap-1">
                    <Clock size={11} /> {formatIST(selectedEmail.createdAt, true)}
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-gray-900 truncate">
                  {selectedEmail.subject || "(No subject)"}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmail(null)}
                className="p-1 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-gray-50 border border-gray-200/80">
                <div>
                  <span className="text-gray-400 block">To</span>
                  <span className="font-medium text-gray-900 break-all">
                    {selectedEmail.toEmail}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">From</span>
                  <span className="font-medium text-gray-900 break-all">
                    {selectedEmail.fromEmail || "Default sender"}
                  </span>
                </div>
                <div className="col-span-2 flex items-center justify-between gap-2 pt-2 border-t border-gray-200/70">
                  <span className="font-mono text-[11px] text-gray-600 truncate">
                    {selectedEmail.messageId || selectedEmail.id}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(selectedEmail.messageId || selectedEmail.id, "modal-msgid")
                    }
                    className="text-gray-600 hover:text-gray-900 font-medium inline-flex items-center gap-1 shrink-0"
                  >
                    {copiedId === "modal-msgid" ? (
                      <>
                        <Check size={11} className="text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy size={11} /> Copy ID
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-6 text-gray-600">
                <span className="inline-flex items-center gap-1.5">
                  <Eye size={13} className="text-gray-400" />
                  <strong className="text-gray-900">{selectedEmail.openCount ?? 0}</strong> opens
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MousePointerClick size={13} className="text-gray-400" />
                  <strong className="text-gray-900">{selectedEmail.clickCount ?? 0}</strong> clicks
                </span>
              </div>

              {selectedEmail.bounceReason && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                  {selectedEmail.bounceReason}
                </div>
              )}

              <div>
                <div className="font-medium text-gray-900 mb-2">Timeline</div>
                {inspectLoading ? (
                  <div className="skeleton h-12 rounded" />
                ) : selectedEmail.events && selectedEmail.events.length > 0 ? (
                  <div className="space-y-1.5 border-l border-gray-200 pl-3 ml-1">
                    {selectedEmail.events.map((ev) => (
                      <div key={ev.id} className="flex items-center justify-between">
                        <span className="capitalize text-gray-800">{ev.type}</span>
                        <span className="text-gray-400">{formatIST(ev.occurredAt, true)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">
                    Recorded as <span className="capitalize">{selectedEmail.status}</span> on{" "}
                    {formatIST(selectedEmail.createdAt, true)}.
                  </p>
                )}
              </div>

              {selectedEmail.textBody && (
                <div>
                  <div className="font-medium text-gray-900 mb-1.5">Message Preview</div>
                  <pre className="p-3 rounded-lg bg-gray-50 border border-gray-200 text-[11px] text-gray-600 whitespace-pre-wrap max-h-32 overflow-y-auto font-sans">
                    {selectedEmail.textBody}
                  </pre>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between px-5 py-3 bg-gray-50 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setSelectedEmail(null)}
                className="btn-secondary text-xs py-1.5 px-3"
              >
                Close
              </button>
              <Link
                href="/dashboard/logs"
                className="btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1"
              >
                Full Logs <ArrowUpRight size={12} />
              </Link>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
