"use client";

import { useState, useEffect } from "react";
import {
  Users,
  Search,
  MoreVertical,
  Ban,
  CheckCircle,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  X,
  Edit,
  ShieldCheck,
  RefreshCw,
  Mail,
  Zap,
} from "lucide-react";
import { format } from "date-fns";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

interface User {
  id: string;
  name: string | null;
  email: string;
  avatarUrl?: string | null;
  plan: string;
  role: string;
  emailVerified: boolean;
  isSuspended: boolean;
  suspendReason: string | null;
  reputationScore: number;
  extraEmailQuota?: number;
  dailyEmailCount?: number;
  monthlyEmailCount?: number;
  createdAt: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");

  // Suspend Modal State
  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Edit User Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editPlan, setEditPlan] = useState("free");
  const [editRole, setEditRole] = useState("user");
  const [editReputation, setEditReputation] = useState(100);
  const [editExtraQuota, setEditExtraQuota] = useState(0);
  const [editEmailVerified, setEditEmailVerified] = useState(false);

  const fetchUsers = async (p = page, q = search, plan = planFilter, role = roleFilter) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("mf_access_token");
      const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const params = new URLSearchParams({
        page: p.toString(),
        limit: "20",
        ...(q.trim() && { search: q.trim() }),
        ...(plan !== "all" && { plan }),
        ...(role !== "all" && { role }),
      });

      const res = await fetch(`${API}/v1/admin/users?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setUsers(data.data || []);
        setTotal(data.total || 0);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(page, search, planFilter, roleFilter);
  }, [page, planFilter, roleFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchUsers(1, search, planFilter, roleFilter);
  };

  const handleSuspend = async () => {
    if (!selectedUser || !suspendReason) return;
    try {
      setActionLoading(true);
      const token = localStorage.getItem("mf_access_token");
      const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const res = await fetch(`${API}/v1/admin/users/${selectedUser.id}/suspend`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason: suspendReason }),
      });
      const data = await res.json();
      if (data.success) {
        setSuspendModalOpen(false);
        setSuspendReason("");
        fetchUsers();
      } else {
        alert(data.error || "Failed to suspend user");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnsuspend = async (user: User) => {
    if (!confirm(`Are you sure you want to unsuspend ${user.email}?`)) return;
    try {
      setActionLoading(true);
      const token = localStorage.getItem("mf_access_token");
      const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const res = await fetch(`${API}/v1/admin/users/${user.id}/unsuspend`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        fetchUsers();
      } else {
        alert(data.error || "Failed to unsuspend user");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const openEditModal = (user: User) => {
    setSelectedUser(user);
    setEditPlan(user.plan || "free");
    setEditRole(user.role || "user");
    setEditReputation(user.reputationScore ?? 100);
    setEditExtraQuota(user.extraEmailQuota ?? 0);
    setEditEmailVerified(user.emailVerified ?? false);
    setEditModalOpen(true);
  };

  const handleSaveUserEdit = async () => {
    if (!selectedUser) return;
    try {
      setActionLoading(true);
      const token = localStorage.getItem("mf_access_token");
      const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const res = await fetch(`${API}/v1/admin/users/${selectedUser.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          plan: editPlan,
          role: editRole,
          reputationScore: Number(editReputation),
          extraEmailQuota: Number(editExtraQuota),
          emailVerified: editEmailVerified,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEditModalOpen(false);
        fetchUsers();
      } else {
        alert(data.error || "Failed to update user");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const totalPages = Math.ceil(total / 20) || 1;

  return (
    <div className="max-w-7xl mx-auto w-full space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-gray-900">User Management</h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Manage users, adjust plans & sending quotas, assign roles, and handle abuse suspensions.
          </p>
        </div>

        <button
          onClick={() => fetchUsers(page, search, planFilter, roleFilter)}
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
            placeholder="Search users by email or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-gray-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={planFilter}
            onChange={(e) => {
              setPlanFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-700 focus:outline-hidden"
          >
            <option value="all">All Plans</option>
            <option value="free">Free</option>
            <option value="starter">Starter</option>
            <option value="pro">Pro</option>
            <option value="enterprise">Enterprise</option>
            <option value="custom">Custom</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-700 focus:outline-hidden"
          >
            <option value="all">All Roles</option>
            <option value="user">User</option>
            <option value="admin">Admin</option>
            <option value="abuse_team">Abuse Team</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Reputation</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    No users found matching your search.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {user.avatarUrl ? (
                          <img
                            src={user.avatarUrl}
                            alt={user.name || user.email}
                            className="w-8 h-8 rounded-full object-cover shrink-0 border border-gray-200"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-gray-200 to-gray-300 flex items-center justify-center text-gray-700 font-bold text-xs shrink-0">
                            {user.name ? user.name[0].toUpperCase() : user.email[0].toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-gray-900 truncate flex items-center gap-1.5">
                            <span>{user.name || "Unknown User"}</span>
                            {user.emailVerified && (
                              <span title="Email Verified">
                                <CheckCircle size={12} className="text-emerald-500 shrink-0" />
                              </span>
                            )}
                          </div>
                          <div className="text-gray-500 text-[11px] truncate">{user.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="capitalize px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                        {user.plan}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          user.role === "admin"
                            ? "bg-gray-900 text-white"
                            : user.role === "abuse_team"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-gray-200 rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full ${
                              user.reputationScore > 80
                                ? "bg-emerald-500"
                                : user.reputationScore > 50
                                ? "bg-amber-500"
                                : "bg-red-500"
                            }`}
                            style={{ width: `${Math.max(0, user.reputationScore)}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-gray-700">{user.reputationScore}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {user.isSuspended ? (
                        <div
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 cursor-help"
                          title={user.suspendReason || "Suspended"}
                        >
                          <Ban size={11} />
                          Suspended
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle size={11} />
                          Active
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-gray-500 whitespace-nowrap text-xs">
                      {format(new Date(user.createdAt), "MMM d, yyyy")}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <DropdownMenu.Root>
                        <DropdownMenu.Trigger asChild>
                          <button className="p-1.5 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors outline-hidden">
                            <MoreVertical size={15} />
                          </button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                          <DropdownMenu.Content
                            align="end"
                            className="w-52 bg-white rounded-xl shadow-xl border border-gray-100 p-1 z-50 text-xs"
                          >
                            <DropdownMenu.Item
                              onClick={() => openEditModal(user)}
                              className="flex items-center gap-2 px-3 py-2 text-gray-700 font-medium rounded-lg hover:bg-gray-50 outline-hidden cursor-pointer"
                            >
                              <Edit size={13} className="text-indigo-600" />
                              Edit Plan & Quotas
                            </DropdownMenu.Item>

                            {user.isSuspended ? (
                              <DropdownMenu.Item
                                onClick={() => handleUnsuspend(user)}
                                className="flex items-center gap-2 px-3 py-2 text-emerald-600 font-medium rounded-lg hover:bg-emerald-50 outline-hidden cursor-pointer"
                              >
                                <CheckCircle size={13} />
                                Unsuspend User
                              </DropdownMenu.Item>
                            ) : (
                              <DropdownMenu.Item
                                onClick={() => {
                                  setSelectedUser(user);
                                  setSuspendModalOpen(true);
                                }}
                                className="flex items-center gap-2 px-3 py-2 text-rose-600 font-medium rounded-lg hover:bg-rose-50 outline-hidden cursor-pointer"
                              >
                                <Ban size={13} />
                                Suspend Account
                              </DropdownMenu.Item>
                            )}
                          </DropdownMenu.Content>
                        </DropdownMenu.Portal>
                      </DropdownMenu.Root>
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
            Showing <span className="font-semibold text-gray-900">{users.length}</span> of{" "}
            <span className="font-semibold text-gray-900">{total}</span> users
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

      {/* Edit User Modal */}
      {editModalOpen && selectedUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full relative">
            <button
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
              onClick={() => setEditModalOpen(false)}
            >
              <X size={18} />
            </button>

            <h3 className="text-lg font-bold text-gray-900 mb-1">Edit User Properties</h3>
            <p className="text-xs text-gray-500 mb-5">{selectedUser.email}</p>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Plan Tier</label>
                <select
                  value={editPlan}
                  onChange={(e) => setEditPlan(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="free">Free</option>
                  <option value="starter">Starter</option>
                  <option value="pro">Pro</option>
                  <option value="enterprise">Enterprise</option>
                  <option value="custom">Custom</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Role</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="user">User</option>
                  <option value="abuse_team">Abuse Team</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Reputation Score (0 - 100)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={editReputation}
                  onChange={(e) => setEditReputation(Number(e.target.value))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-gray-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Extra Email Quota</label>
                <input
                  type="number"
                  min="0"
                  value={editExtraQuota}
                  onChange={(e) => setEditExtraQuota(Number(e.target.value))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-gray-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="emailVerifiedCheckbox"
                  checked={editEmailVerified}
                  onChange={(e) => setEditEmailVerified(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="emailVerifiedCheckbox" className="font-semibold text-gray-700 cursor-pointer">
                  Mark Email as Verified
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  className="flex-1 px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all"
                  onClick={() => setEditModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="flex-1 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all disabled:opacity-50"
                  onClick={handleSaveUserEdit}
                  disabled={actionLoading}
                >
                  {actionLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Suspend Modal */}
      {suspendModalOpen && selectedUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full relative">
            <button
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
              onClick={() => {
                setSuspendModalOpen(false);
                setSuspendReason("");
              }}
            >
              <X size={18} />
            </button>

            <div className="w-12 h-12 bg-rose-100 rounded-full flex items-center justify-center mb-4 text-rose-600">
              <ShieldAlert size={24} />
            </div>

            <h3 className="text-lg font-bold text-gray-900 mb-1">Suspend User</h3>
            <p className="text-xs text-gray-500 mb-4">
              You are about to suspend <strong>{selectedUser.email}</strong>. Their access to sending APIs and forms will be blocked immediately.
            </p>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Reason for suspension</label>
                <textarea
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="e.g. Excessive bounce rate, phishing form detected..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-gray-800 focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 resize-none h-24"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  className="flex-1 px-4 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all"
                  onClick={() => {
                    setSuspendModalOpen(false);
                    setSuspendReason("");
                  }}
                >
                  Cancel
                </button>
                <button
                  className="flex-1 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-all disabled:opacity-50"
                  onClick={handleSuspend}
                  disabled={!suspendReason || actionLoading}
                >
                  {actionLoading ? "Suspending..." : "Suspend User"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
