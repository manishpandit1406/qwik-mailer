"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Award,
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

interface OfferLetter {
  id: string;
  refCode: string;
  refDisplay: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string | null;
  candidateLocation: string | null;
  position: string;
  department: string;
  workMode: string;
  schedule: string | null;
  duration: string | null;
  stipend: string | null;
  offerDate: string;
  offerDateShort: string;
  effectiveDate: string | null;
  introParagraph: string | null;
  exposureParagraph: string | null;
  arrangementParagraph: string | null;
  responsibilities: string[];
  termsText: string | null;
  status: "draft" | "issued" | "sent" | "accepted" | "revoked";
  sentAt: string | null;
  sentBy: string | null;
  verifyUrl: string;
  createdAt: string;
}

interface ApplicantOption {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  role: string;
  year: string;
  schedule: string;
  duration: string;
  skills: string[];
  project: string;
  source: string;
}

const ROLE_PRESETS: Record<
  string,
  { department: string; workMode: string; responsibilities: string[] }
> = {
  "AI/ML Intern": {
    department: "AI/ML Research & Development",
    workMode: "Part-Time & Remote",
    responsibilities: [
      "Assist in preparing, cleaning, and analysing datasets for NLP, OCR, and AI/ML workflows.",
      "Support development, prompting, testing, and evaluation of LLM/RAG pipelines and ML models.",
      "Collaborate on Python/FastAPI backend integrations and proof-of-concept deployments.",
      "Document experiments, evaluation metrics, architecture notes, and technical findings clearly.",
    ],
  },
  "Full-Stack Web Intern": {
    department: "Product & Full-Stack Engineering",
    workMode: "Part-Time & Remote",
    responsibilities: [
      "Build responsive frontend interfaces using React, Next.js, TypeScript, and Tailwind CSS.",
      "Develop and maintain REST APIs, database schemas, and backend services (Node.js / PostgreSQL).",
      "Participate in code reviews, debugging, and shipping production product features.",
      "Document system architecture, API contracts, and implementation notes cleanly.",
    ],
  },
  "Backend & Systems Intern": {
    department: "Platform & Systems Engineering",
    workMode: "Part-Time & Remote",
    responsibilities: [
      "Design and implement reliable backend APIs, worker queues, and database queries.",
      "Improve system observability, error handling, security checks, and deployment reliability.",
      "Write clean, modular, and maintainable server-side code alongside senior engineers.",
      "Document API workflows, operational procedures, and benchmark results.",
    ],
  },
  "UI/UX Design Intern": {
    department: "Product Design & Experience",
    workMode: "Part-Time & Remote",
    responsibilities: [
      "Design intuitive user flows, wireframes, and high-fidelity UI mockups in Figma.",
      "Maintain consistent typography, spacing, and reusable component design tokens.",
      "Collaborate closely with frontend engineers to verify responsive implementation quality.",
      "Conduct quick usability reviews and iterate designs based on team feedback.",
    ],
  },
  "Freelance Video Editor": {
    department: "Creative & Media",
    workMode: "Freelance & Remote",
    responsibilities: [
      "Edit and assemble video footage according to the approved brief and creative direction.",
      "Add suitable transitions, text, captions, graphics, music, and sound design as required.",
      "Apply colour correction, audio balancing, and final quality checks before delivery.",
      "Submit final files in agreed formats and incorporate mutually agreed revisions.",
    ],
  },
};

function todayFormatted(): { long: string; short: string } {
  const now = new Date();
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return {
    long: `${now.getDate()} ${months[now.getMonth()]} ${yyyy}`,
    short: `${dd} / ${mm} / ${yyyy}`,
  };
}

function statusStyle(status: string): string {
  switch (status) {
    case "sent":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "accepted":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "issued":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "revoked":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
}

export default function AdminOfferLettersPage() {
  const [offers, setOffers] = useState<OfferLetter[]>([]);
  const [nextRef, setNextRef] = useState<{ refCode: string; refDisplay: string }>({
    refCode: "SL-2026-OL-046",
    refDisplay: "SL / 2026 / OL-046",
  });
  const [candidates, setCandidates] = useState<ApplicantOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  // Create / Edit Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [candSearch, setCandSearch] = useState("");
  const [form, setForm] = useState({
    refDisplay: "",
    candidateName: "",
    candidateEmail: "",
    candidatePhone: "",
    candidateLocation: "",
    position: "AI/ML Intern",
    department: "AI/ML Research & Development",
    workMode: "Part-Time & Remote",
    schedule: "15-20 hours/week (Exam-Flexible)",
    duration: "2-3 Months",
    stipend: "",
    offerDate: todayFormatted().long,
    offerDateShort: todayFormatted().short,
    effectiveDate: "",
    introParagraph: "",
    exposureParagraph: "",
    responsibilitiesText: ROLE_PRESETS["AI/ML Intern"].responsibilities.join("\n"),
    termsText: "",
    status: "draft" as OfferLetter["status"],
  });

  // PDF Preview Modal
  const [pdfPreview, setPdfPreview] = useState<{
    offer: OfferLetter;
    blobUrl: string;
  } | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  // Send Email Modal
  const [sendModal, setSendModal] = useState<{
    offer: OfferLetter;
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

  const fetchOffers = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("mf_access_token");
      const params = new URLSearchParams({
        ...(search.trim() && { search: search.trim() }),
        ...(statusFilter !== "all" && { status: statusFilter }),
      });
      const res = await fetch(`${API}/v1/admin/offer-letters?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        setOffers(json.data || []);
        if (json.nextRef) setNextRef(json.nextRef);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  const fetchCandidates = useCallback(async () => {
    try {
      const token = localStorage.getItem("mf_access_token");
      const res = await fetch(`${API}/v1/admin/offer-letters/candidates`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) setCandidates(json.data || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchOffers();
  }, [fetchOffers]);

  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

  const openNewModal = () => {
    const dt = todayFormatted();
    setEditingId(null);
    setCandSearch("");
    setForm({
      refDisplay: nextRef.refDisplay,
      candidateName: "",
      candidateEmail: "",
      candidatePhone: "",
      candidateLocation: "",
      position: "AI/ML Intern",
      department: ROLE_PRESETS["AI/ML Intern"].department,
      workMode: ROLE_PRESETS["AI/ML Intern"].workMode,
      schedule: "15-20 hours/week (Exam-Flexible)",
      duration: "2-3 Months",
      stipend: "",
      offerDate: dt.long,
      offerDateShort: dt.short,
      effectiveDate: "",
      introParagraph: "",
      exposureParagraph: "",
      responsibilitiesText: ROLE_PRESETS["AI/ML Intern"].responsibilities.join("\n"),
      termsText: "",
      status: "draft",
    });
    setEditorOpen(true);
  };

  const openEditModal = (offer: OfferLetter) => {
    setEditingId(offer.id);
    setCandSearch("");
    setForm({
      refDisplay: offer.refDisplay,
      candidateName: offer.candidateName,
      candidateEmail: offer.candidateEmail,
      candidatePhone: offer.candidatePhone || "",
      candidateLocation: offer.candidateLocation || "",
      position: offer.position,
      department: offer.department,
      workMode: offer.workMode,
      schedule: offer.schedule || "",
      duration: offer.duration || "",
      stipend: offer.stipend || "",
      offerDate: offer.offerDate,
      offerDateShort: offer.offerDateShort,
      effectiveDate: offer.effectiveDate || "",
      introParagraph: offer.introParagraph || "",
      exposureParagraph: offer.exposureParagraph || "",
      responsibilitiesText: (offer.responsibilities || []).join("\n"),
      termsText: offer.termsText || "",
      status: offer.status,
    });
    setEditorOpen(true);
  };

  const applyApplicant = (cand: ApplicantOption) => {
    let presetKey = "Full-Stack Web Intern";
    if (cand.role.toLowerCase().includes("ai") || cand.role.toLowerCase().includes("ml")) {
      presetKey = "AI/ML Intern";
    } else if (cand.role.toLowerCase().includes("backend")) {
      presetKey = "Backend & Systems Intern";
    } else if (cand.role.toLowerCase().includes("ui/ux") || cand.role.toLowerCase().includes("design")) {
      presetKey = "UI/UX Design Intern";
    } else if (cand.role.toLowerCase().includes("video")) {
      presetKey = "Freelance Video Editor";
    }
    const preset = ROLE_PRESETS[presetKey];
    const hours = cand.schedule.includes("20") ? "15-20 hours/week" : cand.schedule || "15-20 hours/week";
    const dur = cand.duration.includes("3–6") || cand.duration.includes("3-6") ? "3-6 Months" : "2-3 Months";

    setForm((prev) => ({
      ...prev,
      candidateName: cand.name,
      candidateEmail: cand.email,
      candidatePhone: cand.phone,
      candidateLocation: cand.location ? `${cand.location}` : prev.candidateLocation,
      position: presetKey,
      department: preset.department,
      workMode: preset.workMode,
      schedule: hours,
      duration: dur,
      responsibilitiesText: preset.responsibilities.join("\n"),
    }));
  };

  const applyRolePreset = (roleTitle: string) => {
    const p = ROLE_PRESETS[roleTitle];
    if (!p) return;
    setForm((prev) => ({
      ...prev,
      position: roleTitle,
      department: p.department,
      workMode: p.workMode,
      responsibilitiesText: p.responsibilities.join("\n"),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const token = localStorage.getItem("mf_access_token");
      const payload = {
        refDisplay: form.refDisplay.trim() || undefined,
        candidateName: form.candidateName,
        candidateEmail: form.candidateEmail,
        candidatePhone: form.candidatePhone || null,
        candidateLocation: form.candidateLocation || null,
        position: form.position,
        department: form.department,
        workMode: form.workMode,
        schedule: form.schedule || null,
        duration: form.duration || null,
        stipend: form.stipend || null,
        offerDate: form.offerDate,
        offerDateShort: form.offerDateShort,
        effectiveDate: form.effectiveDate || null,
        introParagraph: form.introParagraph || null,
        exposureParagraph: form.exposureParagraph || null,
        responsibilities: form.responsibilitiesText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        termsText: form.termsText || null,
        status: form.status,
      };

      const url = editingId
        ? `${API}/v1/admin/offer-letters/${editingId}`
        : `${API}/v1/admin/offer-letters`;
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
        showToast("ok", editingId ? "Offer letter updated." : `Created ${json.data.refDisplay}.`);
        fetchOffers();
      } else {
        showToast("err", json.error || "Failed to save offer letter.");
      }
    } catch {
      showToast("err", "Network error while saving offer letter.");
    } finally {
      setSaving(false);
    }
  };

  const handlePreviewPdf = async (offer: OfferLetter, download = false) => {
    try {
      setPdfLoading(true);
      const token = localStorage.getItem("mf_access_token");
      const res = await fetch(
        `${API}/v1/admin/offer-letters/${offer.id}/pdf${download ? "?download=1" : ""}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error("PDF fetch failed");
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);

      if (download) {
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = `${offer.candidateName.trim().replace(/\s+/g, "_")}_SeptetLabs_OfferLetter_${offer.refCode}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
      } else {
        setPdfPreview({ offer, blobUrl });
      }
    } catch {
      showToast("err", "Could not generate/load PDF.");
    } finally {
      setPdfLoading(false);
    }
  };

  const openSendModal = async (offer: OfferLetter) => {
    try {
      const token = localStorage.getItem("mf_access_token");
      const res = await fetch(`${API}/v1/admin/offer-letters/${offer.id}/email-preview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      setSendModal({
        offer,
        fromEmail: json.data.from || "hello@septetlabs.in",
        replyTo: json.data.replyTo || "contact@septetlabs.in",
        bcc: "work.manishpandit1406@gmail.com",
        subject: "Congratulations on Your Selection – Offer Letter from Septet Labs",
        html: json.data.html,
        sending: false,
      });
    } catch {
      showToast("err", "Could not load email preview.");
    }
  };

  const handleSendEmail = async () => {
    if (!sendModal) return;
    try {
      setSendModal((prev) => (prev ? { ...prev, sending: true } : null));
      const token = localStorage.getItem("mf_access_token");
      const res = await fetch(`${API}/v1/admin/offer-letters/${sendModal.offer.id}/send`, {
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
      });
      const json = await res.json();
      if (json.success) {
        showToast("ok", `Offer letter sent to ${sendModal.offer.candidateEmail}!`);
        setSendModal(null);
        fetchOffers();
      } else {
        showToast("err", json.error || "Failed to send email.");
        setSendModal((prev) => (prev ? { ...prev, sending: false } : null));
      }
    } catch {
      showToast("err", "Failed to send offer email.");
      setSendModal((prev) => (prev ? { ...prev, sending: false } : null));
    }
  };

  const handleStatusChange = async (offer: OfferLetter, status: OfferLetter["status"]) => {
    try {
      const token = localStorage.getItem("mf_access_token");
      const res = await fetch(`${API}/v1/admin/offer-letters/${offer.id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (json.success) {
        fetchOffers();
        showToast("ok", `${offer.refDisplay} marked as ${status}.`);
      }
    } catch {
      showToast("err", "Failed to update status.");
    }
  };

  const handleDelete = async (offer: OfferLetter) => {
    if (!confirm(`Delete offer letter ${offer.refDisplay} for ${offer.candidateName}?`)) return;
    try {
      const token = localStorage.getItem("mf_access_token");
      const res = await fetch(`${API}/v1/admin/offer-letters/${offer.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        showToast("ok", `Deleted ${offer.refDisplay}.`);
        fetchOffers();
      }
    } catch {
      showToast("err", "Failed to delete offer letter.");
    }
  };

  const copyVerifyUrl = (offer: OfferLetter) => {
    navigator.clipboard.writeText(offer.verifyUrl);
    setCopiedId(offer.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredCandidates = candSearch.trim()
    ? candidates.filter(
        (c) =>
          c.name.toLowerCase().includes(candSearch.toLowerCase()) ||
          c.email.toLowerCase().includes(candSearch.toLowerCase()) ||
          c.role.toLowerCase().includes(candSearch.toLowerCase())
      )
    : candidates.slice(0, 12);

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
            <Award className="text-indigo-600" size={24} />
            <span>Septet Labs Offer Letter System</span>
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Generate official PDFs with live QR verification (<span className="font-mono text-gray-700">septetlabs.in/verify/...</span>) and send directly to selected candidates.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchOffers}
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
            <span>New Offer Letter</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Total Issued / Draft</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">{offers.length}</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Sent / Accepted</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            {offers.filter((o) => o.status === "sent" || o.status === "accepted").length}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Drafts Ready</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">
            {offers.filter((o) => o.status === "draft").length}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Next Ref No.</div>
          <div className="text-lg font-mono font-bold text-indigo-600 mt-1.5">{nextRef.refDisplay}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by candidate name, email, ref code, or role..."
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
            <option value="accepted">Accepted</option>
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
                <th className="py-3 px-4">Ref No.</th>
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4">Role &amp; Department</th>
                <th className="py-3 px-4">Date &amp; Mode</th>
                <th className="py-3 px-4">QR Verify</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    Loading offer letters...
                  </td>
                </tr>
              ) : offers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    No offer letters found. Click &ldquo;New Offer Letter&rdquo; to issue one.
                  </td>
                </tr>
              ) : (
                offers.map((offer) => (
                  <tr key={offer.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-gray-900 whitespace-nowrap">
                      {offer.refDisplay}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-gray-900">{offer.candidateName}</div>
                      <div className="text-[11px] text-gray-500">{offer.candidateEmail}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-gray-900">{offer.position}</div>
                      <div className="text-[11px] text-gray-500">{offer.department}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-gray-800">{offer.offerDate}</div>
                      <div className="text-[11px] text-gray-500">
                        {offer.workMode} {offer.duration ? `• ${offer.duration}` : ""}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <a
                          href={offer.verifyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline"
                        >
                          <QrCode size={12} />
                          <span>Verify</span>
                          <ExternalLink size={10} />
                        </a>
                        <button
                          onClick={() => copyVerifyUrl(offer)}
                          title="Copy Verification URL"
                          className="p-1 text-gray-400 hover:text-gray-700"
                        >
                          {copiedId === offer.id ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={offer.status}
                        onChange={(e) =>
                          handleStatusChange(offer, e.target.value as OfferLetter["status"])
                        }
                        className={`px-2 py-1 rounded-full text-[11px] font-semibold border cursor-pointer focus:outline-none ${statusStyle(
                          offer.status
                        )}`}
                      >
                        <option value="draft">Draft</option>
                        <option value="issued">Issued</option>
                        <option value="sent">Sent</option>
                        <option value="accepted">Accepted</option>
                        <option value="revoked">Revoked</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handlePreviewPdf(offer, false)}
                          title="Preview PDF"
                          className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                        >
                          <FileText size={14} />
                        </button>
                        <button
                          onClick={() => handlePreviewPdf(offer, true)}
                          title="Download PDF"
                          className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                        >
                          <Download size={14} />
                        </button>
                        <button
                          onClick={() => openSendModal(offer)}
                          title="Send Offer Email"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold text-[11px]"
                        >
                          <Send size={12} />
                          <span>Send</span>
                        </button>
                        <button
                          onClick={() => openEditModal(offer)}
                          title="Edit"
                          className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(offer)}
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
                  {editingId ? "Edit Offer Letter" : "Create Official Offer Letter"}
                </h2>
                <p className="text-xs text-gray-500">
                  {editingId
                    ? `Verification link uses private random ID (${offers.find((o) => o.id === editingId)?.verifyUrl || "septetlabs.in/verify/..."})`
                    : "QR code automatically uses a unique unguessable random ID (ref no. stays hidden from public URL)"}
                </p>
              </div>
              <button onClick={() => setEditorOpen(false)} className="p-1.5 text-gray-400 hover:text-gray-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5">
              {/* Auto-fill from applicants */}
              {!editingId && candidates.length > 0 && (
                <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-indigo-900 flex items-center gap-1.5">
                      <Sparkles size={13} className="text-indigo-600" />
                      Import Details from Form Applicants
                    </span>
                    <input
                      type="text"
                      value={candSearch}
                      onChange={(e) => setCandSearch(e.target.value)}
                      placeholder="Filter applicant..."
                      className="px-2.5 py-1 text-xs rounded-lg border border-indigo-200 bg-white w-44 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {filteredCandidates.map((cand) => (
                      <button
                        type="button"
                        key={cand.id}
                        onClick={() => applyApplicant(cand)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 hover:border-indigo-400 text-[11px] font-medium text-gray-800 transition-colors"
                      >
                        {cand.name} <span className="text-gray-400">({cand.email.split("@")[0]})</span>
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
                      onClick={() => applyRolePreset(role)}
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
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Reference No.</label>
                  <input
                    type="text"
                    required
                    value={form.refDisplay}
                    onChange={(e) => setForm({ ...form, refDisplay: e.target.value })}
                    placeholder="SL / 2026 / OL-046"
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Offer Date</label>
                  <input
                    type="text"
                    required
                    value={form.offerDate}
                    onChange={(e) => setForm({ ...form, offerDate: e.target.value })}
                    placeholder="4 December 2026"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Short Date (Header)</label>
                  <input
                    type="text"
                    required
                    value={form.offerDateShort}
                    onChange={(e) => setForm({ ...form, offerDateShort: e.target.value })}
                    placeholder="04 / 12 / 2026"
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-xl"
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
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={form.candidatePhone}
                    onChange={(e) => setForm({ ...form, candidatePhone: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">City / College</label>
                  <input
                    type="text"
                    value={form.candidateLocation}
                    onChange={(e) => setForm({ ...form, candidateLocation: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Designation / Position *</label>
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
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Work Mode</label>
                  <input
                    type="text"
                    value={form.workMode}
                    onChange={(e) => setForm({ ...form, workMode: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Weekly Schedule</label>
                  <input
                    type="text"
                    value={form.schedule}
                    onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                    placeholder="15-20 hours/week (Exam-Flexible)"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Duration</label>
                  <input
                    type="text"
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    placeholder="2-3 Months"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Stipend (Optional)</label>
                  <input
                    type="text"
                    value={form.stipend}
                    onChange={(e) => setForm({ ...form, stipend: e.target.value })}
                    placeholder="Leave blank if confirmed prior to joining"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Key Responsibilities (one bullet per line)
                </label>
                <textarea
                  rows={4}
                  value={form.responsibilitiesText}
                  onChange={(e) => setForm({ ...form, responsibilitiesText: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Custom Opening Paragraph (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={form.introParagraph}
                    onChange={(e) => setForm({ ...form, introParagraph: e.target.value })}
                    placeholder="Leave blank to use default Septet Labs greeting & selection paragraph"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Custom Exposure / Domain Paragraph (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={form.exposureParagraph}
                    onChange={(e) => setForm({ ...form, exposureParagraph: e.target.value })}
                    placeholder="Tailor workflows/stack to candidate (LLM, RAG, Next.js, etc.)"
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
                  <span>{editingId ? "Save Changes" : "Create Offer Letter"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PDF Preview Modal */}
      {(pdfPreview || pdfLoading) && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 max-w-4xl w-full h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  {pdfPreview
                    ? `${pdfPreview.offer.candidateName} — ${pdfPreview.offer.refDisplay}`
                    : "Generating Official PDF..."}
                </h3>
                {pdfPreview && (
                  <p className="text-[11px] text-gray-500">
                    QR Verification URL: <span className="font-mono">{pdfPreview.offer.verifyUrl}</span>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {pdfPreview && (
                  <button
                    onClick={() => handlePreviewPdf(pdfPreview.offer, true)}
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
                  <span>Rendering official PDF...</span>
                </div>
              ) : (
                pdfPreview && (
                  <iframe src={pdfPreview.blobUrl} className="w-full h-full border-0" title="Offer PDF" />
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
                    Send Offer Letter — {sendModal.offer.candidateName}
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Attaches {sendModal.offer.refDisplay} PDF automatically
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
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">To Candidate</label>
                  <input
                    type="text"
                    readOnly
                    value={sendModal.offer.candidateEmail}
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
                    placeholder="work.manishpandit1406@gmail.com"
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
                  title="Offer Email Preview"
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
                <span>Send Offer Email + PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
