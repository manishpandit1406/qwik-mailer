"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.qwikmailer.in";

interface VerifyRecord {
  verifyToken?: string;
  refCode: string;
  refDisplay: string;
  candidateName: string;
  position: string;
  department: string;
  workMode: string;
  schedule: string | null;
  duration: string | null;
  offerDate: string;
  effectiveDate: string | null;
  status: string;
  revoked: boolean;
  pendingIssue: boolean;
  issuedAt: string;
  sentAt: string | null;
}

function formatStatusLabel(record: VerifyRecord): string {
  switch (record.status) {
    case "accepted":
      return "Verified · Accepted";
    case "sent":
      return "Verified · Issued";
    case "issued":
      return "Verified · Active";
    case "revoked":
      return "Revoked";
    default:
      return "Draft · Pending Dispatch";
  }
}

export default function SeptetVerifyDetailPage() {
  const params = useParams<{ code: string }>();
  const code = Array.isArray(params?.code) ? params.code[0] : params?.code || "";

  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState<VerifyRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!code) return;
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API}/v1/offer-letters/verify/${encodeURIComponent(code)}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!active) return;
        if (res.ok && data.success && data.data) {
          setRecord(data.data);
        } else {
          setErrorMsg(data.error || "No matching record found.");
        }
      } catch {
        if (!active) return;
        setErrorMsg("Unable to reach the verification registry right now.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [code]);

  if (loading) {
    return (
      <div className="w-full max-w-xl mx-auto px-5 sm:px-6 py-20 sm:py-28">
        <div className="space-y-4 animate-pulse">
          <div className="h-3 w-36 bg-[#ECEAE6] rounded" />
          <div className="h-8 w-56 bg-[#ECEAE6] rounded" />
          <div className="h-px w-full bg-[#E7E5E4] my-6" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-10 w-full bg-[#F4F3F0] rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!record) {
    return (
      <div className="w-full max-w-xl mx-auto px-5 sm:px-6 py-20 sm:py-28">
        <div className="flex items-center gap-2 text-[13px] font-medium text-[#DC2626] mb-3">
          <span className="inline-block w-2 h-2 rounded-full bg-[#DC2626]" />
          <span>Unverified Document</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#111111] mb-3">
          Record not found
        </h1>
        <p className="text-[15px] leading-relaxed text-[#555555]">
          {errorMsg || "This verification link does not match any active offer letter issued by Septet Labs."}
        </p>
        <div className="mt-8 pt-6 border-t border-[#E7E5E4] text-[13px] text-[#666666]">
          Questions? Write to{" "}
          <a href="mailto:contact@septetlabs.in" className="text-[#111111] underline underline-offset-4">
            contact@septetlabs.in
          </a>
          .
        </div>
      </div>
    );
  }

  const dotColor = record.revoked
    ? "bg-[#DC2626]"
    : record.pendingIssue
      ? "bg-[#D97706]"
      : "bg-[#16A34A]";

  const rows: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: "Reference No.", value: record.refDisplay, mono: true },
    { label: "Candidate", value: record.candidateName },
    { label: "Designation", value: record.position },
    { label: "Department", value: record.department },
    {
      label: "Arrangement",
      value: [record.workMode, record.schedule].filter(Boolean).join(" · "),
    },
    { label: "Duration", value: record.duration || "Confirmed in writing" },
    { label: "Date of Offer", value: record.offerDate },
    ...(record.effectiveDate ? [{ label: "Effective Date", value: record.effectiveDate }] : []),
    ...(record.verifyToken ? [{ label: "Record ID", value: record.verifyToken, mono: true }] : []),
  ];

  return (
    <div className="w-full max-w-xl mx-auto px-5 sm:px-6 py-10 sm:py-20">
      {/* Status kicker */}
      <div className="flex items-center gap-2 text-[13px] font-medium text-[#555555] mb-3">
        <span className={`inline-block w-2 h-2 rounded-full ${dotColor}`} />
        <span>{formatStatusLabel(record)}</span>
      </div>

      {/* Candidate & Role Heading */}
      <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#111111] leading-tight">
        {record.candidateName}
      </h1>
      <p className="mt-1.5 text-[15px] text-[#555555]">
        {record.position} &mdash; {record.department}
      </p>

      {/* Hairline Ledger */}
      <dl className="mt-8 border-t border-b border-[#E7E5E4] divide-y divide-[#E7E5E4]">
        {rows.map((row) => (
          <div
            key={row.label}
            className="py-3.5 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
          >
            <dt className="text-[13px] text-[#737373] shrink-0">{row.label}</dt>
            <dd
              className={`min-w-0 text-[14px] text-[#111111] sm:text-right break-words ${
                row.mono ? "font-mono tracking-tight" : "font-medium"
              }`}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* Subtle Footer Note */}
      <p className="mt-6 text-[13px] leading-relaxed text-[#666666]">
        Issued by Septet Labs. For employer verification queries regarding{" "}
        <span className="font-mono text-[#111111]">{record.refDisplay}</span>, contact{" "}
        <a
          href="mailto:contact@septetlabs.in"
          className="text-[#111111] underline underline-offset-4 hover:text-[#2563EB] transition-colors"
        >
          contact@septetlabs.in
        </a>
        .
      </p>
    </div>
  );
}
