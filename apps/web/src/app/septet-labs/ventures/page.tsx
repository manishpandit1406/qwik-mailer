"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, FileCheck2, Mail, Sparkles } from "lucide-react";
import { useSeptetHref } from "@/components/septet/SeptetShell";

const VENTURES = [
  {
    code: "VENTURE // 01",
    status: "LIVE PRODUCT",
    statusStyle: "bg-emerald-50 text-emerald-700 border-emerald-200",
    name: "Qwik Mailer",
    tagline: "Transactional Email API, SMTP Relay & Inbound Routing",
    icon: Mail,
    description:
      "A developer-focused transactional messaging platform built for OTPs, password resets, security notifications, billing receipts, and structured inbound email workflows.",
    capabilities: [
      "Authenticated REST API & SMTP relay delivery",
      "Automated domain verification (SPF, DKIM, DMARC)",
      "Inbound routing, real-time logs, webhooks & bounce suppression",
    ],
    href: "https://www.qwikmailer.in",
    cta: "Visit qwikmailer.in",
  },
  {
    code: "VENTURE // 02",
    status: "LIVE PRODUCT",
    statusStyle: "bg-emerald-50 text-emerald-700 border-emerald-200",
    name: "QwikForms",
    tagline: "Hosted Form Builder, Portals & Submission Workflows",
    icon: FileCheck2,
    description:
      "A multi-tenant form and intake platform enabling custom-domain portals, conditional schemas, structured exports, and automated notification triggers.",
    capabilities: [
      "Branded custom-domain submission portals",
      "Conditional multi-step schemas & response exports",
      "Instant email alerts and webhook integrations",
    ],
    href: "https://forms.qwikmailer.in",
    cta: "Visit forms.qwikmailer.in",
  },
  {
    code: "VENTURE // 03",
    status: "ACTIVE LAB INITIATIVE",
    statusStyle: "bg-blue-50 text-blue-700 border-blue-200",
    name: "Applied AI Systems",
    tagline: "Intelligent Workflow Automation & Agentic Tooling",
    icon: Sparkles,
    description:
      "Applied AI capabilities designed to automate repetitive operational work—ranging from smart inbox assistance and document generation to automated quality checks.",
    capabilities: [
      "Structured multi-step AI workflow orchestration",
      "Smart content drafting & inbox summarization",
      "Automated anomaly and deliverability risk analysis",
    ],
    href: null,
    cta: null,
  },
];

export default function SeptetVenturesPage() {
  const href = useSeptetHref();

  return (
    <div className="py-16 sm:py-24 px-5 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-3xl mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-[#FAFAFA] border border-[#EAEAEA] text-[#2563EB] mb-5">
            Zero-to-One Venture Engine
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-black mb-5 leading-[1.08]">
            Ventures built at Septet Labs.
          </h1>
          <p className="text-base sm:text-lg text-[#666666] leading-relaxed">
            We turn focused engineering research into standalone software products designed for speed, reliability, and clear developer utility.
          </p>
        </div>

        <div className="space-y-6 mb-16">
          {VENTURES.map((venture) => {
            const Icon = venture.icon;
            return (
              <div
                key={venture.code}
                className="p-7 sm:p-9 rounded-2xl bg-white border border-[#EAEAEA] hover:border-gray-300 transition-all"
              >
                <div className="grid lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#FAFAFA] border border-[#EAEAEA] flex items-center justify-center">
                        <Icon size={17} className="text-black" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#2563EB]">
                        {venture.code}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full border ${venture.statusStyle}`}
                      >
                        {venture.status}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-2xl sm:text-3xl font-bold text-black tracking-tight">
                        {venture.name}
                      </h2>
                      <p className="text-xs sm:text-sm font-medium text-gray-500 mt-1">
                        {venture.tagline}
                      </p>
                    </div>

                    <p className="text-sm text-[#666666] leading-relaxed max-w-2xl">
                      {venture.description}
                    </p>
                  </div>

                  <div className="lg:col-span-5 flex flex-col justify-between gap-5 lg:border-l lg:border-gray-100 lg:pl-7">
                    <div className="space-y-2.5">
                      <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-gray-400">
                        Key Highlights
                      </div>
                      {venture.capabilities.map((cap) => (
                        <div key={cap} className="flex items-start gap-2 text-xs text-gray-700">
                          <CheckCircle2 size={14} className="text-[#2563EB] shrink-0 mt-0.5" />
                          <span>{cap}</span>
                        </div>
                      ))}
                    </div>

                    {venture.href && venture.cta ? (
                      <a
                        href={venture.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md text-xs font-semibold bg-black text-white hover:bg-neutral-800 transition-colors self-start"
                      >
                        <span>{venture.cta}</span>
                        <ArrowUpRight size={14} />
                      </a>
                    ) : (
                      <Link
                        href={href("/research")}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#1d4ed8]"
                      >
                        <span>Read related research</span>
                        <ArrowRight size={13} />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-black">
              Interested in partnering or adopting our products?
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Connect with our team for startup collaborations, custom workflows, or product inquiries.
            </p>
          </div>
          <Link
            href={href("/contact")}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md text-xs sm:text-sm font-semibold bg-[#2563EB] text-white hover:bg-[#1d4ed8] transition-colors shrink-0"
          >
            <span>Contact Septet Labs</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
