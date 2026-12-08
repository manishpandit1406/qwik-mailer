"use client";
import { useState, useEffect } from "react";
import { 
  Settings, Save, Trash2, AlertTriangle, RefreshCw, X, Check, ArrowRightLeft, Copy, Clock
} from "lucide-react";
import { formatIST } from "@/lib/dateUtils";
import { LogoLoader } from "@/components/LogoLoader";
import { ConnectedAppsSection } from "@/components/ConnectedAppsSection";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

function getToken() {
  return typeof window !== "undefined"
    ? (localStorage.getItem("mf_access_token") ?? "")
    : "";
}

interface Team {
  id: string;
  name: string;
  slug: string;
  role: string;
  created_at: string;
}

export default function ProjectSettingsPage() {
  const [activeTeam, setActiveTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  const [pendingTransfer, setPendingTransfer] = useState<any>(null);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferRecipient, setTransferRecipient] = useState("");
  const [transferConfirmText, setTransferConfirmText] = useState("");
  const [keepAsAdmin, setKeepAsAdmin] = useState(true);
  const [transferring, setTransferring] = useState(false);
  const [transferError, setTransferError] = useState("");
  const [cancellingTransfer, setCancellingTransfer] = useState(false);
  const [copiedTransferLink, setCopiedTransferLink] = useState(false);

  useEffect(() => {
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
          setNewName(current.name);
          setNewSlug(current.slug || "");
          if (current.role === "owner") {
            fetchPendingTransfer(current.id);
          }
        }
      }
    } catch {
      setError("Failed to load project details.");
    } finally {
      setLoading(false);
    }
  }

  function getUniqueSuffix(existingSlug?: string) {
    if (existingSlug) {
      const parts = existingSlug.split("-");
      const last = parts[parts.length - 1];
      if (/^[0-9a-f]{4,8}$/i.test(last)) return last;
      if (existingSlug.length >= 6) return existingSlug.slice(-6);
    }
    return Math.random().toString(36).substring(2, 8);
  }

  function syncSlugWithName() {
    if (!activeTeam) return;
    const suffix = getUniqueSuffix(activeTeam.slug);
    const cleanBase = newName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    setNewSlug(cleanBase ? `${cleanBase}-${suffix}` : `project-${suffix}`);
    setSlugManuallyEdited(false);
  }

  async function handleSave() {
    if (!newName.trim() || !newSlug.trim() || !activeTeam) return;
    if (newName.trim() === activeTeam.name && newSlug.trim() === activeTeam.slug) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`${API}/v1/teams/${activeTeam.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
          "x-team-id": activeTeam.id,
        },
        body: JSON.stringify({ name: newName.trim(), slug: newSlug.trim() }),
      });
      const json = await res.json();
      if (json.success) {
        setSuccess("Project settings updated successfully!");
        const savedSlug = json.data?.slug || newSlug.trim();
        setActiveTeam({ ...activeTeam, name: newName.trim(), slug: savedSlug });
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        setError(json.error ?? "Failed to update project.");
      }
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!activeTeam) return;
    if (deleteConfirmText !== activeTeam.name) return;
    
    setDeleting(true);
    try {
      const res = await fetch(`${API}/v1/teams/${activeTeam.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "x-team-id": activeTeam.id,
        },
      });
      const json = await res.json();
      if (json.success) {
        localStorage.removeItem("mf_active_team");
        window.location.href = "/projects";
      } else {
        setError(json.error ?? "Failed to delete project.");
        setDeleting(false);
        setShowDeleteModal(false);
      }
    } catch {
      setError("Network error.");
      setDeleting(false);
      setShowDeleteModal(false);
    }
  }

  async function fetchPendingTransfer(teamId: string) {
    try {
      const res = await fetch(`${API}/v1/teams/${teamId}/transfer`, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "x-team-id": teamId,
        },
      });
      const json = await res.json();
      if (json.success) {
        setPendingTransfer(json.data || null);
      }
    } catch {
      // ignore non-fatal fetch error
    }
  }

  async function handleInitiateTransfer() {
    if (!activeTeam || !transferRecipient.trim()) return;
    if (transferConfirmText.trim() !== activeTeam.name.trim()) return;

    setTransferring(true);
    setTransferError("");
    try {
      const res = await fetch(`${API}/v1/teams/${activeTeam.id}/transfer`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
          "x-team-id": activeTeam.id,
        },
        body: JSON.stringify({
          recipient: transferRecipient.trim(),
          confirmProjectName: transferConfirmText.trim(),
          keepPreviousOwnerAsAdmin: keepAsAdmin,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setPendingTransfer(json.data);
        setShowTransferModal(false);
        setTransferRecipient("");
        setTransferConfirmText("");
        setSuccess(
          `Transfer request sent to ${json.data.toEmail}. Ownership will update once they accept.`
        );
      } else {
        setTransferError(json.error ?? "Failed to initiate project transfer.");
      }
    } catch {
      setTransferError("Network error while initiating transfer.");
    } finally {
      setTransferring(false);
    }
  }

  async function handleCancelTransfer() {
    if (!activeTeam || !pendingTransfer) return;
    setCancellingTransfer(true);
    setError("");
    try {
      const res = await fetch(`${API}/v1/teams/${activeTeam.id}/transfer`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "x-team-id": activeTeam.id,
        },
      });
      const json = await res.json();
      if (json.success) {
        setPendingTransfer(null);
        setSuccess("Pending project transfer cancelled.");
      } else {
        setError(json.error ?? "Failed to cancel transfer.");
      }
    } catch {
      setError("Network error while cancelling transfer.");
    } finally {
      setCancellingTransfer(false);
    }
  }

  function copyTransferLink() {
    if (!pendingTransfer?.transferLink) return;
    navigator.clipboard.writeText(pendingTransfer.transferLink);
    setCopiedTransferLink(true);
    setTimeout(() => setCopiedTransferLink(false), 2000);
  }

  return (
    <div className="max-w-4xl mx-auto w-full space-y-5 pb-10">
      <div>
        <h2 className="text-xl font-bold mb-1" style={{ color: "var(--text-primary)" }}>
          Project Settings
        </h2>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Manage your project name, properties, and danger zone actions.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          {error}
          <button onClick={() => setError("")} className="ml-auto text-red-400 hover:text-red-600">
            <X size={14} />
          </button>
        </div>
      )}

      {success && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
          <Check size={16} />
          {success}
          <button onClick={() => setSuccess("")} className="ml-auto text-emerald-500 hover:text-emerald-700">
            <X size={14} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="glass-card overflow-hidden min-h-[300px]">
          <LogoLoader fullPage text="Loading project settings..." />
        </div>
      ) : activeTeam ? (
        <div className="space-y-6">
          {/* General Settings */}
          <div className="glass-card overflow-hidden">
            <div className="p-5 border-b" style={{ borderColor: "var(--border)" }}>
              <h3 className="font-bold text-lg flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
                <Settings size={18} className="text-indigo-500" /> General Settings
              </h3>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
                  Project Name
                </label>
                <div className="max-w-md">
                  <input
                    type="text"
                    className="input w-full"
                    value={newName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewName(val);
                      if (!slugManuallyEdited && activeTeam) {
                        const suffix = getUniqueSuffix(activeTeam.slug);
                        const cleanBase = val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
                        setNewSlug(cleanBase ? `${cleanBase}-${suffix}` : suffix);
                      }
                    }}
                    disabled={activeTeam.role !== "owner"}
                    placeholder="e.g. Septet Labs"
                  />
                  {activeTeam.role !== "owner" && (
                    <p className="text-xs text-gray-500 mt-2">Only the project owner can change the project name.</p>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between max-w-md mb-2">
                  <label className="block text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                    Project ID / Slug
                  </label>
                  {activeTeam.role === "owner" && (
                    <button
                      type="button"
                      onClick={syncSlugWithName}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 transition-colors"
                      title="Sync slug with current project name"
                    >
                      <RefreshCw size={11} /> Sync with Name
                    </button>
                  )}
                </div>
                <div className="max-w-md">
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-mono text-gray-400 select-none">/</span>
                    <input
                      type="text"
                      className={`input pl-6 text-xs font-mono w-full ${activeTeam.role !== "owner" ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : 'bg-white text-gray-900'}`}
                      value={newSlug}
                      onChange={(e) => {
                        setSlugManuallyEdited(true);
                        setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                      }}
                      disabled={activeTeam.role !== "owner"}
                      placeholder="septet-labs-148c5e"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    The unique identifier for this project. Suffix ensures global uniqueness across all accounts.
                  </p>
                </div>
              </div>

              {activeTeam.role === "owner" && (
                <div className="pt-2">
                  <button
                    className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl"
                    onClick={handleSave}
                    disabled={saving || !newName.trim() || !newSlug.trim() || (newName.trim() === activeTeam.name && newSlug.trim() === activeTeam.slug)}
                  >
                    {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
                    Save Changes
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Connected AI & OAuth Applications */}
          <ConnectedAppsSection currentTeamId={activeTeam.id} variant="card" />

          {/* Transfer Ownership */}
          {activeTeam.role === "owner" && (
            <div id="transfer" className="glass-card overflow-hidden">
              <div className="p-5 border-b" style={{ borderColor: "var(--border)" }}>
                <h3 className="font-bold text-lg flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
                  <ArrowRightLeft size={18} className="text-indigo-500" /> Transfer Project Ownership
                </h3>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-sm text-gray-500">
                  Transfer this project—including all forms, submissions, contacts, templates, API keys, webhooks, and project domains—to another Qwik Mailer account by email or User ID.
                </p>

                {pendingTransfer ? (
                  <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
                        <Clock size={15} />
                        Pending transfer to {pendingTransfer.toName ? `${pendingTransfer.toName} (${pendingTransfer.toEmail})` : pendingTransfer.toEmail}
                      </div>
                      {pendingTransfer.expiresAt && (
                        <span className="text-xs text-amber-700 font-medium">
                          Expires {formatIST(pendingTransfer.expiresAt, false)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-amber-700">
                      After acceptance, your role will be:{" "}
                      <strong>{pendingTransfer.keepPreviousOwnerAsAdmin ? "Admin" : "Removed from project"}</strong>.
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      {pendingTransfer.transferLink && (
                        <button
                          type="button"
                          onClick={copyTransferLink}
                          className="px-3 py-1.5 bg-white border border-amber-300 text-amber-900 rounded-lg text-xs font-semibold hover:bg-amber-100/60 transition-colors flex items-center gap-1.5"
                        >
                          {copiedTransferLink ? <Check size={13} /> : <Copy size={13} />}
                          {copiedTransferLink ? "Copied Link" : "Copy Transfer Link"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleCancelTransfer}
                        disabled={cancellingTransfer}
                        className="px-3 py-1.5 bg-white border border-red-200 text-red-600 rounded-lg text-xs font-semibold hover:bg-red-50 transition-colors disabled:opacity-50"
                      >
                        {cancellingTransfer ? "Cancelling..." : "Cancel Transfer"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="px-4 py-2 bg-gray-900 text-white rounded-lg font-semibold text-sm hover:bg-black transition-colors flex items-center gap-2"
                    onClick={() => {
                      setTransferRecipient("");
                      setTransferConfirmText("");
                      setKeepAsAdmin(true);
                      setTransferError("");
                      setShowTransferModal(true);
                    }}
                  >
                    <ArrowRightLeft size={14} />
                    Transfer Project
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Danger Zone */}
          {activeTeam.role === "owner" && (
            <div className="glass-card overflow-hidden border-red-200">
              <div className="p-5 border-b border-red-100 bg-red-50/30">
                <h3 className="font-bold text-lg flex items-center gap-2 text-red-600">
                  <AlertTriangle size={18} /> Danger Zone
                </h3>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1">Delete Project</h4>
                  <p className="text-sm text-gray-500">
                    Once you delete a project, there is no going back. This will permanently delete all domains, webhooks, templates, and logs associated with this project.
                  </p>
                </div>
                <button
                  className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg font-semibold text-sm hover:bg-red-600 hover:text-white transition-colors flex items-center gap-2"
                  onClick={() => {
                    setDeleteConfirmText("");
                    setShowDeleteModal(true);
                  }}
                  disabled={deleting}
                >
                  <Trash2 size={14} />
                  Delete Project
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="glass-card p-12 text-center h-full flex flex-col items-center justify-center min-h-[300px]">
          <Settings size={32} className="text-gray-300 mb-3" />
          <p className="text-sm font-medium text-gray-900 mb-1">No Project Selected</p>
          <p className="text-xs text-gray-500">
            Please select a project from the sidebar to view its settings.
          </p>
        </div>
      )}
      
      {/* Transfer Ownership Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl animate-fade-up border border-gray-100 m-4">
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center">
                  <ArrowRightLeft size={22} />
                </div>
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={18} />
                </button>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Transfer Project</h3>
              <p className="text-gray-600 mb-4 text-sm leading-relaxed">
                Send a project ownership transfer request. The recipient must have an active Qwik Mailer account and accept the request to complete the transfer.
              </p>

              {transferError && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {transferError}
                </div>
              )}

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Recipient Email or Account ID
                  </label>
                  <input
                    type="text"
                    className="input w-full text-sm"
                    value={transferRecipient}
                    onChange={(e) => setTransferRecipient(e.target.value)}
                    placeholder="teammate@company.com or User UUID"
                    autoFocus
                  />
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer bg-gray-50 p-3 rounded-xl border border-gray-200">
                  <input
                    type="checkbox"
                    checked={keepAsAdmin}
                    onChange={(e) => setKeepAsAdmin(e.target.checked)}
                    className="mt-0.5 rounded border-gray-300"
                  />
                  <span className="text-xs text-gray-700 leading-relaxed">
                    <strong>Keep me as Admin</strong> after transfer (uncheck to leave the project completely once accepted).
                  </span>
                </label>

                <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200">
                  <label className="block text-xs font-semibold mb-1.5 text-gray-700">
                    Type <span className="font-bold text-black select-all">{activeTeam?.name}</span> to confirm.
                  </label>
                  <input
                    type="text"
                    className="input w-full text-sm"
                    value={transferConfirmText}
                    onChange={(e) => setTransferConfirmText(e.target.value)}
                    placeholder={activeTeam?.name}
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  className="btn-secondary flex-1"
                  onClick={() => setShowTransferModal(false)}
                  disabled={transferring}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="bg-gray-900 hover:bg-black text-white font-semibold py-2 px-4 rounded-xl flex-1 flex justify-center items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  onClick={handleInitiateTransfer}
                  disabled={
                    transferring ||
                    !transferRecipient.trim() ||
                    transferConfirmText.trim() !== activeTeam?.name.trim()
                  }
                >
                  {transferring ? <RefreshCw size={16} className="animate-spin" /> : "Send Transfer Request"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl animate-fade-up border border-gray-100 m-4">
            <div className="p-6">
              <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle size={24} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Project</h3>
              <p className="text-gray-600 mb-4 text-sm leading-relaxed">
                Are you sure you want to delete this project? This action cannot be undone and will permanently delete all associated data.
              </p>
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 mb-6">
                <label className="block text-sm font-semibold mb-2 text-gray-700">
                  Please type <span className="font-bold text-black select-all">{activeTeam?.name}</span> to confirm.
                </label>
                <input
                  type="text"
                  className="input w-full"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={activeTeam?.name}
                />
              </div>
              <div className="flex gap-3">
                <button
                  className="btn-secondary flex-1"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeleteConfirmText("");
                  }}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-xl flex-1 flex justify-center items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={confirmDelete}
                  disabled={deleting || deleteConfirmText !== activeTeam?.name}
                >
                  {deleting ? <RefreshCw size={18} className="animate-spin" /> : "Confirm Delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
