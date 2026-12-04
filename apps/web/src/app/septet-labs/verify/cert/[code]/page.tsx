"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.qwikmailer.in";

interface CertVerifyRecord {
  verifyToken?: string;
  certCode: string;
  certTitle: string;
  candidateName: string;
  position: string;
  department: string;
  startDate: string;
  endDate: string;
  periodLabel: string;
  duration: string;
  reportingManager: string;
  issuedDate: string;
  status: string;
  revoked: boolean;
  pendingIssue: boolean;
  sentAt: string | null;
}

function formatCertStatus(record: CertVerifyRecord): string {
  if (record.revoked) return "Revoked";
  if (record.pendingIssue) return "Draft · Pending Issuance";
  if (record.status === "sent") return "Verified · Issued";
  return "Verified · Active Credential";
}

export default function SeptetCertVerifyPage() {
  const params = useParams<{ code: string }>();
  const code = Array.isArray(params?.code) ? params.code[0] : params?.code || "";

  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState<CertVerifyRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!code) return;
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(
          `${API}/v1/internship-certificates/verify/${encodeURIComponent(code)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!active) return;
        if (res.ok && data.success && data.data) {
          setRecord(data.data);
        } else {
          setErrorMsg(data.error || "No matching certificate record found.");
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
          <div className="h-3 w-40 bg-[#ECEAE6] rounded" />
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
          <span>Unverified Credential</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#111111] mb-3">
          Certificate not found
        </h1>
        <p className="text-[15px] leading-relaxed text-[#555555]">
          {errorMsg ||
            "This verification link does not match any active internship certificate issued by Septet Labs."}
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
    { label: "Certificate ID", value: record.certCode, mono: true },
    { label: "Candidate", value: record.candidateName },
    { label: "Position Held", value: record.position },
    { label: "Department", value: record.department },
    { label: "Internship Period", value: record.periodLabel },
    { label: "Total Duration", value: record.duration },
    { label: "Reporting Manager", value: record.reportingManager },
    { label: "Issued On", value: record.issuedDate },
    ...(record.verifyToken ? [{ label: "Record ID", value: record.verifyToken, mono: true }] : []),
  ];

  return (
    <div className="w-full max-w-xl mx-auto px-5 sm:px-6 py-10 sm:py-20">
      <div className="flex items-center gap-2 text-[13px] font-medium text-[#555555] mb-3">
        <span className={`inline-block w-2 h-2 rounded-full ${dotColor}`} />
        <span>{formatCertStatus(record)}</span>
      </div>

      <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#111111] leading-tight">
        {record.candidateName}
      </h1>
      <p className="mt-1.5 text-[15px] text-[#555555]">
        {record.position} &mdash; {record.department}
      </p>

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

      <p className="mt-6 text-[13px] leading-relaxed text-[#666666]">
        Official completion credential issued by Septet Labs. For employer verification queries regarding{" "}
        <span className="font-mono text-[#111111]">{record.certCode}</span>, contact{" "}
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
