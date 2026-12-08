"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  Mail,
  Crown,
  Shield,
  Eye,
  Copy,
  Check,
  X,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Select } from "@/components/Select";
import { LogoLoader } from "@/components/LogoLoader";
import { useRole } from "@/lib/useRole";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

function getToken() {
  return typeof window !== "undefined"
    ? (localStorage.getItem("mf_access_token") ?? "")
    : "";
}

const ROLE_ICONS: Record<string, React.ReactNode> = {
  owner: <Crown size={12} className="text-amber-400" />,
  admin: <Shield size={12} className="text-blue-400" />,
  member: <Users size={12} className="text-emerald-400" />,
  viewer: <Eye size={12} className="text-gray-400" />,
};

const ROLE_LABELS: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
  viewer: "Viewer",
};

interface Team {
  id: string;
  name: string;
  slug: string;
  role: string;
  member_count: number;
  created_at: string;
}

interface Member {
  id: string;
  user_id: string;
  name: string;
  email: string;
  role: string;
  joined_at: string;
  avatar_url?: string | null;
  avatarUrl?: string | null;
}

export default function TeamPage() {
  const { role: userRole, canAdmin } = useRole();
  const [activeTeam, setActiveTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<Member[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [error, setError] = useState("");
  const [userPlan, setUserPlan] = useState("free");

  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "member" | "viewer">("member");
  const [inviting, setInviting] = useState(false);
  const [inviteLink, setInviteLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem("mf_user");
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr);
        if (parsed.plan) setUserPlan(parsed.plan);
      } catch (e) {}
    }
    fetchActiveTeam();
  }, []);

  async function fetchActiveTeam() {
    setLoading(true);
    try {
      const activeTeamId = localStorage.getItem("mf_active_team");
      if (!activeTeamId) {
        setLoading(false);
        return;
      }
      
      const res = await fetch(`${API}/v1/teams`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const json = await res.json();
      if (json.success) {
        const allTeams = [
          ...(json.data.owned || []).map((t: any) => ({ ...t, role: "owner" })),
          ...(json.data.member || []).filter(
            (m: any) => !(json.data.owned || []).some((o: any) => o.id === m.id)
          ),
        ];
        const current = allTeams.find((t: any) => t.id === activeTeamId);
        if (current) {
          setActiveTeam(current);
          await fetchMembers(current.id);
        }
      }
    } catch {
      setError("Failed to load project details.");
    } finally {
      setLoading(false);
    }
  }

  async function fetchMembers(teamId: string) {
    setMembersLoading(true);
    try {
      const res = await fetch(`${API}/v1/teams/${teamId}/members`, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "x-team-id": teamId,
        },
      });
      const json = await res.json();
      if (json.success) setMembers(json.data);
    } catch {
    } finally {
      setMembersLoading(false);
    }
  }

  async function inviteMember() {
    if (!inviteEmail.trim() || !activeTeam) return;
    setInviting(true);
    setError("");
    try {
      const res = await fetch(`${API}/v1/teams/${activeTeam.id}/invite`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
          "x-team-id": activeTeam.id,
        },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
      });
      const json = await res.json();
      if (json.success) {
        setInviteLink(json.data.inviteLink);
        setInviteEmail("");
      } else {
        setError(json.error ?? "Failed to send invite.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setInviting(false);
    }
  }

  async function removeMember(memberId: string) {
    if (!activeTeam || !confirm("Remove this member?")) return;
    try {
      await fetch(`${API}/v1/teams/${activeTeam.id}/members/${memberId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "x-team-id": activeTeam.id,
        },
      });
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
    } catch {}
  }

  function copyInviteLink() {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function updateMemberRole(memberId: string, newRole: string) {
    if (!activeTeam) return;
    setUpdatingMemberId(memberId);
    setError("");
    try {
      const res = await fetch(`${API}/v1/teams/${activeTeam.id}/members/${memberId}/role`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
          "x-team-id": activeTeam.id,
        },
        body: JSON.stringify({ role: newRole }),
      });
      const json = await res.json();
      if (json.success) {
        setMembers((prev) =>
          prev.map((m) => (m.id === memberId ? { ...m, role: newRole } : m))
        );
      } else {
        setError(json.error ?? "Failed to update role");
      }
    } catch {
      setError("Network error while updating role.");
    } finally {
      setUpdatingMemberId(null);
    }
  }

  return (
    <div className="max-w-4xl mx-auto w-full space-y-5 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold mb-1" style={{ color: "var(--text-primary)" }}>
            Project Members
          </h2>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            Invite teammates and manage roles for this project.
          </p>
        </div>
        {(canAdmin || activeTeam?.role === "owner" || activeTeam?.role === "admin") && userPlan !== "free" && (
          <button
            className="btn-primary flex items-center gap-2"
            onClick={() => setShowInvite(!showInvite)}
          >
            <Mail size={14} /> Invite Member
          </button>
        )}
        {(canAdmin || activeTeam?.role === "owner" || activeTeam?.role === "admin") && userPlan === "free" && (
          <a
            href="/projects/billing"
            className="flex items-center gap-2 px-4 py-2 rounded-md font-semibold text-sm transition-all bg-gradient-to-tr from-gray-900 to-black text-white shadow-sm hover:shadow-md border border-gray-800"
            title="Upgrade to Starter or Pro to invite team members"
          >
            <Crown size={14} className="text-amber-400" /> Upgrade to Invite
          </a>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          {error}
          <button onClick={() => setError("")} className="ml-auto text-red-400 hover:text-red-600">
            <X size={14} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="glass-card overflow-hidden min-h-[300px]">
          <LogoLoader fullPage text="Loading project details..." />
        </div>
      ) : activeTeam ? (
        <div className="glass-card overflow-hidden">
          <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: "var(--border)" }}>
            <div>
              <h3 className="font-bold text-lg" style={{ color: "var(--text-primary)" }}>
                {activeTeam.name}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">/{activeTeam.slug}</p>
            </div>
          </div>

          {showInvite && (
            <div className="p-5 bg-gray-50/50 border-b space-y-4" style={{ borderColor: "var(--border)" }}>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  className="input flex-1"
                  type="email"
                  placeholder="teammate@company.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
                <Select
                  className="w-full sm:w-36"
                  value={inviteRole}
                  onChange={(value) => setInviteRole(value as any)}
                  options={[
                    { label: "Admin", value: "admin" },
                    { label: "Member", value: "member" },
                    { label: "Viewer", value: "viewer" }
                  ]}
                />
                <button
                  className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto"
                  onClick={inviteMember}
                  disabled={inviting || !inviteEmail}
                >
                  {inviting ? <RefreshCw size={14} className="animate-spin" /> : <Mail size={14} />}
                  Send Invite
                </button>
              </div>

              {inviteLink && (
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-white border border-gray-200 shadow-sm animate-in fade-in slide-in-from-top-2">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <Check size={14} className="text-emerald-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-900 mb-0.5">Invite Link Generated</p>
                    <p className="text-xs font-mono truncate text-gray-500">{inviteLink}</p>
                  </div>
                  <button
                    onClick={copyInviteLink}
                    className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-medium text-gray-600 transition-colors"
                  >
                    {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3 rounded-lg bg-white border border-gray-100">
                  <p className="text-xs font-bold text-gray-900 mb-1">Admin</p>
                  <p className="text-[11px] text-gray-500">Can invite members, view and manage all campaigns and settings.</p>
                </div>
                <div className="p-3 rounded-lg bg-white border border-gray-100">
                  <p className="text-xs font-bold text-gray-900 mb-1">Member</p>
                  <p className="text-[11px] text-gray-500">Can send emails, manage templates and view logs.</p>
                </div>
                <div className="p-3 rounded-lg bg-white border border-gray-100">
                  <p className="text-xs font-bold text-gray-900 mb-1">Viewer</p>
                  <p className="text-[11px] text-gray-500">Read-only access to analytics and logs.</p>
                </div>
              </div>
            </div>
          )}

          {membersLoading ? (
            <div className="p-12 text-center text-sm text-gray-400">
              <RefreshCw size={20} className="animate-spin mx-auto mb-3" />
              Loading members...
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: "var(--border)" }}>
              {members.map((member) => (
                <div key={member.id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 hover:bg-gray-50/50 transition-colors">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {(member.avatar_url || member.avatarUrl) ? (
                      <img
                        src={member.avatar_url || member.avatarUrl!}
                        alt={member.name || member.email}
                        className="w-10 h-10 rounded-full object-cover shrink-0 shadow-sm border border-gray-200"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-gray-800 to-gray-900 flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm border border-gray-900">
                        {member.name?.[0]?.toUpperCase() ?? member.email[0].toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate" style={{ color: "var(--text-primary)" }}>
                        {member.name || member.email}
                      </p>
                      <p className="text-xs truncate mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {member.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0">
                    {(canAdmin || activeTeam?.role === "owner" || activeTeam?.role === "admin") && member.role !== "owner" ? (
                      <div className="relative flex items-center">
                        <select
                          value={member.role}
                          disabled={updatingMemberId === member.id}
                          onChange={(e) => updateMemberRole(member.id, e.target.value)}
                          className="text-xs font-semibold py-1.5 pl-2.5 pr-6 rounded-lg border border-gray-300 bg-white text-gray-800 hover:border-gray-400 focus:outline-none focus:ring-1 focus:ring-black cursor-pointer shadow-2xs disabled:opacity-50 appearance-none transition-colors"
                          title="Change team member role"
                        >
                          <option value="admin">Admin</option>
                          <option value="member">Member</option>
                          <option value="viewer">Viewer</option>
                        </select>
                        <div className="absolute right-2 pointer-events-none text-gray-400">
                          {updatingMemberId === member.id ? (
                            <RefreshCw size={11} className="animate-spin text-gray-900" />
                          ) : (
                            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                            </svg>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border bg-gradient-to-tr from-gray-900 to-black text-white border-gray-800 shadow-sm">
                        {ROLE_ICONS[member.role]} {ROLE_LABELS[member.role]}
                      </div>
                    )}
                    {activeTeam.role === "owner" && member.role !== "owner" && (
                      <button
                        className="text-gray-400 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors shrink-0"
                        onClick={() => removeMember(member.id)}
                        title="Remove member"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          {activeTeam.role === "owner" && (
            <div className="px-4 py-3 bg-gray-50/70 border-t flex items-center justify-between text-xs text-gray-500" style={{ borderColor: "var(--border)" }}>
              <span>Need to transfer project ownership to another account?</span>
              <Link href="/dashboard/settings#transfer" className="font-semibold text-indigo-600 hover:text-indigo-700">
                Transfer Project &rarr;
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="glass-card p-12 text-center h-full flex flex-col items-center justify-center min-h-[300px]">
          <Users size={32} className="text-gray-300 mb-3" />
          <p className="text-sm font-medium text-gray-900 mb-1">No Project Selected</p>
          <p className="text-xs text-gray-500">
            Please select a project from the sidebar to view and manage its members.
          </p>
        </div>
      )}
    </div>
  );
}
