"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useSeptetHref } from "@/components/septet/SeptetShell";

const VENTURES = [
  {
    num: "01",
    status: "Live",
    statusColor: "text-emerald-700",
    name: "Qwik Mailer",
    category: "Transactional Messaging",
    description:
      "A developer-first transactional email platform built for OTPs, password resets, security alerts, billing receipts, and inbound email routing.",
    points: [
      "REST API and authenticated SMTP relay",
      "Automated domain verification (SPF, DKIM, DMARC)",
      "Real-time delivery logs, webhooks, and bounce suppression",
    ],
    href: "https://www.qwikmailer.in",
    domain: "qwikmailer.in",
  },
  {
    num: "02",
    status: "Live",
    statusColor: "text-emerald-700",
    name: "QwikForms",
    category: "Forms & Workflows",
    description:
      "Hosted form builder and custom-domain intake portal platform with conditional schemas, structured exports, and automated email triggers.",
    points: [
      "Branded custom-domain application & intake portals",
      "Multi-step conditional fields and CSV/XLSX exports",
      "Instant email notifications and webhook pipelines",
    ],
    href: "https://forms.qwikmailer.in",
    domain: "forms.qwikmailer.in",
  },
  {
    num: "03",
    status: "In development",
    statusColor: "text-[#2563EB]",
    name: "Applied AI Tooling",
    category: "Workflow Intelligence",
    description:
      "Intelligent software helpers built directly into our products—assisting with structured drafting, inbox summaries, and automated quality checks.",
    points: [
      "Multi-step workflow automation",
      "Structured data extraction and summarization",
      "Reliability and abuse-prevention heuristics",
    ],
    href: null,
    domain: null,
  },
];

export default function SeptetVenturesPage() {
  const href = useSeptetHref();

  return (
    <div className="px-6 py-16 sm:py-24">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-2xl pb-14 border-b border-[#E7E5E4]">
          <p className="text-[13px] font-medium text-[#2563EB] mb-3">Ventures</p>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#111111] mb-5 leading-[1.08]">
            Products built at the lab.
          </h1>
          <p className="text-base text-[#555555] leading-relaxed">
            Every venture starts as a clear engineering problem we needed to solve cleanly—and grows into standalone software used by teams and developers.
          </p>
        </div>

        <div className="divide-y divide-[#E7E5E4] border-b border-[#E7E5E4]">
          {VENTURES.map((v) => (
            <section
              key={v.num}
              className="py-12 grid md:grid-cols-12 gap-8 items-start"
            >
              {/* Left metadata */}
              <div className="md:col-span-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-[#888888]">{v.num}</span>
                  <span className="text-[#D4D4D4]">/</span>
                  <span className={v.statusColor}>{v.status}</span>
                </div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#111111]">
                  {v.name}
                </h2>
                <p className="text-xs text-[#777777]">{v.category}</p>
              </div>

              {/* Middle description + points */}
              <div className="md:col-span-5 space-y-4">
                <p className="text-[15px] text-[#444444] leading-relaxed">
                  {v.description}
                </p>
                <ul className="space-y-1.5 text-sm text-[#555555]">
                  {v.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <span className="text-[#999999] select-none">—</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right link */}
              <div className="md:col-span-3 md:text-right">
                {v.href && v.domain ? (
                  <a
                    href={v.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111111] underline underline-offset-4 decoration-[#D4D4D4] hover:decoration-[#111111] transition-colors"
                  >
                    <span>{v.domain}</span>
                    <ArrowUpRight size={14} />
                  </a>
                ) : (
                  <Link
                    href={href("/research")}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#666666] hover:text-[#111111] transition-colors"
                  >
                    <span>Research notes</span>
                    <ArrowRight size={14} />
                  </Link>
                )}
              </div>
            </section>
          ))}
        </div>

        <div className="pt-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#555555]">
            Want to partner with us or adopt one of our platforms?
          </p>
          <Link
            href={href("/contact")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium bg-[#111111] text-white hover:bg-[#2a2a2a] transition-colors self-start"
          >
            <span>Contact us</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
