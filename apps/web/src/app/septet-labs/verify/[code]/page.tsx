"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  ArrowLeft,
  Clock,
  Loader2,
} from "lucide-react";
import { useSeptetHref } from "@/components/septet/SeptetShell";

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

export default function SeptetVerifyDetailPage() {
  const params = useParams<{ code: string }>();
  const buildHref = useSeptetHref();
  const code = Array.isArray(params?.code) ? params.code[0] : params?.code || "";

  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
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
          setVerified(Boolean(data.verified));
        } else {
          setErrorMsg(data.error || "Document record not found in Septet Labs registry.");
          setVerified(false);
        }
      } catch {
        if (!active) return;
        setErrorMsg("Unable to reach verification service right now.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [code]);

  return (
    <div className="max-w-2xl mx-auto px-6 py-16 sm:py-24">
      <Link
        href={buildHref("/verify")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#666666] hover:text-[#111111] mb-8 transition-colors"
      >
        <ArrowLeft size={14} />
        <span>Check another reference</span>
      </Link>

      {loading ? (
        <div className="bg-white border border-[#E7E5E4] rounded-xl p-12 text-center">
          <Loader2 size={24} className="animate-spin mx-auto text-[#111111] mb-3" />
          <p className="text-sm text-[#666666]">Checking Septet Labs official registry...</p>
        </div>
      ) : record ? (
        <div className="bg-white border border-[#E7E5E4] rounded-xl overflow-hidden shadow-sm">
          {/* Status Banner */}
          <div
            className={`px-6 py-5 border-b flex items-center justify-between gap-4 ${
              record.revoked
                ? "bg-red-50/70 border-red-200"
                : record.pendingIssue
                  ? "bg-amber-50/70 border-amber-200"
                  : "bg-emerald-50/60 border-emerald-200"
            }`}
          >
            <div className="flex items-center gap-3">
              {record.revoked ? (
                <AlertTriangle size={22} className="text-red-600 shrink-0" />
              ) : record.pendingIssue ? (
                <Clock size={22} className="text-amber-600 shrink-0" />
              ) : (
                <CheckCircle2 size={22} className="text-emerald-600 shrink-0" />
              )}
              <div>
                <div className="text-sm font-semibold text-[#111111]">
                  {record.revoked
                    ? "Offer Letter Revoked"
                    : record.pendingIssue
                      ? "Registered Offer Letter (Draft / Pending Dispatch)"
                      : "Verified Official Offer Letter"}
                </div>
                <div className="text-xs text-[#555555]">
                  Issued by Septet Labs &bull; Official Record Registry
                </div>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wide ${
                record.revoked
                  ? "bg-red-100 text-red-800"
                  : record.pendingIssue
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {record.status}
            </span>
          </div>

          {/* Details */}
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F0EFED] pb-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#777777]">
                  Reference Number
                </div>
                <div className="text-base font-mono font-semibold text-[#111111] mt-0.5">
                  {record.refDisplay}
                </div>
              </div>
              <div className="sm:text-right">
                <div className="inline-flex items-center gap-1.5 text-xs text-[#555555]">
                  <ShieldCheck size={15} className="text-[#175bf2]" />
                  <span>{verified ? "Authentic Record" : "Inactive"}</span>
                </div>
                {record.verifyToken && (
                  <div className="text-[11px] font-mono text-[#777777] mt-0.5">
                    ID: {record.verifyToken}
                  </div>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="text-xs text-[#777777]">Candidate Name</dt>
                <dd className="font-semibold text-[#111111] mt-0.5">{record.candidateName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#777777]">Designation</dt>
                <dd className="font-medium text-[#111111] mt-0.5">{record.position}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#777777]">Department</dt>
                <dd className="text-[#222222] mt-0.5">{record.department}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#777777]">Date of Offer</dt>
                <dd className="text-[#222222] mt-0.5">{record.offerDate}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#777777]">Work Arrangement</dt>
                <dd className="text-[#222222] mt-0.5">
                  {[record.workMode, record.schedule].filter(Boolean).join(" • ")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#777777]">Duration</dt>
                <dd className="text-[#222222] mt-0.5">{record.duration || "Confirmed in writing"}</dd>
              </div>
            </dl>

            <div className="pt-4 border-t border-[#F0EFED] text-xs text-[#666666] leading-relaxed">
              For employer background verification or queries regarding this document, contact{" "}
              <a href="mailto:contact@septetlabs.in" className="text-[#111111] underline">
                contact@septetlabs.in
              </a>{" "}
              quoting reference <span className="font-mono font-medium">{record.refDisplay}</span>.
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-red-200 rounded-xl p-8 text-center">
          <XCircle size={28} className="text-red-500 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-[#111111] mb-1">Record Not Found</h2>
          <p className="text-sm text-[#666666] max-w-md mx-auto mb-5">
            {errorMsg || `No offer letter matching "${code}" exists in Septet Labs' verification registry.`}
          </p>
          <Link
            href={buildHref("/verify")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111111] text-white text-xs font-medium hover:bg-[#2a2a2a]"
          >
            Try another reference code
          </Link>
        </div>
      )}
    </div>
  );
}
