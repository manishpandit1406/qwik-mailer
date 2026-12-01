"use client";

import { useState, useEffect } from "react";
import {
  FileText,
  Search,
  ExternalLink,
  Trash2,
  CheckCircle,
  XCircle,
  Eye,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
} from "lucide-react";
import { format } from "date-fns";
import { ConfirmModal } from "@/components/ConfirmModal";

interface AdminForm {
  id: string;
  name: string;
  status: "active" | "draft" | "inactive";
  views: number;
  submissions: number;
  createdAt: string;
  updatedAt: string;
  teamId: string;
  teamName: string | null;
  teamSlug: string | null;
  ownerId: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
}

export default function AdminFormsPage() {
  const [forms, setForms] = useState<AdminForm[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [formToDelete, setFormToDelete] = useState<AdminForm | null>(null);

  const fetchForms = async (p = page, q = search, s = statusFilter) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("mf_access_token");
      const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const params = new URLSearchParams({
        page: p.toString(),
        limit: "20",
        ...(q.trim() && { search: q.trim() }),
        ...(s !== "all" && { status: s }),
      });

      const res = await fetch(`${API}/v1/admin/forms?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setForms(data.data || []);
        setTotal(data.total || 0);
      }
    } catch (e) {
      console.error("Failed to load forms:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms(page, search, statusFilter);
  }, [page, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchForms(1, search, statusFilter);
  };

  const handleStatusToggle = async (form: AdminForm) => {
    const nextStatus = form.status === "active" ? "inactive" : "active";
    try {
      setActionLoading(form.id);
      const token = localStorage.getItem("mf_access_token");
      const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const res = await fetch(`${API}/v1/admin/forms/${form.id}/status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        fetchForms();
      } else {
        alert(data.error || "Failed to update form status");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteForm = (form: AdminForm) => {
    setFormToDelete(form);
  };

  const confirmDeleteForm = async () => {
    if (!formToDelete) return;
    try {
      setActionLoading(formToDelete.id);
      const token = localStorage.getItem("mf_access_token");
      const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const res = await fetch(`${API}/v1/admin/forms/${formToDelete.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setFormToDelete(null);
        fetchForms();
      } else {
        alert(data.error || "Failed to delete form");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(null);
    }
  };

  const totalPages = Math.ceil(total / 20) || 1;

  return (
    <div className="max-w-7xl mx-auto w-full space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-gray-900">Forms Moderation</h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Platform-wide forms catalog, submission metrics, and content moderation.
          </p>
        </div>

        <button
          onClick={() => fetchForms(page, search, statusFilter)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 shadow-2xs transition-all"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search forms by name or project slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-gray-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </form>

        <div className="flex items-center gap-2">
          <label className="text-xs text-gray-500 font-medium">Status:</label>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="draft">Draft Only</option>
            <option value="inactive">Inactive / Suspended</option>
          </select>
        </div>
      </div>

      {/* Forms Table */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Form</th>
                <th className="py-3 px-4">Project / Team</th>
                <th className="py-3 px-4">Creator</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Views</th>
                <th className="py-3 px-4 text-center">Submissions</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading platform forms...
                  </td>
                </tr>
              ) : forms.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    No forms found matching your criteria.
                  </td>
                </tr>
              ) : (
                forms.map((f) => {
                  const conversion = f.views > 0 ? Math.round((f.submissions / f.views) * 100) : 0;
                  return (
                    <tr key={f.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900 flex items-center gap-1.5">
                          <FileText size={14} className="text-indigo-600 shrink-0" />
                          <span className="truncate max-w-[200px]">{f.name}</span>
                        </div>
                        <a
                          href={`/f/${f.teamSlug || "p"}/${f.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1 mt-0.5"
                        >
                          <span>Open Public Form</span>
                          <ExternalLink size={10} />
                        </a>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-medium text-gray-800 truncate max-w-[150px]">
                          {f.teamName || "Personal"}
                        </div>
                        <div className="text-[10px] text-gray-400 font-mono truncate max-w-[150px]">
                          {f.teamSlug || f.teamId}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-medium text-gray-800 truncate max-w-[150px]">
                          {f.ownerName || "User"}
                        </div>
                        <div className="text-[11px] text-gray-500 truncate max-w-[150px]">
                          {f.ownerEmail}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                            f.status === "active"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : f.status === "draft"
                              ? "bg-gray-100 text-gray-600 border border-gray-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              f.status === "active"
                                ? "bg-emerald-500"
                                : f.status === "draft"
                                ? "bg-gray-400"
                                : "bg-rose-500"
                            }`}
                          />
                          {f.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center font-medium text-gray-700">
                        {f.views.toLocaleString()}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="font-bold text-gray-900">{f.submissions.toLocaleString()}</div>
                        {f.views > 0 && (
                          <div className="text-[10px] text-gray-400">{conversion}% conv.</div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-gray-500 whitespace-nowrap">
                        {format(new Date(f.createdAt), "MMM d, yyyy")}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleStatusToggle(f)}
                            disabled={actionLoading === f.id}
                            title={f.status === "active" ? "Deactivate Form" : "Activate Form"}
                            className={`p-1.5 rounded-lg border text-xs transition-all ${
                              f.status === "active"
                                ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            }`}
                          >
                            {f.status === "active" ? <XCircle size={13} /> : <CheckCircle size={13} />}
                          </button>
                          <button
                            onClick={() => handleDeleteForm(f)}
                            disabled={actionLoading === f.id}
                            title="Delete Form"
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs transition-all"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <div>
            Showing <span className="font-semibold text-gray-900">{forms.length}</span> of{" "}
            <span className="font-semibold text-gray-900">{total}</span> forms
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="px-2 font-medium">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(formToDelete)}
        title="Delete Form Permanently?"
        message={`This action cannot be undone. Form "${formToDelete?.name ?? ""}" and all of its submissions (${formToDelete?.submissions ?? 0}) will be permanently deleted.`}
        confirmText="Delete Form"
        cancelText="Cancel"
        requiredConfirmationText={formToDelete?.name || ""}
        isLoading={Boolean(formToDelete && actionLoading === formToDelete.id)}
        isDestructive={true}
        onConfirm={confirmDeleteForm}
        onCancel={() => setFormToDelete(null)}
      />
    </div>
  );
}
