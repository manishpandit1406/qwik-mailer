"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, usePathname } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Search,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Eye,
  Check,
  Users,
  CheckCircle2,
  Clock,
  Copy,
  ShieldCheck,
  Monitor,
  ClipboardList,
} from "lucide-react";
import * as XLSX from "xlsx";
import { formatIST } from "@/lib/dateUtils";
import { useRole } from "@/lib/useRole";

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.qwikmailer.in";
const FORMS_URL = process.env.NEXT_PUBLIC_FORMS_URL ?? "https://forms.qwikmailer.in";

function getToken() {
  return typeof window !== "undefined" ? (localStorage.getItem("mf_access_token") ?? "") : "";
}

function summarizeDevice(ua?: string | null): string {
  if (!ua) return "Unknown device";
  const os = /iPhone|iPad|iOS/i.test(ua)
    ? "iOS"
    : /Android/i.test(ua)
    ? "Android"
    : /Mac OS X|Macintosh/i.test(ua)
    ? "macOS"
    : /Windows/i.test(ua)
    ? "Windows"
    : /Linux/i.test(ua)
    ? "Linux"
    : "Web";
  const browser = /Edg\//i.test(ua)
    ? "Edge"
    : /Chrome\//i.test(ua)
    ? "Chrome"
    : /Safari\//i.test(ua)
    ? "Safari"
    : /Firefox\//i.test(ua)
    ? "Firefox"
    : "Browser";
  return `${browser} • ${os}`;
}

export default function FormViewsPage() {
  const pathname = usePathname();
  const basePath = pathname?.startsWith("/forms-dashboard") ? "/forms-dashboard" : "/dashboard/forms";
  const params = useParams();
  const formId = (params?.id as string) || "";

  const [form, setForm] = useState<any>(null);
  const [views, setViews] = useState<any[]>([]);
  const [totalTracked, setTotalTracked] = useState(0);
  const [totalFormViews, setTotalFormViews] = useState(0);
  const [identifiedCount, setIdentifiedCount] = useState(0);
  const [totalSubmissions, setTotalSubmissions] = useState(0);

  const [loading, setLoading] = useState(true);
  const [loadingList, setLoadingList] = useState(false);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const limit = 25;
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | "google" | "submitted" | "not_submitted">("all");
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const { isViewer } = useRole();

  useEffect(() => {
    if (!formId) return;
    loadFormAndViews();
  }, [formId, page]);

  async function loadFormAndViews() {
    setLoadingList(true);
    setError("");
    try {
      if (!form) {
        const formRes = await fetch(`${API}/v1/forms`, {
          headers: { Authorization: `Bearer ${getToken()}` },
        });
        const formJson = await formRes.json();
        if (formJson.success) {
          const current = formJson.data.find((f: any) => f.id === formId);
          if (current) setForm(current);
        }
      }

      const viewsRes = await fetch(`${API}/v1/forms/${formId}/views?page=${page}&limit=${limit}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const viewsJson = await viewsRes.json();
      if (viewsJson.success) {
        setViews(viewsJson.data || []);
        setTotalTracked(viewsJson.total ?? viewsJson.data?.length ?? 0);
        setTotalFormViews(viewsJson.totalFormViews ?? form?.views ?? 0);
        setIdentifiedCount(viewsJson.identifiedCount ?? 0);
        setTotalSubmissions(viewsJson.totalSubmissions ?? form?.submissions ?? 0);
      } else {
        setError(viewsJson.error || "Failed to load form viewers");
      }
    } catch {
      setError("Network error while loading form viewers");
    } finally {
      setLoading(false);
      setLoadingList(false);
    }
  }

  const formPublicUrl = form
    ? `${FORMS_URL}/f/${(form.name || "form").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}/${form.id}`
    : "";

  const filteredViews = useMemo(() => {
    let list = [...views];
    if (filterType === "google") {
      list = list.filter((v) => !!v.viewerEmail);
    } else if (filterType === "submitted") {
      list = list.filter((v) => !!v.submitted);
    } else if (filterType === "not_submitted") {
      list = list.filter((v) => !v.submitted);
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter((v) =>
        [v.viewerName, v.viewerEmail, v.submittedName, v.registeredEmail, v.ip, v.userAgent, v.allottedSlot]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }
    return list;
  }, [views, filterType, search]);

  async function exportCSV() {
    if (!form) return;
    setExportingCsv(true);
    try {
      const res = await fetch(`${API}/v1/forms/${formId}/views/export`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error("Failed to export");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(form.name || "form").replace(/[^a-z0-9_-]/gi, "_")}_views.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      alert("Error exporting CSV");
    } finally {
      setExportingCsv(false);
    }
  }

  async function exportExcel() {
    if (!form) return;
    setExportingExcel(true);
    try {
      const res = await fetch(`${API}/v1/forms/${formId}/views?page=1&limit=200`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const json = await res.json();
      const rows = (json.data || []).map((v: any, idx: number) => ({
        "#": idx + 1,
        "Viewer Name": v.viewerName || v.submittedName || "Anonymous",
        "Viewer Email": v.viewerEmail || "—",
        "Source": v.source,
        "Status": v.submitted ? "Submitted" : "Viewed Only",
        "Allotted Slot": v.allottedSlot || "—",
        "Open Count": v.viewCount || 1,
        "First Viewed (IST)": v.createdAt ? formatIST(v.createdAt, true) : "—",
        "Last Viewed (IST)": v.lastViewedAt ? formatIST(v.lastViewedAt, true) : "—",
        "Device": summarizeDevice(v.userAgent),
        "IP": v.ip || "—",
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Form Views");
      const safeName = (form.name || "form").replace(/[^a-z0-9_-]/gi, "_");
      XLSX.writeFile(wb, `${safeName}_views.xlsx`);
    } catch {
      alert("Error exporting Excel");
    } finally {
      setExportingExcel(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalTracked / limit));
  const conversionRate = totalFormViews > 0 ? ((totalSubmissions / totalFormViews) * 100).toFixed(1) : "0.0";

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <RefreshCw size={24} className="animate-spin text-indigo-600" />
          <p className="text-sm font-medium">Loading form views...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-gray-900 pb-12">
      {/* Top Bar */}
      <div className="bg-white border-b border-gray-200/80 sticky top-0 z-20 backdrop-blur-md bg-white/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Left: Back & Title */}
            <div className="flex items-center gap-3.5 min-w-0">
              <Link
                href={basePath}
                className="w-9 h-9 rounded-xl bg-gray-100/80 hover:bg-gray-200/70 border border-gray-200/60 flex items-center justify-center text-gray-600 hover:text-gray-900 transition-all shrink-0 shadow-2xs"
                title="Back to Forms"
              >
                <ArrowLeft size={16} />
              </Link>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-gray-900 truncate">
                    {form?.name || "Form Views"}
                  </h1>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase border bg-blue-50 text-blue-700 border-blue-200/80">
                    <Eye size={11} />
                    Views Log
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                  <span>{totalFormViews.toLocaleString()} total views</span>
                  <span>•</span>
                  <span>{totalTracked.toLocaleString()} tracked visitors</span>
                </div>
              </div>
            </div>

            {/* Right: Actions Toolbar */}
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              {/* Switcher: Submissions | Views */}
              <div className="inline-flex rounded-xl bg-gray-100/80 p-0.5 border border-gray-200/80 shadow-2xs">
                <Link
                  href={`${basePath}/${formId}/submissions`}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-white transition-all flex items-center gap-1.5"
                >
                  <ClipboardList size={13} />
                  <span>Submissions ({totalSubmissions})</span>
                </Link>
                <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-indigo-700 shadow-2xs flex items-center gap-1.5">
                  <Eye size={13} />
                  <span>Views ({totalFormViews})</span>
                </span>
              </div>

              {/* Form Links Button Group */}
              <div className="inline-flex rounded-xl bg-gray-100/80 p-0.5 border border-gray-200/80 shadow-2xs">
                <button
                  onClick={() => {
                    if (formPublicUrl) {
                      navigator.clipboard.writeText(formPublicUrl);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2000);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700 hover:text-gray-900 hover:bg-white transition-all flex items-center gap-1.5"
                  title="Copy shareable link"
                >
                  {copiedLink ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  <span>{copiedLink ? "Copied!" : "Copy Link"}</span>
                </button>

                {formPublicUrl && (
                  <a
                    href={formPublicUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700 hover:text-gray-900 hover:bg-white transition-all flex items-center gap-1.5"
                    title="Open live public form"
                  >
                    <ExternalLink size={13} className="text-gray-500" />
                    <span>Live Form</span>
                  </a>
                )}
              </div>

              {/* Exports Button Group */}
              {!isViewer && (
                <div className="inline-flex rounded-xl bg-gray-100/80 p-0.5 border border-gray-200/80 shadow-2xs">
                  <button
                    onClick={exportCSV}
                    disabled={exportingCsv || totalTracked === 0}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700 hover:text-gray-900 hover:bg-white transition-all flex items-center gap-1.5 disabled:opacity-50"
                    title="Export Views as CSV"
                  >
                    {exportingCsv ? <RefreshCw size={13} className="animate-spin" /> : <Download size={13} />}
                    <span>CSV</span>
                  </button>
                  <button
                    onClick={exportExcel}
                    disabled={exportingExcel || totalTracked === 0}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 hover:text-emerald-900 hover:bg-white transition-all flex items-center gap-1.5 disabled:opacity-50"
                    title="Export Views as Excel (.xlsx)"
                  >
                    {exportingExcel ? (
                      <RefreshCw size={13} className="animate-spin text-emerald-600" />
                    ) : (
                      <FileSpreadsheet size={13} className="text-emerald-600" />
                    )}
                    <span>Excel</span>
                  </button>
                </div>
              )}

              <button
                onClick={loadFormAndViews}
                disabled={loadingList}
                className="p-2 rounded-xl bg-white border border-gray-200/80 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all shadow-2xs"
                title="Refresh views"
              >
                <RefreshCw size={14} className={loadingList ? "animate-spin" : ""} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Total Views</span>
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Eye size={18} />
              </div>
            </div>
            <div className="mt-3 text-3xl font-extrabold text-gray-900 tracking-tight">
              {totalFormViews.toLocaleString()}
            </div>
            <div className="mt-2 text-[11px] text-gray-400">Unique form visits recorded</div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Google Identified</span>
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <ShieldCheck size={18} />
              </div>
            </div>
            <div className="mt-3 text-3xl font-extrabold text-gray-900 tracking-tight">
              {identifiedCount.toLocaleString()}
            </div>
            <div className="mt-2 text-[11px] text-gray-400">Viewers signed in with Google</div>
          </div>

          <Link
            href={`${basePath}/${formId}/submissions`}
            className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-xs hover:border-emerald-200 hover:shadow-md transition-all block"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Submitted</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 size={18} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-emerald-600 tracking-tight">
                {totalSubmissions.toLocaleString()}
              </span>
              <span className="text-xs font-semibold text-gray-500">{conversionRate}% conversion</span>
            </div>
            <div className="mt-2 text-[11px] text-gray-400">Click to open Submissions →</div>
          </Link>

          <div className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Viewed Only</span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Users size={18} />
              </div>
            </div>
            <div className="mt-3 text-3xl font-extrabold text-gray-900 tracking-tight">
              {Math.max(0, totalFormViews - totalSubmissions).toLocaleString()}
            </div>
            <div className="mt-2 text-[11px] text-gray-400">Opened form without submitting</div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-gray-50/80 hover:bg-gray-100/60 focus:bg-white rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-hidden text-gray-900 placeholder:text-gray-400"
              placeholder="Search by viewer name, email, IP, device..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: "all", label: "All Viewers" },
                { id: "google", label: "Google Identified" },
                { id: "submitted", label: "Submitted" },
                { id: "not_submitted", label: "Viewed Only" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                onClick={() => setFilterType(pill.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                  filterType === pill.id
                    ? "bg-gray-900 text-white border-gray-900"
                    : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-4">
            {error}
          </div>
        )}

        {/* Views Table */}
        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
          {filteredViews.length === 0 ? (
            <div className="py-14 px-6 text-center text-gray-500">
              <Eye size={32} className="mx-auto text-gray-300 mb-3" />
              <p className="text-sm font-semibold text-gray-700">
                {search || filterType !== "all" ? "No matching viewers found" : "No tracked view logs yet"}
              </p>
              <p className="text-xs text-gray-400 mt-1 max-w-md mx-auto">
                {totalFormViews > 0 && totalTracked === 0
                  ? "Historical view count was recorded before detailed viewer logging was enabled. New views from now on will appear here with full details."
                  : "When visitors open this form (especially after Google sign-in), their name, email, timestamp, and submission status will appear here."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200/80 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                    <th className="py-3 px-4 w-12">#</th>
                    <th className="py-3 px-4">Viewer</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Opens</th>
                    <th className="py-3 px-4">First Viewed (IST)</th>
                    <th className="py-3 px-4">Last Viewed (IST)</th>
                    <th className="py-3 px-4">Device &amp; IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredViews.map((v, idx) => {
                    const displayName = v.viewerName || v.submittedName || (v.viewerEmail ? v.viewerEmail.split("@")[0] : "Anonymous Visitor");
                    const initial = displayName.charAt(0).toUpperCase();
                    return (
                      <tr key={v.id} className="hover:bg-gray-50/70 transition-colors">
                        <td className="py-3.5 px-4 text-xs font-mono text-gray-400">
                          {(page - 1) * limit + idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <div className="w-8 h-8 rounded-full bg-gray-100 border border-gray-200 text-gray-700 font-bold text-xs flex items-center justify-center shrink-0">
                              {initial}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-gray-900 truncate flex items-center gap-1.5">
                                <span>{displayName}</span>
                                {v.source === "google" && (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/70">
                                    <ShieldCheck size={10} />
                                    Google
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-gray-500 truncate">
                                {v.viewerEmail || "No Google sign-in"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {v.submitted ? (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 size={12} />
                                Submitted
                              </span>
                              {v.allottedSlot && (
                                <div className="text-[11px] font-medium text-gray-600">{v.allottedSlot}</div>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock size={12} />
                              Viewed Only
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-mono font-semibold">
                            {v.viewCount || 1}x
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-600 whitespace-nowrap">
                          {v.createdAt ? formatIST(v.createdAt, true) : "—"}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-600 whitespace-nowrap">
                          {v.lastViewedAt ? formatIST(v.lastViewedAt, true) : "—"}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-500">
                          <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                            <Monitor size={12} className="text-gray-400 shrink-0" />
                            <span>{summarizeDevice(v.userAgent)}</span>
                          </div>
                          {v.ip && <div className="text-[11px] font-mono text-gray-400 mt-0.5">{v.ip}</div>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between text-xs text-gray-500">
              <span>
                Page {page} of {totalPages} • {totalTracked} tracked viewers
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 inline-flex items-center gap-1"
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 inline-flex items-center gap-1"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
