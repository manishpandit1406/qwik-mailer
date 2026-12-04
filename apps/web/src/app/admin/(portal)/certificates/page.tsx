"use client";

import { useState, useEffect, useCallback } from "react";
import {
  BadgeCheck,
  Plus,
  Search,
  RefreshCw,
  FileText,
  Download,
  Send,
  Edit3,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  X,
  QrCode,
  Sparkles,
  Loader2,
  Mail,
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface Certificate {
  id: string;
  verifyToken: string;
  certCode: string;
  certTitle: string;
  candidateName: string;
  candidateEmail: string;
  position: string;
  department: string;
  startDate: string;
  endDate: string;
  periodLabel: string;
  duration: string;
  reportingManager: string;
  issuedDate: string;
  pronoun: "he" | "she" | "they";
  contributionsSummary: string | null;
  bodyText: string | null;
  footerNote: string | null;
  status: "draft" | "issued" | "sent" | "revoked";
  sentAt: string | null;
  sentBy: string | null;
  verifyUrl: string;
  createdAt: string;
}

interface SourceCandidate {
  id: string;
  name: string;
  email: string;
  position: string;
  department: string;
  duration: string;
  sourceType: "Offer Letter" | "Applicant";
}

const ROLE_PRESETS: Record<
  string,
  { department: string; contributions: string }
> = {
  "Backend Developer Intern": {
    department: "Software Engineering",
    contributions:
      "backend development, API integration, database operations, server-side logic, debugging, and testing",
  },
  "AI/ML Intern": {
    department: "AI/ML Research & Development",
    contributions:
      "NLP and OCR workflows, LLM integration and RAG pipelines, model evaluation, Python/FastAPI APIs, and technical documentation",
  },
  "Full-Stack Web Intern": {
    department: "Product & Full-Stack Engineering",
    contributions:
      "frontend engineering (React, Next.js, TypeScript), REST API development, PostgreSQL schema work, and production deployments",
  },
  "UI/UX Design Intern": {
    department: "Product Design & Experience",
    contributions:
      "user flow architecture, interface design systems, responsive prototyping in Figma, and design QA collaboration",
  },
  "Video Editor Intern": {
    department: "Creative & Media",
    contributions:
      "video editing, motion graphics, sound balancing, visual storytelling, and digital media production",
  },
};

function todayIssuedShort(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function statusStyle(status: string): string {
  switch (status) {
    case "sent":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "issued":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "revoked":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
}

export default function AdminCertificatesPage() {
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [nextCertCode, setNextCertCode] = useState("SL-2026-IC-032");
  const [sources, setSources] = useState<SourceCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sourceSearch, setSourceSearch] = useState("");
  const [form, setForm] = useState({
    certCode: "",
    certTitle: "CERTIFICATE OF INTERNSHIP",
    candidateName: "",
    candidateEmail: "",
    position: "AI/ML Intern",
    department: "AI/ML Research & Development",
    startDate: "1 October 2026",
    endDate: "30 November 2026",
    periodLabel: "01 Oct 2026 - 30 Nov 2026",
    duration: "2 Months (Full Tenure)",
    reportingManager: "Sankalp Singh",
    issuedDate: todayIssuedShort(),
    pronoun: "he" as "he" | "she" | "they",
    contributionsSummary: ROLE_PRESETS["AI/ML Intern"].contributions,
    bodyText: "",
    footerNote: "",
    status: "draft" as Certificate["status"],
  });

  const [pdfPreview, setPdfPreview] = useState<{ cert: Certificate; blobUrl: string } | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  const [sendModal, setSendModal] = useState<{
    cert: Certificate;
    fromEmail: string;
    replyTo: string;
    bcc: string;
    subject: string;
    html: string;
    sending: boolean;
  } | null>(null);

  const showToast = (type: "ok" | "err", msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4500);
  };

  const fetchCertificates = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("mf_access_token");
      const params = new URLSearchParams({
        ...(search.trim() && { search: search.trim() }),
        ...(statusFilter !== "all" && { status: statusFilter }),
      });
      const res = await fetch(`${API}/v1/admin/internship-certificates?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        setCerts(json.data || []);
        if (json.nextCertCode) setNextCertCode(json.nextCertCode);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  const fetchSources = useCallback(async () => {
    try {
      const token = localStorage.getItem("mf_access_token");
      const res = await fetch(`${API}/v1/admin/internship-certificates/sources`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) setSources(json.data || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchCertificates();
  }, [fetchCertificates]);

  useEffect(() => {
    fetchSources();
  }, [fetchSources]);

  const openNewModal = () => {
    setEditingId(null);
    setSourceSearch("");
    setForm({
      certCode: nextCertCode,
      certTitle: "CERTIFICATE OF INTERNSHIP",
      candidateName: "",
      candidateEmail: "",
      position: "AI/ML Intern",
      department: ROLE_PRESETS["AI/ML Intern"].department,
      startDate: "1 October 2026",
      endDate: "30 November 2026",
      periodLabel: "01 Oct 2026 - 30 Nov 2026",
      duration: "2 Months (Full Tenure)",
      reportingManager: "Sankalp Singh",
      issuedDate: todayIssuedShort(),
      pronoun: "he",
      contributionsSummary: ROLE_PRESETS["AI/ML Intern"].contributions,
      bodyText: "",
      footerNote: "",
      status: "draft",
    });
    setEditorOpen(true);
  };

  const openEditModal = (cert: Certificate) => {
    setEditingId(cert.id);
    setSourceSearch("");
    setForm({
      certCode: cert.certCode,
      certTitle: cert.certTitle,
      candidateName: cert.candidateName,
      candidateEmail: cert.candidateEmail,
      position: cert.position,
      department: cert.department,
      startDate: cert.startDate,
      endDate: cert.endDate,
      periodLabel: cert.periodLabel,
      duration: cert.duration,
      reportingManager: cert.reportingManager,
      issuedDate: cert.issuedDate,
      pronoun: cert.pronoun || "he",
      contributionsSummary: cert.contributionsSummary || "",
      bodyText: cert.bodyText || "",
      footerNote: cert.footerNote || "",
      status: cert.status,
    });
    setEditorOpen(true);
  };

  const applySource = (src: SourceCandidate) => {
    let presetKey = "Full-Stack Web Intern";
    const lower = src.position.toLowerCase();
    if (lower.includes("ai") || lower.includes("ml")) presetKey = "AI/ML Intern";
    else if (lower.includes("backend")) presetKey = "Backend Developer Intern";
    else if (lower.includes("ui") || lower.includes("design")) presetKey = "UI/UX Design Intern";
    else if (lower.includes("video")) presetKey = "Video Editor Intern";

    const preset = ROLE_PRESETS[presetKey];
    setForm((prev) => ({
      ...prev,
      candidateName: src.name,
      candidateEmail: src.email,
      position: src.position || presetKey,
      department: src.department || preset.department,
      duration: src.duration || prev.duration,
      contributionsSummary: preset.contributions,
    }));
  };

  const applyPreset = (roleTitle: string) => {
    const p = ROLE_PRESETS[roleTitle];
    if (!p) return;
    setForm((prev) => ({
      ...prev,
      position: roleTitle,
      department: p.department,
      contributionsSummary: p.contributions,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const token = localStorage.getItem("mf_access_token");
      const payload = {
        certCode: form.certCode.trim() || undefined,
        certTitle: form.certTitle,
        candidateName: form.candidateName,
        candidateEmail: form.candidateEmail,
        position: form.position,
        department: form.department,
        startDate: form.startDate,
        endDate: form.endDate,
        periodLabel: form.periodLabel,
        duration: form.duration,
        reportingManager: form.reportingManager,
        issuedDate: form.issuedDate,
        pronoun: form.pronoun,
        contributionsSummary: form.contributionsSummary || null,
        bodyText: form.bodyText || null,
        footerNote: form.footerNote || null,
        status: form.status,
      };

      const url = editingId
        ? `${API}/v1/admin/internship-certificates/${editingId}`
        : `${API}/v1/admin/internship-certificates`;
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        setEditorOpen(false);
        showToast("ok", editingId ? "Certificate updated." : `Created ${json.data.certCode}.`);
        fetchCertificates();
      } else {
        showToast("err", json.error || "Failed to save certificate.");
      }
    } catch {
      showToast("err", "Network error while saving certificate.");
    } finally {
      setSaving(false);
    }
  };

  const handlePreviewPdf = async (cert: Certificate, download = false) => {
    try {
      setPdfLoading(true);
      const token = localStorage.getItem("mf_access_token");
      const res = await fetch(
        `${API}/v1/admin/internship-certificates/${cert.id}/pdf${download ? "?download=1" : ""}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error("PDF fetch failed");
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);

      if (download) {
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = `${cert.candidateName.trim().replace(/\s+/g, "_")}_SeptetLabs_Certificate_${cert.certCode}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
      } else {
        setPdfPreview({ cert, blobUrl });
      }
    } catch {
      showToast("err", "Could not generate/load certificate PDF.");
    } finally {
      setPdfLoading(false);
    }
  };

  const openSendModal = async (cert: Certificate) => {
    try {
      const token = localStorage.getItem("mf_access_token");
      const res = await fetch(`${API}/v1/admin/internship-certificates/${cert.id}/email-preview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      setSendModal({
        cert,
        fromEmail: json.data.from || "hello@septetlabs.in",
        replyTo: json.data.replyTo || "contact@septetlabs.in",
        bcc: "work.manishpandit1406@gmail.com",
        subject: json.data.subject,
        html: json.data.html,
        sending: false,
      });
    } catch {
      showToast("err", "Could not load certificate email preview.");
    }
  };

  const handleSendEmail = async () => {
    if (!sendModal) return;
    try {
      setSendModal((prev) => (prev ? { ...prev, sending: true } : null));
      const token = localStorage.getItem("mf_access_token");
      const res = await fetch(
        `${API}/v1/admin/internship-certificates/${sendModal.cert.id}/send`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fromEmail: sendModal.fromEmail,
            replyTo: sendModal.replyTo,
            bcc: sendModal.bcc,
            subject: sendModal.subject,
          }),
        }
      );
      const json = await res.json();
      if (json.success) {
        showToast("ok", `Certificate sent to ${sendModal.cert.candidateEmail}!`);
        setSendModal(null);
        fetchCertificates();
      } else {
        showToast("err", json.error || "Failed to send email.");
        setSendModal((prev) => (prev ? { ...prev, sending: false } : null));
      }
    } catch {
      showToast("err", "Failed to send certificate email.");
      setSendModal((prev) => (prev ? { ...prev, sending: false } : null));
    }
  };

  const handleStatusChange = async (cert: Certificate, status: Certificate["status"]) => {
    try {
      const token = localStorage.getItem("mf_access_token");
      const res = await fetch(`${API}/v1/admin/internship-certificates/${cert.id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (json.success) {
        fetchCertificates();
        showToast("ok", `${cert.certCode} marked as ${status}.`);
      }
    } catch {
      showToast("err", "Failed to update status.");
    }
  };

  const handleDelete = async (cert: Certificate) => {
    if (!confirm(`Delete certificate ${cert.certCode} for ${cert.candidateName}?`)) return;
    try {
      const token = localStorage.getItem("mf_access_token");
      const res = await fetch(`${API}/v1/admin/internship-certificates/${cert.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        showToast("ok", `Deleted ${cert.certCode}.`);
        fetchCertificates();
      }
    } catch {
      showToast("err", "Failed to delete certificate.");
    }
  };

  const copyVerifyUrl = (cert: Certificate) => {
    navigator.clipboard.writeText(cert.verifyUrl);
    setCopiedId(cert.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredSources = sourceSearch.trim()
    ? sources.filter(
        (s) =>
          s.name.toLowerCase().includes(sourceSearch.toLowerCase()) ||
          s.email.toLowerCase().includes(sourceSearch.toLowerCase()) ||
          s.position.toLowerCase().includes(sourceSearch.toLowerCase())
      )
    : sources.slice(0, 10);

  return (
    <div className="max-w-7xl mx-auto w-full space-y-6 pb-12">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-lg text-xs font-semibold ${
            toast.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-gray-900 flex items-center gap-2.5">
            <BadgeCheck className="text-indigo-600" size={24} />
            <span>Septet Labs Certificate System</span>
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Issue official landscape Internship Certificates with private QR verification (<span className="font-mono text-gray-700">septetlabs.in/verify/cert/...</span>) and send directly via email.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchCertificates}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 shadow-2xs transition-all"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
          <button
            onClick={openNewModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-all"
          >
            <Plus size={14} />
            <span>New Certificate</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Total Certificates</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">{certs.length}</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Issued / Sent</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            {certs.filter((c) => c.status === "issued" || c.status === "sent").length}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Drafts Ready</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">
            {certs.filter((c) => c.status === "draft").length}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Next Cert ID</div>
          <div className="text-lg font-mono font-bold text-indigo-600 mt-1.5">{nextCertCode}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by candidate name, email, certificate ID, or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-gray-500 font-medium">Status:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-700 focus:outline-none"
          >
            <option value="all">All</option>
            <option value="draft">Draft</option>
            <option value="issued">Issued</option>
            <option value="sent">Sent</option>
            <option value="revoked">Revoked</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                <th className="py-3 px-4">Certificate ID</th>
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4">Position &amp; Department</th>
                <th className="py-3 px-4">Tenure &amp; Manager</th>
                <th className="py-3 px-4">QR Verify</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    Loading certificates...
                  </td>
                </tr>
              ) : certs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    No certificates found. Click &ldquo;New Certificate&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                certs.map((cert) => (
                  <tr key={cert.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-gray-900 whitespace-nowrap">
                      {cert.certCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-gray-900">{cert.candidateName}</div>
                      <div className="text-[11px] text-gray-500">{cert.candidateEmail}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-gray-900">{cert.position}</div>
                      <div className="text-[11px] text-gray-500">{cert.department}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-gray-800">{cert.periodLabel}</div>
                      <div className="text-[11px] text-gray-500">
                        {cert.duration} &bull; Mgr: {cert.reportingManager}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <a
                          href={cert.verifyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline"
                        >
                          <QrCode size={12} />
                          <span>Verify</span>
                          <ExternalLink size={10} />
                        </a>
                        <button
                          onClick={() => copyVerifyUrl(cert)}
                          title="Copy Verification URL"
                          className="p-1 text-gray-400 hover:text-gray-700"
                        >
                          {copiedId === cert.id ? (
                            <Check size={12} className="text-emerald-600" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={cert.status}
                        onChange={(e) =>
                          handleStatusChange(cert, e.target.value as Certificate["status"])
                        }
                        className={`px-2 py-1 rounded-full text-[11px] font-semibold border cursor-pointer focus:outline-none ${statusStyle(
                          cert.status
                        )}`}
                      >
                        <option value="draft">Draft</option>
                        <option value="issued">Issued</option>
                        <option value="sent">Sent</option>
                        <option value="revoked">Revoked</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handlePreviewPdf(cert, false)}
                          title="Preview PDF"
                          className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                        >
                          <FileText size={14} />
                        </button>
                        <button
                          onClick={() => handlePreviewPdf(cert, true)}
                          title="Download PDF"
                          className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                        >
                          <Download size={14} />
                        </button>
                        <button
                          onClick={() => openSendModal(cert)}
                          title="Send Certificate Email"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold text-[11px]"
                        >
                          <Send size={12} />
                          <span>Send</span>
                        </button>
                        <button
                          onClick={() => openEditModal(cert)}
                          title="Edit"
                          className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(cert)}
                          title="Delete"
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-gray-200 max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  {editingId ? "Edit Internship Certificate" : "Create Official Certificate"}
                </h2>
                <p className="text-xs text-gray-500">
                  {editingId
                    ? `Verification link uses private random ID (${certs.find((c) => c.id === editingId)?.verifyUrl || "septetlabs.in/verify/cert/..."})`
                    : "QR code uses a unique unguessable random ID (Certificate ID stays private from enumeration)"}
                </p>
              </div>
              <button onClick={() => setEditorOpen(false)} className="p-1.5 text-gray-400 hover:text-gray-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5">
              {/* Auto-fill from Offer Letters & Applicants */}
              {!editingId && sources.length > 0 && (
                <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-indigo-900 flex items-center gap-1.5">
                      <Sparkles size={13} className="text-indigo-600" />
                      Import from Offer Letters / Applicants
                    </span>
                    <input
                      type="text"
                      value={sourceSearch}
                      onChange={(e) => setSourceSearch(e.target.value)}
                      placeholder="Filter candidate..."
                      className="px-2.5 py-1 text-xs rounded-lg border border-indigo-200 bg-white w-44 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {filteredSources.map((src) => (
                      <button
                        type="button"
                        key={src.id}
                        onClick={() => applySource(src)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 hover:border-indigo-400 text-[11px] font-medium text-gray-800 transition-colors"
                      >
                        {src.name}{" "}
                        <span className="text-indigo-500 font-semibold">[{src.sourceType}]</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Role presets */}
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                  Role Presets
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.keys(ROLE_PRESETS).map((role) => (
                    <button
                      type="button"
                      key={role}
                      onClick={() => applyPreset(role)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                        form.position === role
                          ? "bg-gray-900 text-white border-gray-900"
                          : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Certificate ID</label>
                  <input
                    type="text"
                    required
                    value={form.certCode}
                    onChange={(e) => setForm({ ...form, certCode: e.target.value })}
                    placeholder="SL-2026-IC-032"
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Issued On</label>
                  <input
                    type="text"
                    required
                    value={form.issuedDate}
                    onChange={(e) => setForm({ ...form, issuedDate: e.target.value })}
                    placeholder="04/12/2026"
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Certificate Heading</label>
                  <input
                    type="text"
                    required
                    value={form.certTitle}
                    onChange={(e) => setForm({ ...form, certTitle: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Candidate Full Name *</label>
                  <input
                    type="text"
                    required
                    value={form.candidateName}
                    onChange={(e) => setForm({ ...form, candidateName: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Candidate Email *</label>
                  <input
                    type="email"
                    required
                    value={form.candidateEmail}
                    onChange={(e) => setForm({ ...form, candidateEmail: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Position Held *</label>
                  <input
                    type="text"
                    required
                    value={form.position}
                    onChange={(e) => setForm({ ...form, position: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Department *</label>
                  <input
                    type="text"
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Start Date (Full) *</label>
                  <input
                    type="text"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    placeholder="1 August 2026"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">End Date (Full) *</label>
                  <input
                    type="text"
                    required
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    placeholder="30 September 2026"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Period Label (Summary Strip) *</label>
                  <input
                    type="text"
                    required
                    value={form.periodLabel}
                    onChange={(e) => setForm({ ...form, periodLabel: e.target.value })}
                    placeholder="01 Aug 2026 - 30 Sep 2026"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Total Duration *</label>
                  <input
                    type="text"
                    required
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    placeholder="2 Months (Full Tenure)"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Reporting Manager *</label>
                  <input
                    type="text"
                    required
                    value={form.reportingManager}
                    onChange={(e) => setForm({ ...form, reportingManager: e.target.value })}
                    placeholder="Sankalp Singh"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Pronoun in Paragraph</label>
                  <select
                    value={form.pronoun}
                    onChange={(e) => setForm({ ...form, pronoun: e.target.value as "he" | "she" | "they" })}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white"
                  >
                    <option value="he">he</option>
                    <option value="she">she</option>
                    <option value="they">they</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Key Contributions Summary (inserted into certificate body)
                </label>
                <textarea
                  rows={2}
                  value={form.contributionsSummary}
                  onChange={(e) => setForm({ ...form, contributionsSummary: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Custom Full Body Text (Optional override)
                  </label>
                  <textarea
                    rows={2}
                    value={form.bodyText}
                    onChange={(e) => setForm({ ...form, bodyText: e.target.value })}
                    placeholder="Leave blank to auto-generate standard Septet Labs certificate text"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Footer Right Label (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.footerNote}
                    onChange={(e) => setForm({ ...form, footerNote: e.target.value })}
                    placeholder="Default: Septet Labs"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving && <Loader2 size={13} className="animate-spin" />}
                  <span>{editingId ? "Save Changes" : "Create Certificate"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PDF Preview Modal */}
      {(pdfPreview || pdfLoading) && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 max-w-5xl w-full h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  {pdfPreview
                    ? `${pdfPreview.cert.candidateName} — ${pdfPreview.cert.certCode}`
                    : "Generating Official Certificate PDF..."}
                </h3>
                {pdfPreview && (
                  <p className="text-[11px] text-gray-500">
                    QR Verification URL: <span className="font-mono">{pdfPreview.cert.verifyUrl}</span>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {pdfPreview && (
                  <button
                    onClick={() => handlePreviewPdf(pdfPreview.cert, true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                  >
                    <Download size={13} />
                    <span>Download PDF</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    if (pdfPreview) URL.revokeObjectURL(pdfPreview.blobUrl);
                    setPdfPreview(null);
                  }}
                  className="p-1.5 text-gray-500 hover:text-gray-900"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-gray-100">
              {pdfLoading ? (
                <div className="h-full flex items-center justify-center text-gray-500 text-sm gap-2">
                  <Loader2 size={18} className="animate-spin" />
                  <span>Rendering landscape certificate PDF...</span>
                </div>
              ) : (
                pdfPreview && (
                  <iframe src={pdfPreview.blobUrl} className="w-full h-full border-0" title="Certificate PDF" />
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Send Email Modal */}
      {sendModal && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-gray-200 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Mail size={18} className="text-indigo-600" />
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    Send Internship Certificate — {sendModal.cert.candidateName}
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Attaches {sendModal.cert.certCode} PDF automatically
                  </p>
                </div>
              </div>
              <button onClick={() => setSendModal(null)} className="p-1.5 text-gray-400 hover:text-gray-700">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">From Email</label>
                  <input
                    type="email"
                    value={sendModal.fromEmail}
                    onChange={(e) => setSendModal({ ...sendModal, fromEmail: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">To Recipient</label>
                  <input
                    type="text"
                    readOnly
                    value={sendModal.cert.candidateEmail}
                    className="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-gray-50 text-gray-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">Reply-To</label>
                  <input
                    type="email"
                    value={sendModal.replyTo}
                    onChange={(e) => setSendModal({ ...sendModal, replyTo: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">BCC (Comma separated)</label>
                  <input
                    type="text"
                    value={sendModal.bcc}
                    onChange={(e) => setSendModal({ ...sendModal, bcc: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">Subject</label>
                <input
                  type="text"
                  value={sendModal.subject}
                  onChange={(e) => setSendModal({ ...sendModal, subject: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-lg"
                />
              </div>

              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <div className="bg-gray-50 px-3 py-1.5 border-b border-gray-200 text-[11px] font-semibold text-gray-500">
                  Live Email Preview
                </div>
                <iframe
                  srcDoc={sendModal.html}
                  className="w-full h-80 border-0 bg-white"
                  title="Certificate Email Preview"
                />
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-gray-200 flex items-center justify-end gap-2.5 bg-gray-50">
              <button
                type="button"
                onClick={() => setSendModal(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sendModal.sending}
                onClick={handleSendEmail}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {sendModal.sending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                <span>Send Certificate Email + PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
