"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useSeptetHref } from "@/components/septet/SeptetShell";

const FOCUS_AREAS = [
  {
    num: "01",
    title: "Autonomous Systems",
    desc: "Software workflows and multi-step agents built to operate reliably under real constraints.",
  },
  {
    num: "02",
    title: "Applied AI",
    desc: "Compact models, structured reasoning, and practical automation tuned for speed and accuracy.",
  },
  {
    num: "03",
    title: "Zero-to-One Ventures",
    desc: "Turning technical research directly into standalone software products used in production.",
  },
];

const PRINCIPLES = [
  {
    num: "01",
    title: "Execution over talk",
    desc: "Working software settles debates faster than long slide decks or endless meetings.",
  },
  {
    num: "02",
    title: "Interdependence",
    desc: "Research, engineering, and product sit in the same room so ideas move straight into code.",
  },
  {
    num: "03",
    title: "Radical resourcefulness",
    desc: "Constraints force cleaner architecture. We keep systems lean instead of adding layers.",
  },
];

const VENTURES = [
  {
    name: "Qwik Mailer",
    status: "Live",
    summary:
      "Transactional email API, authenticated SMTP relay, and inbound routing for software teams.",
    href: "https://www.qwikmailer.in",
    domain: "qwikmailer.in",
  },
  {
    name: "QwikForms",
    status: "Live",
    summary:
      "Custom-domain forms, structured intake portals, and automated submission workflows.",
    href: "https://forms.qwikmailer.in",
    domain: "forms.qwikmailer.in",
  },
];

export default function SeptetLabsHomePage() {
  const href = useSeptetHref();

  return (
    <div className="px-6">
      {/* Editorial Hero */}
      <section className="max-w-5xl mx-auto pt-20 sm:pt-28 pb-16 sm:pb-24">
        <div className="max-w-3xl">
          <p className="text-[13px] font-medium text-[#2563EB] mb-4">
            Septet Labs · Research &amp; Venture Studio
          </p>
          <h1 className="text-4xl sm:text-5xl md:text-[56px] font-semibold tracking-[-0.03em] leading-[1.06] text-[#111111] mb-6">
            Architecting the unseen.
          </h1>
          <p className="text-base sm:text-lg text-[#555555] leading-relaxed max-w-2xl mb-9">
            Septet Labs is an independent technology and research lab based in India. We study autonomous systems and applied AI—and turn that work into focused software ventures.
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              href={href("/ventures")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium bg-[#111111] text-white hover:bg-[#2a2a2a] transition-colors"
            >
              <span>Explore ventures</span>
              <ArrowRight size={15} />
            </Link>
            <Link
              href={href("/philosophy")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111111] underline underline-offset-4 decoration-[#D4D4D4] hover:decoration-[#111111] transition-colors"
            >
              <span>Read our philosophy</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* 3-Column Focus Strip */}
      <section className="max-w-5xl mx-auto border-t border-[#E7E5E4] py-14">
        <div className="grid md:grid-cols-3 gap-10">
          {FOCUS_AREAS.map((area) => (
            <div key={area.num}>
              <div className="text-xs font-mono text-[#888888] mb-2">{area.num}</div>
              <h2 className="text-[16px] font-semibold text-[#111111] mb-2">
                {area.title}
              </h2>
              <p className="text-sm text-[#555555] leading-relaxed">{area.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Ideology + Ventures Editorial Split */}
      <section className="max-w-5xl mx-auto border-t border-[#E7E5E4] py-16">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16">
          {/* Left: Core Ideology */}
          <div className="lg:col-span-6">
            <div className="flex items-baseline justify-between mb-6">
              <h2 className="text-lg font-semibold tracking-tight text-[#111111]">
                Core ideology
              </h2>
              <Link
                href={href("/philosophy")}
                className="text-xs font-medium text-[#666666] hover:text-[#111111] transition-colors"
              >
                Full manifesto →
              </Link>
            </div>

            <div className="divide-y divide-[#E7E5E4] border-y border-[#E7E5E4]">
              {PRINCIPLES.map((p) => (
                <div key={p.num} className="py-5 flex gap-5">
                  <span className="text-xs font-mono text-[#999999] pt-0.5 shrink-0">
                    {p.num}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[#111111] mb-1">
                      {p.title}
                    </h3>
                    <p className="text-sm text-[#555555] leading-relaxed">{p.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Selected Ventures */}
          <div className="lg:col-span-6">
            <div className="flex items-baseline justify-between mb-6">
              <h2 className="text-lg font-semibold tracking-tight text-[#111111]">
                Selected ventures
              </h2>
              <Link
                href={href("/ventures")}
                className="text-xs font-medium text-[#666666] hover:text-[#111111] transition-colors"
              >
                All ventures →
              </Link>
            </div>

            <div className="divide-y divide-[#E7E5E4] border-y border-[#E7E5E4]">
              {VENTURES.map((v) => (
                <a
                  key={v.name}
                  href={v.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group py-5 block"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[15px] font-semibold text-[#111111] group-hover:text-[#2563EB] transition-colors">
                        {v.name}
                      </span>
                      <span className="text-[11px] font-mono text-emerald-700">
                        · {v.status}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-[#777777] group-hover:text-[#111111] inline-flex items-center gap-1 transition-colors">
                      {v.domain} <ArrowUpRight size={13} />
                    </span>
                  </div>
                  <p className="text-sm text-[#555555] leading-relaxed">{v.summary}</p>
                </a>
              ))}

              <Link
                href={href("/research")}
                className="group py-5 flex items-center justify-between"
              >
                <div>
                  <span className="text-[15px] font-semibold text-[#111111] group-hover:text-[#2563EB] transition-colors block">
                    Applied AI &amp; Systems Research
                  </span>
                  <span className="text-sm text-[#555555] mt-1 block">
                    Explore what we are studying across agents, model efficiency, and software reliability.
                  </span>
                </div>
                <ArrowRight size={15} className="text-[#999999] group-hover:text-[#111111] shrink-0 ml-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Bottom Contact Row */}
      <section className="max-w-5xl mx-auto border-t border-[#E7E5E4] py-14 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-[#555555]">
          Interested in partnering, adopting our tools, or collaborating on research?
        </p>
        <Link
          href={href("/contact")}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111111] underline underline-offset-4 decoration-[#D4D4D4] hover:decoration-[#111111] shrink-0"
        >
          <span>Get in touch</span>
          <ArrowRight size={14} />
        </Link>
      </section>
    </div>
  );
}
