"use client";

import { useState, useEffect } from "react";
import {
  FolderKanban,
  Search,
  Users,
  Globe,
  FileText,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { format } from "date-fns";

interface AdminProject {
  id: string;
  name: string;
  slug: string;
  sandboxMode: boolean;
  createdAt: string;
  ownerId: string;
  ownerName: string | null;
  ownerEmail: string | null;
  ownerPlan: string | null;
  memberCount: number;
  domainCount: number;
  formCount: number;
}

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const fetchProjects = async (p = page, q = search) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("mf_access_token");
      const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const params = new URLSearchParams({
        page: p.toString(),
        limit: "20",
        ...(q.trim() && { search: q.trim() }),
      });

      const res = await fetch(`${API}/v1/admin/projects?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setProjects(data.data || []);
        setTotal(data.total || 0);
      }
    } catch (e) {
      console.error("Failed to load projects:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects(page, search);
  }, [page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchProjects(1, search);
  };

  const totalPages = Math.ceil(total / 20) || 1;

  return (
    <div className="max-w-7xl mx-auto w-full space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-gray-900">Projects & Organizations</h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Global overview of multi-tenant workspaces, team members, and resource usage.
          </p>
        </div>

        <button
          onClick={() => fetchProjects(page, search)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 shadow-2xs transition-all"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search Toolbar */}
      <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-2xs flex items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search projects by name, slug, or owner email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-gray-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </form>

        <div className="text-xs text-gray-500">
          Total Organizations: <span className="font-bold text-gray-900">{total}</span>
        </div>
      </div>

      {/* Projects Table */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">Owner Plan</th>
                <th className="py-3 px-4 text-center">Members</th>
                <th className="py-3 px-4 text-center">Domains</th>
                <th className="py-3 px-4 text-center">Forms</th>
                <th className="py-3 px-4">Environment</th>
                <th className="py-3 px-4 text-right">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading platform projects...
                  </td>
                </tr>
              ) : projects.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    No projects found matching your search.
                  </td>
                </tr>
              ) : (
                projects.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900 flex items-center gap-1.5">
                        <FolderKanban size={14} className="text-indigo-600 shrink-0" />
                        <span className="truncate max-w-[200px]">{p.name}</span>
                      </div>
                      <div className="text-[11px] font-mono text-gray-400 mt-0.5">
                        {p.slug}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-gray-800 truncate max-w-[150px]">
                        {p.ownerName || "User"}
                      </div>
                      <div className="text-[11px] text-gray-500 truncate max-w-[150px]">
                        {p.ownerEmail}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold capitalize bg-gray-100 text-gray-700">
                        {p.ownerPlan || "free"}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 font-semibold text-gray-700">
                        <Users size={12} className="text-gray-400" />
                        {Number(p.memberCount || 0) + 1}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 font-semibold text-gray-700">
                        <Globe size={12} className="text-gray-400" />
                        {Number(p.domainCount || 0)}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 font-semibold text-gray-700">
                        <FileText size={12} className="text-gray-400" />
                        {Number(p.formCount || 0)}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.sandboxMode
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        {p.sandboxMode ? (
                          <>
                            <Zap size={10} /> Sandbox
                          </>
                        ) : (
                          <>
                            <ShieldCheck size={10} /> Live
                          </>
                        )}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right text-gray-500 whitespace-nowrap">
                      {format(new Date(p.createdAt), "MMM d, yyyy")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <div>
            Showing <span className="font-semibold text-gray-900">{projects.length}</span> of{" "}
            <span className="font-semibold text-gray-900">{total}</span> projects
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
    </div>
  );
}
