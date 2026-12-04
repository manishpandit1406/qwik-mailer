"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ArrowRight, Search } from "lucide-react";
import { useSeptetHref } from "@/components/septet/SeptetShell";

function normalizeRefInput(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s*\/\s*/g, "-")
    .replace(/[^A-Z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function SeptetVerifyIndexPage() {
  const router = useRouter();
  const buildHref = useSeptetHref();
  const [refInput, setRefInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeRefInput(refInput);
    if (!norm) return;
    router.push(buildHref(`/verify/${encodeURIComponent(norm)}`));
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-20 sm:py-28">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E7E5E4] text-xs font-medium text-[#444444] mb-6">
        <ShieldCheck size={14} className="text-[#175bf2]" />
        <span>Official Document Verification</span>
      </div>

      <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] mb-4">
        Verify a Septet Labs Offer Letter
      </h1>
      <p className="text-[15px] leading-relaxed text-[#555555] max-w-xl mb-10">
        Scan the QR code printed on any official Septet Labs offer letter or enter the reference number below to confirm its authenticity and issuance status.
      </p>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E7E5E4] rounded-xl p-6 sm:p-8 shadow-sm"
      >
        <label
          htmlFor="ref-code-input"
          className="block text-xs font-semibold uppercase tracking-wider text-[#666666] mb-2.5"
        >
          Offer Reference Number
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#999999]"
            />
            <input
              id="ref-code-input"
              type="text"
              value={refInput}
              onChange={(e) => setRefInput(e.target.value)}
              placeholder="e.g. SL-2026-OL-045 or SL / 2026 / OL-045"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E7E5E4] bg-[#FCFCFA] text-sm text-[#111111] placeholder:text-[#999999] focus:outline-none focus:border-[#111111]"
            />
          </div>
          <button
            type="submit"
            disabled={!refInput.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#111111] text-white text-sm font-medium hover:bg-[#2a2a2a] disabled:opacity-40 transition-colors"
          >
            <span>Verify Document</span>
            <ArrowRight size={15} />
          </button>
        </div>
        <p className="mt-3 text-xs text-[#777777]">
          Accepted formats: <code className="font-mono text-[#333333]">SL-2026-OL-045</code> or{" "}
          <code className="font-mono text-[#333333]">SL / 2026 / OL-045</code>
        </p>
      </form>
    </div>
  );
}
