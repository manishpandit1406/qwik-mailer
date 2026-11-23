"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Inbox as InboxIcon,
  Send,
  Star,
  RefreshCw,
  Search,
  Mail,
  Sparkles,
  CheckCircle2,
  X,
  ChevronDown,
  ShieldCheck,
  Eye,
  Reply,
  ArrowLeft,
  ArrowRight,
  Plus,
  PanelLeftClose,
  PanelLeft,
  Copy,
  Check,
  AtSign,
  Layers,
  Clock,
  CheckCheck,
} from "lucide-react";
import { LogoLoader } from "@/components/LogoLoader";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

function getToken() {
  return typeof window !== "undefined"
    ? localStorage.getItem("mf_access_token") ?? ""
    : "";
}

function getTeamId() {
  return typeof window !== "undefined"
    ? localStorage.getItem("mf_active_team") ?? ""
    : "";
}

interface SenderIdentity {
  id: string;
  email: string;
  fromName: string;
  replyTo?: string;
  nickname?: string;
  domain?: string;
  isVerified?: boolean;
  createdAt?: string;
}

interface EmailItem {
  uid: string;
  subject: string;
  from?: string;
  fromName?: string;
  to?: string;
  replyTo?: string;
  date: string;
  flags?: string[];
  status?: string;
  openCount?: number;
  clickCount?: number;
  isStarred?: boolean;
  direction?: "inbound" | "outbound";
}

export default function DashboardInboxPage() {
  // Identities
  const [identities, setIdentities] = useState<SenderIdentity[]>([]);
  const [selectedIdentity, setSelectedIdentity] = useState<SenderIdentity | null>(null);
  const [loadingIdentities, setLoadingIdentities] = useState(true);
  const [identitySearch, setIdentitySearch] = useState("");

  // Collapsible Folders Sidebar State
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Mailbox Folders & Items
  const [folder, setFolder] = useState<"INBOX" | "sent" | "received" | "starred">("INBOX");
  const [emails, setEmails] = useState<EmailItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Selected Email Details
  const [selectedEmailUid, setSelectedEmailUid] = useState<string | null>(null);
  const [selectedEmail, setSelectedEmail] = useState<any | null>(null);
  const [bodyLoading, setBodyLoading] = useState(false);

  // AI & Reply Features
  const [aiSummary, setAiSummary] = useState<string>("");
  const [aiReplies, setAiReplies] = useState<string[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replyOpen, setReplyOpen] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [replySuccess, setReplySuccess] = useState(false);

  // Quick Compose Modal
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [composeTo, setComposeTo] = useState("");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [sendingCompose, setSendingCompose] = useState(false);
  const [composeError, setComposeError] = useState("");

  // Switch identity dropdown
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Copied state
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  useEffect(() => {
    fetchIdentities();
    if (typeof window !== "undefined") {
      const savedCollapsed = localStorage.getItem("qwik_inbox_sidebar_collapsed");
      if (savedCollapsed === "true") setSidebarCollapsed(true);
    }
  }, []);

  useEffect(() => {
    if (selectedIdentity) {
      fetchEmails();
    }
  }, [selectedIdentity, folder]);

  // Click outside to close switcher dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    if (showDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showDropdown]);

  function toggleSidebarCollapse() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("qwik_inbox_sidebar_collapsed", next ? "true" : "false");
      }
      return next;
    });
  }

  async function fetchIdentities() {
    setLoadingIdentities(true);
    try {
      const res = await fetch(`${API}/v1/inbox/identities`, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "x-team-id": getTeamId(),
        },
      });
      const data = await res.json();
      if (data.identities && Array.isArray(data.identities)) {
        setIdentities(data.identities);

        const savedId = typeof window !== "undefined" ? localStorage.getItem("qwik_inbox_identity_id") : null;
        if (savedId) {
          const match = data.identities.find((i: SenderIdentity) => i.id === savedId);
          if (match) {
            setSelectedIdentity(match);
          }
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingIdentities(false);
    }
  }

  function handleSelectIdentity(identity: SenderIdentity) {
    setSelectedIdentity(identity);
    setShowDropdown(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("qwik_inbox_identity_id", identity.id);
    }
  }

  function handleBackToIdentities() {
    setSelectedIdentity(null);
    setSelectedEmail(null);
    setSelectedEmailUid(null);
    setShowDropdown(false);
    if (typeof window !== "undefined") {
      localStorage.removeItem("qwik_inbox_identity_id");
    }
  }

  function copyToClipboard(text: string, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedEmail(text);
    setTimeout(() => setCopiedEmail(null), 2000);
  }

  async function fetchEmails() {
    if (!selectedIdentity) return;
    setLoading(true);
    setSelectedEmail(null);
    setSelectedEmailUid(null);

    try {
      const res = await fetch(
        `${API}/v1/inbox/emails?identityId=${encodeURIComponent(selectedIdentity.id)}&folder=${encodeURIComponent(folder)}`,
        {
          headers: {
            Authorization: `Bearer ${getToken()}`,
            "x-team-id": getTeamId(),
          },
        }
      );
      const data = await res.json();
      if (data.emails && Array.isArray(data.emails)) {
        setEmails(data.emails);
      } else {
        setEmails([]);
      }
    } catch (e) {
      console.error(e);
      setEmails([]);
    } finally {
      setLoading(false);
    }
  }

  async function openEmail(uid: string) {
    setSelectedEmailUid(uid);
    setBodyLoading(true);
    setAiSummary("");
    setAiReplies([]);
    setReplyText("");
    setReplyOpen(false);
    setReplySuccess(false);

    try {
      const res = await fetch(`${API}/v1/inbox/email?uid=${encodeURIComponent(uid)}`, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "x-team-id": getTeamId(),
        },
      });
      const data = await res.json();
      if (data.success && data.email) {
        setSelectedEmail(data.email);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setBodyLoading(false);
    }
  }

  async function toggleStar(e: React.MouseEvent, uid: string, currentlyStarred: boolean) {
    e.stopPropagation();
    try {
      await fetch(`${API}/v1/inbox/star`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
          "x-team-id": getTeamId(),
        },
        body: JSON.stringify({ uid, starred: !currentlyStarred }),
      });
      setEmails((prev) =>
        prev.map((item) => (item.uid === uid ? { ...item, isStarred: !currentlyStarred } : item))
      );
    } catch (e) {
      console.error(e);
    }
  }

  async function generateAiSummary() {
    if (!selectedEmail || (!selectedEmail.text && !selectedEmail.html)) return;
    setAiLoading(true);
    try {
      const res = await fetch(`${API}/v1/inbox/ai-summary`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
          "x-team-id": getTeamId(),
        },
        body: JSON.stringify({
          content: selectedEmail.text || selectedEmail.html,
        }),
      });
      const data = await res.json();
      if (data.summary) {
        setAiSummary(data.summary);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  }

  async function generateAiReplies() {
    if (!selectedEmail || (!selectedEmail.text && !selectedEmail.html)) return;
    setAiLoading(true);
    try {
      const res = await fetch(`${API}/v1/inbox/ai-reply`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
          "x-team-id": getTeamId(),
        },
        body: JSON.stringify({
          content: selectedEmail.text || selectedEmail.html,
          subject: selectedEmail.subject,
        }),
      });
      const data = await res.json();
      if (data.replies && Array.isArray(data.replies)) {
        setAiReplies(data.replies);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSendReply() {
    if (!replyText.trim() || !selectedEmail || !selectedIdentity) return;
    setSendingReply(true);
    try {
      const toRecipient =
        selectedEmail.from && selectedEmail.from !== selectedIdentity.email
          ? selectedEmail.from
          : selectedEmail.to;

      const res = await fetch(`${API}/v1/inbox/send`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
          "x-team-id": getTeamId(),
        },
        body: JSON.stringify({
          identityId: selectedIdentity.id,
          to: toRecipient,
          subject: selectedEmail.subject?.startsWith("Re:")
            ? selectedEmail.subject
            : `Re: ${selectedEmail.subject || ""}`,
          text: replyText,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setReplySuccess(true);
        setReplyText("");
        setReplyOpen(false);
        setTimeout(() => setReplySuccess(false), 4000);
        fetchEmails();
      } else {
        alert(data.error || "Failed to send reply");
      }
    } catch (e) {
      console.error(e);
      alert("Network error sending reply");
    } finally {
      setSendingReply(false);
    }
  }

  async function handleQuickCompose(e: React.FormEvent) {
    e.preventDefault();
    if (!composeTo || !composeSubject || !selectedIdentity) return;
    setSendingCompose(true);
    setComposeError("");
    try {
      const res = await fetch(`${API}/v1/inbox/send`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
          "x-team-id": getTeamId(),
        },
        body: JSON.stringify({
          identityId: selectedIdentity.id,
          to: composeTo.trim(),
          subject: composeSubject.trim(),
          text: composeBody,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowComposeModal(false);
        setComposeTo("");
        setComposeSubject("");
        setComposeBody("");
        fetchEmails();
      } else {
        setComposeError(data.error || "Failed to send email");
      }
    } catch (e: any) {
      console.error(e);
      setComposeError(e.message || "Network error sending email");
    } finally {
      setSendingCompose(false);
    }
  }

  const filteredIdentities = identities.filter((i) => {
    const q = identitySearch.toLowerCase();
    return (
      i.fromName.toLowerCase().includes(q) ||
      i.email.toLowerCase().includes(q) ||
      (i.domain && i.domain.toLowerCase().includes(q))
    );
  });

  const filteredEmails = emails.filter((item) => {
    const q = searchQuery.toLowerCase();
    return (
      item.subject?.toLowerCase().includes(q) ||
      item.from?.toLowerCase().includes(q) ||
      item.fromName?.toLowerCase().includes(q) ||
      item.to?.toLowerCase().includes(q)
    );
  });

  // ───────────────────────────────────────────────────────────────────────────
  // VIEW 1: IDENTITY SELECTION SCREEN
  // ───────────────────────────────────────────────────────────────────────────
  if (!selectedIdentity) {
    return (
      <div className="max-w-4xl mx-auto w-full py-6 px-4 space-y-6 animate-fade-in">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-gray-900 text-white">
                Mailboxes
              </span>
              <span className="text-xs text-gray-400 font-medium">Native Email Delivery Engine</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900 mt-1">
              Select Sender Identity
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Choose an identity to open its conversation inbox, view sent and received emails, and send replies.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {identities.length > 3 && (
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Filter identities..."
                  value={identitySearch}
                  onChange={(e) => setIdentitySearch(e.target.value)}
                  className="input text-xs pl-7.5 py-1.5 w-40 rounded-lg bg-white shadow-xs"
                />
              </div>
            )}

            <Link
              href="/dashboard/senders"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gray-900 text-white hover:bg-black transition-colors shadow-xs"
            >
              <Plus size={13} /> New Sender Identity
            </Link>
          </div>
        </div>

        {/* Loading State */}
        {loadingIdentities ? (
          <div className="py-16 flex flex-col items-center justify-center text-center">
            <RefreshCw size={20} className="animate-spin text-gray-900 mb-2.5" />
            <p className="text-xs text-gray-400 font-medium">Loading sender identities...</p>
          </div>
        ) : identities.length === 0 ? (
          /* Empty State */
          <div className="glass-card rounded-2xl p-8 text-center max-w-md mx-auto border border-gray-200 shadow-xs space-y-3.5 bg-white">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto text-gray-400">
              <Mail size={22} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">No Sender Identities Found</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Before you can use the inbox to send and receive emails, you need to create a sender identity under your verified domain.
              </p>
            </div>
            <div className="pt-1">
              <Link
                href="/dashboard/senders"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-gray-900 text-white hover:bg-black transition-colors"
              >
                <Plus size={13} /> Create Sender Identity
              </Link>
            </div>
          </div>
        ) : (
          /* Grid of Sender Identities */
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[11px] text-gray-400">
              <span className="font-semibold uppercase tracking-wider">
                Available Identities ({filteredIdentities.length})
              </span>
              <span>Click any mailbox to open its thread view</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredIdentities.map((identity) => {
                const initial = (identity.fromName || identity.email || "Q").charAt(0).toUpperCase();
                const isCopied = copiedEmail === identity.email;

                return (
                  <div
                    key={identity.id}
                    onClick={() => handleSelectIdentity(identity)}
                    className="group relative rounded-xl p-4 bg-white border border-gray-200/90 hover:border-gray-900 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2.5">
                      {/* Top Row: Avatar + Name/Email + Badge */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-gray-900 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0 group-hover:scale-105 transition-transform">
                            {initial}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-gray-900 group-hover:text-black truncate leading-snug">
                              {identity.fromName}
                            </h3>
                            <div className="flex items-center gap-1 mt-0.5">
                              <span className="text-xs font-mono text-gray-500 truncate">
                                {identity.email}
                              </span>
                              <button
                                onClick={(e) => copyToClipboard(identity.email, e)}
                                className="text-gray-400 hover:text-black transition-colors p-0.5"
                                title="Copy email"
                              >
                                {isCopied ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
                              </button>
                            </div>
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 shrink-0">
                          <ShieldCheck size={10} /> Verified
                        </span>
                      </div>

                      {/* Reply-To Routing (Compact metadata pill) */}
                      {identity.replyTo && (
                        <div className="flex items-center gap-1.5 text-[11px] text-gray-600 bg-gray-50/80 border border-gray-100 rounded-lg px-2.5 py-1.5">
                          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider shrink-0">
                            Reply-To
                          </span>
                          <span className="text-gray-300">|</span>
                          <span className="font-mono text-gray-700 truncate text-[11px]">
                            {identity.replyTo}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500 group-hover:text-gray-900 transition-colors">
                      <span className="flex items-center gap-1.5 text-[11px]">
                        <InboxIcon size={12} className="text-gray-400" />
                        Open Mailbox
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-900 group-hover:translate-x-0.5 transition-transform">
                        View Threads <ArrowRight size={12} />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // VIEW 2: DEDICATED IDENTITY INBOX SCREEN (Maximized Viewport & Gmail Flow)
  // ───────────────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-7xl mx-auto w-full h-[calc(100vh-80px)] flex flex-col pb-1 animate-fade-in">
      {/* Main Mail Container (3-Column Layout with Integrated Headers) */}
      <div className="flex-1 rounded-2xl overflow-hidden flex border border-gray-200 bg-white shadow-xs min-h-0">
        {/* Left Column: Sidebar (Folders + Compose + Switcher) */}
        <aside
          className={`border-r border-gray-200 bg-gray-50/70 shrink-0 flex flex-col justify-between transition-all duration-200 ease-in-out ${
            sidebarCollapsed ? "w-14 p-2" : "w-52 p-3"
          }`}
        >
          <div className="space-y-2.5">
            {/* Top Switcher & Back Button */}
            <div className="flex items-center gap-1.5 pb-2 border-b border-gray-200/80">
              <button
                onClick={handleBackToIdentities}
                className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 text-gray-600 transition-colors shadow-2xs shrink-0"
                title="Back to All Mailboxes"
              >
                <ArrowLeft size={14} />
              </button>

              {!sidebarCollapsed ? (
                <div className="relative flex-1 min-w-0" ref={dropdownRef}>
                  <button
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="w-full flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border border-gray-200 bg-white hover:border-gray-400 shadow-2xs transition-colors"
                  >
                    <div className="truncate text-left">
                      <div className="text-[11px] font-bold text-gray-900 truncate leading-tight">
                        {selectedIdentity.fromName}
                      </div>
                      <div className="text-[9px] font-mono text-gray-400 truncate leading-tight">
                        {selectedIdentity.email}
                      </div>
                    </div>
                    <ChevronDown size={11} className="text-gray-400 shrink-0" />
                  </button>

                  {showDropdown && (
                    <div className="absolute left-0 mt-1 w-72 bg-white rounded-xl shadow-xl border border-gray-200 p-1.5 z-50 animate-fade-in space-y-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 px-2 py-1">
                        Switch Mailbox Identity
                      </div>
                      {identities.map((idnt) => {
                        const isCurrent = idnt.id === selectedIdentity.id;
                        return (
                          <button
                            key={idnt.id}
                            onClick={() => handleSelectIdentity(idnt)}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors ${
                              isCurrent
                                ? "bg-gray-900 text-white font-medium"
                                : "hover:bg-gray-100 text-gray-800"
                            }`}
                          >
                            <div className="truncate pr-2">
                              <div className="font-semibold leading-snug">{idnt.fromName}</div>
                              <div className={`text-[10px] font-mono truncate ${isCurrent ? "text-gray-300" : "text-gray-400"}`}>
                                {idnt.email}
                              </div>
                            </div>
                            {isCurrent && <Check size={13} className="shrink-0" />}
                          </button>
                        );
                      })}
                      <div className="border-t border-gray-100 pt-1 mt-1">
                        <button
                          onClick={handleBackToIdentities}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-gray-600 hover:text-black hover:bg-gray-50 flex items-center gap-1.5 font-medium"
                        >
                          <Layers size={13} /> View All Mailboxes
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => setSidebarCollapsed(false)}
                  className="p-1 rounded-md text-gray-400 hover:text-gray-700"
                  title="Expand sidebar"
                >
                  <PanelLeft size={14} />
                </button>
              )}
            </div>

            {/* Compose Button */}
            <button
              onClick={() => setShowComposeModal(true)}
              title={sidebarCollapsed ? "Compose New Message" : undefined}
              className={`w-full flex items-center justify-center gap-2 rounded-xl bg-gray-900 text-white hover:bg-black font-semibold text-xs shadow-2xs transition-all ${
                sidebarCollapsed ? "h-9 w-9 mx-auto p-0" : "py-2 px-3"
              }`}
            >
              <Send size={13} />
              {!sidebarCollapsed && <span>Compose</span>}
            </button>

            {/* Folder Navigation */}
            <div className="space-y-0.5 pt-1">
              {!sidebarCollapsed && (
                <div className="flex items-center justify-between px-1.5 pb-1">
                  <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                    Folders
                  </span>
                  <button
                    onClick={toggleSidebarCollapse}
                    className="p-0.5 rounded text-gray-400 hover:text-gray-700"
                    title="Collapse sidebar"
                  >
                    <PanelLeftClose size={13} />
                  </button>
                </div>
              )}

              {/* All Mail */}
              <button
                onClick={() => setFolder("INBOX")}
                title={sidebarCollapsed ? `All Mail (${emails.length})` : undefined}
                className={`w-full flex items-center rounded-lg text-xs transition-colors ${
                  sidebarCollapsed
                    ? "justify-center h-8 w-8 mx-auto relative"
                    : "justify-between px-2.5 py-1.5"
                } ${
                  folder === "INBOX"
                    ? "bg-gray-200/80 text-gray-900 font-semibold"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 font-medium"
                }`}
              >
                <div className="flex items-center gap-2">
                  <InboxIcon size={14} className={folder === "INBOX" ? "text-gray-900" : "text-gray-500"} />
                  {!sidebarCollapsed && <span>All Mail</span>}
                </div>
                {emails.length > 0 && folder === "INBOX" && (
                  sidebarCollapsed ? (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-blue-600" />
                  ) : (
                    <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-gray-300/80 text-gray-800">
                      {emails.length}
                    </span>
                  )
                )}
              </button>

              {/* Sent */}
              <button
                onClick={() => setFolder("sent")}
                title={sidebarCollapsed ? "Sent" : undefined}
                className={`w-full flex items-center rounded-lg text-xs transition-colors ${
                  sidebarCollapsed
                    ? "justify-center h-8 w-8 mx-auto relative"
                    : "justify-between px-2.5 py-1.5"
                } ${
                  folder === "sent"
                    ? "bg-gray-200/80 text-gray-900 font-semibold"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 font-medium"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Send size={14} className={folder === "sent" ? "text-gray-900" : "text-gray-500"} />
                  {!sidebarCollapsed && <span>Sent</span>}
                </div>
              </button>

              {/* Received */}
              <button
                onClick={() => setFolder("received")}
                title={sidebarCollapsed ? "Received" : undefined}
                className={`w-full flex items-center rounded-lg text-xs transition-colors ${
                  sidebarCollapsed
                    ? "justify-center h-8 w-8 mx-auto relative"
                    : "justify-between px-2.5 py-1.5"
                } ${
                  folder === "received"
                    ? "bg-gray-200/80 text-gray-900 font-semibold"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 font-medium"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Mail size={14} className={folder === "received" ? "text-gray-900" : "text-gray-500"} />
                  {!sidebarCollapsed && <span>Received</span>}
                </div>
              </button>

              {/* Starred */}
              <button
                onClick={() => setFolder("starred")}
                title={sidebarCollapsed ? "Starred" : undefined}
                className={`w-full flex items-center rounded-lg text-xs transition-colors ${
                  sidebarCollapsed
                    ? "justify-center h-8 w-8 mx-auto relative"
                    : "justify-between px-2.5 py-1.5"
                } ${
                  folder === "starred"
                    ? "bg-gray-200/80 text-gray-900 font-semibold"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 font-medium"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Star
                    size={14}
                    className={folder === "starred" ? "text-amber-500 fill-amber-500" : "text-gray-500"}
                  />
                  {!sidebarCollapsed && <span>Starred</span>}
                </div>
              </button>
            </div>
          </div>

          {/* Bottom Active Mailbox Mini Pill */}
          {!sidebarCollapsed && (
            <div className="p-2 rounded-lg bg-white border border-gray-200 text-xs shadow-2xs space-y-0.5">
              <div className="text-[9px] uppercase font-bold text-gray-400 tracking-wider">Active Mailbox</div>
              <div className="font-semibold text-gray-900 truncate text-[11px]">
                {selectedIdentity.fromName}
              </div>
              <div className="text-[10px] font-mono text-gray-500 truncate">
                {selectedIdentity.email}
              </div>
            </div>
          )}
        </aside>

        {/* Center Column: Thread List */}
        <div className="w-72 lg:w-80 border-r border-gray-200 flex flex-col bg-white shrink-0 min-h-0">
          {/* Search Header + Refresh */}
          <div className="p-2 border-b border-gray-100 bg-gray-50/50 flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search mail..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-7.5 pr-7 py-1.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-gray-900 shadow-2xs transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={12} />
                </button>
              )}
            </div>
            <button
              onClick={fetchEmails}
              className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 text-gray-600 shadow-2xs transition-colors shrink-0"
              title="Refresh mailbox"
            >
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
            </button>
          </div>

          {/* Thread Rows List */}
          <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
            {loading ? (
              <div className="p-8 text-center text-xs text-gray-400">
                <RefreshCw size={14} className="animate-spin mx-auto mb-2 text-gray-900" />
                Loading conversations...
              </div>
            ) : filteredEmails.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400 space-y-1.5">
                <InboxIcon size={24} className="mx-auto text-gray-300" />
                <p className="font-semibold text-gray-700">No emails found</p>
                <p className="text-[11px] text-gray-400 max-w-xs mx-auto">
                  Messages sent from or addressed to <span className="font-mono text-gray-600">{selectedIdentity.email}</span> will appear here.
                </p>
              </div>
            ) : (
              filteredEmails.map((item) => {
                const isSelected = selectedEmailUid === item.uid;
                const isOutbound = item.direction === "outbound";

                return (
                  <div
                    key={item.uid}
                    onClick={() => openEmail(item.uid)}
                    className={`w-full text-left px-3 py-2.5 transition-colors cursor-pointer relative group ${
                      isSelected
                        ? "bg-blue-50/70 border-l-3 border-blue-600"
                        : "hover:bg-gray-50/80"
                    }`}
                  >
                    {/* Row 1: Sender / Recipient + Date */}
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isOutbound ? "bg-blue-500" : "bg-emerald-500"
                          }`}
                          title={isOutbound ? "Sent" : "Received"}
                        />
                        <span className="font-semibold text-xs text-gray-900 truncate">
                          {isOutbound
                            ? `To: ${item.to || "Recipient"}`
                            : `From: ${item.fromName || item.from || "Sender"}`}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => toggleStar(e, item.uid, !!item.isStarred)}
                          className="text-gray-300 hover:text-amber-500 transition-colors p-0.5"
                        >
                          <Star
                            size={12}
                            className={item.isStarred ? "text-amber-500 fill-amber-500" : ""}
                          />
                        </button>
                        <span className="text-[10px] text-gray-400 whitespace-nowrap">
                          {new Date(item.date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Row 2: Subject */}
                    <div className="font-medium text-xs text-gray-800 truncate mb-1">
                      {item.subject || "(No subject)"}
                    </div>

                    {/* Row 3: Status micro-badges + time */}
                    <div className="flex items-center justify-between text-[10px] text-gray-400 mt-1">
                      <div className="flex items-center gap-1.5">
                        {item.status && (
                          <span
                            className={`px-1.5 py-0.2 rounded font-semibold uppercase text-[9px] ${
                              item.status === "delivered"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : item.status === "queued"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : item.status === "failed"
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {item.status}
                          </span>
                        )}

                        {item.openCount && item.openCount > 0 ? (
                          <span className="text-blue-600 font-medium flex items-center gap-0.5 text-[10px]">
                            <Eye size={10} /> Opened
                          </span>
                        ) : null}
                      </div>

                      <span className="text-[10px] text-gray-400 font-mono">
                        {new Date(item.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Gmail-Style Maximized Email Reader & Conversation */}
        <div className="flex-1 flex flex-col bg-white overflow-hidden min-h-0">
          {bodyLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <LogoLoader fullPage text="Loading message..." />
            </div>
          ) : selectedEmail ? (
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              {/* Header / Subject Bar - Compact (Only ~55px) */}
              <div className="px-5 py-3 border-b border-gray-100 shrink-0 bg-white">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <h2 className="text-base font-bold text-gray-900 truncate leading-snug">
                    {selectedEmail.subject || "(No Subject)"}
                  </h2>

                  {/* AI Quick Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={generateAiSummary}
                      disabled={aiLoading}
                      className="px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-2xs"
                      title="Summarize email with AI"
                    >
                      <Sparkles size={11} /> {aiLoading ? "Thinking..." : "AI Summary"}
                    </button>
                    <button
                      onClick={generateAiReplies}
                      disabled={aiLoading}
                      className="px-2.5 py-1 rounded-lg border border-purple-200 bg-purple-50/70 text-purple-700 hover:bg-purple-100 text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-2xs"
                      title="Generate quick reply suggestions"
                    >
                      <Sparkles size={11} /> Smart Replies
                    </button>
                  </div>
                </div>

                {/* Sender Details Row - Compact */}
                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 text-white flex items-center justify-center font-bold text-[11px] shrink-0 shadow-2xs">
                      {(selectedEmail.fromName || selectedEmail.from || "S").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-gray-900 text-xs">
                          {selectedEmail.fromName || selectedEmail.from}
                        </span>
                        <span className="text-gray-400 font-mono text-[11px]">
                          &lt;{selectedEmail.from}&gt;
                        </span>
                      </div>
                      <div className="text-gray-500 text-[11px] flex items-center gap-1.5">
                        <span>to <span className="font-mono text-gray-700">{selectedEmail.to}</span></span>
                        {selectedEmail.replyTo && (
                          <>
                            <span className="text-gray-300">•</span>
                            <span>reply-to: <span className="font-mono text-gray-700">{selectedEmail.replyTo}</span></span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <div className="text-[11px] text-gray-400">
                      {selectedEmail.date ? new Date(selectedEmail.date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : ""}
                    </div>
                    {selectedEmail.status && (
                      <span className="inline-block px-1.5 py-0.2 rounded font-semibold uppercase text-[9px] border bg-emerald-50 text-emerald-700 border-emerald-200">
                        {selectedEmail.status}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Email Content Body & Reply Flow - Full Height Scrollable */}
              <div className="flex-1 overflow-y-auto px-6 py-5 bg-white space-y-4">
                {/* AI Summary Banner - Dismissible */}
                {aiSummary && (
                  <div className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-50/90 to-purple-50/90 border border-indigo-100 text-xs text-indigo-950 animate-fade-in space-y-1.5 relative">
                    <div className="flex items-center justify-between">
                      <div className="font-semibold flex items-center gap-1.5 text-indigo-900">
                        <Sparkles size={13} className="text-indigo-600" /> Conversation Summary
                      </div>
                      <button
                        onClick={() => setAiSummary("")}
                        className="text-indigo-400 hover:text-indigo-700 p-0.5 rounded transition-colors"
                        title="Dismiss summary"
                      >
                        <X size={13} />
                      </button>
                    </div>
                    <p className="leading-relaxed whitespace-pre-wrap text-[11px] text-indigo-950/90 font-sans">
                      {aiSummary}
                    </p>
                  </div>
                )}

                {/* Email Body HTML/Text */}
                <div
                  className="prose max-w-none text-sm text-gray-800 font-normal leading-relaxed min-h-[140px]"
                  dangerouslySetInnerHTML={{ __html: selectedEmail.html || `<p>${selectedEmail.text || ""}</p>` }}
                />

                {/* AI Smart Replies Suggestions - Placed intuitively right above reply box */}
                {aiReplies.length > 0 && (
                  <div className="pt-6 border-t border-gray-100 space-y-2">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                      <Sparkles size={11} className="text-purple-500" /> Suggested Quick Replies:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {aiReplies.map((reply, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            setReplyText(reply);
                            setReplyOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-full border border-purple-200 bg-purple-50/60 hover:bg-purple-100 text-xs text-purple-900 font-medium shadow-2xs transition-all text-left"
                        >
                          "{reply}"
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Gmail-Style Reply Section */}
                <div className="pt-4 border-t border-gray-100">
                  {replySuccess && (
                    <div className="mb-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-1.5 font-medium animate-fade-in">
                      <CheckCircle2 size={14} /> Reply sent successfully!
                    </div>
                  )}

                  {!replyOpen ? (
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setReplyOpen(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-400 text-xs font-semibold text-gray-700 shadow-2xs transition-all"
                      >
                        <Reply size={13} className="text-gray-500" />
                        Reply to {selectedEmail.from || selectedEmail.to}
                      </button>
                      <span className="text-xs text-gray-400">
                        Sending as <strong className="text-gray-700">{selectedIdentity.fromName}</strong> ({selectedIdentity.email})
                      </span>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-gray-300 bg-white shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2 focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900 transition-all">
                      <div className="px-3.5 py-2 bg-gray-50/90 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Reply size={12} className="text-gray-400" />
                          Replying to <span className="font-mono text-gray-800 font-semibold">{selectedEmail.from || selectedEmail.to}</span>
                        </span>
                        <button
                          onClick={() => {
                            setReplyOpen(false);
                            setReplyText("");
                          }}
                          className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-200/50 transition-colors"
                          title="Discard reply"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <textarea
                        autoFocus
                        rows={4}
                        placeholder="Write your reply..."
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        className="w-full text-xs p-3.5 bg-white focus:outline-none resize-none leading-relaxed"
                      />
                      <div className="px-3.5 py-2.5 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between">
                        <span className="text-[11px] text-gray-400">
                          via &lt;{selectedIdentity.email}&gt;
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setReplyOpen(false);
                              setReplyText("");
                            }}
                            className="px-2.5 py-1.5 text-xs text-gray-500 hover:text-gray-700 font-medium"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleSendReply}
                            disabled={sendingReply || !replyText.trim()}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-gray-900 text-white hover:bg-black disabled:opacity-40 transition-colors shadow-xs"
                          >
                            <Reply size={12} /> {sendingReply ? "Sending..." : "Send Reply"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-400">
              <Mail size={32} className="text-gray-300 mb-2" />
              <p className="text-sm font-semibold text-gray-800">No conversation selected</p>
              <p className="text-xs text-gray-400 max-w-xs mt-0.5">
                Select an email from the list to view the full message, generate AI summaries, and send replies.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Compose Modal */}
      {showComposeModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-bold text-gray-900">New Message</h3>
                <p className="text-xs text-gray-500">
                  Sending as <span className="font-bold text-gray-800">{selectedIdentity.fromName}</span> ({selectedIdentity.email})
                </p>
              </div>
              <button
                onClick={() => setShowComposeModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {composeError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-200">
                {composeError}
              </div>
            )}

            <form onSubmit={handleQuickCompose} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">To</label>
                <input
                  type="email"
                  placeholder="recipient@example.com"
                  value={composeTo}
                  onChange={(e) => setComposeTo(e.target.value)}
                  required
                  className="input w-full text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Subject</label>
                <input
                  type="text"
                  placeholder="Email Subject"
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  required
                  className="input w-full text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Message</label>
                <textarea
                  rows={8}
                  placeholder="Write your email message..."
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  required
                  className="input w-full text-xs resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowComposeModal(false)}
                  className="btn-secondary px-3 py-2 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingCompose}
                  className="btn-primary flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl"
                >
                  <Send size={13} /> {sendingCompose ? "Sending..." : "Send Message"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
