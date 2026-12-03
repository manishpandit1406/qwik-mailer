"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Cpu,
  GitBranch,
  Layers,
  Terminal,
  Zap,
} from "lucide-react";
import { useSeptetHref } from "@/components/septet/SeptetShell";

const CORE_FOCUS = [
  {
    tag: "FOUNDATION",
    title: "Autonomous Systems",
    desc: "Intelligent software workflows and multi-agent architectures engineered with clear execution boundaries.",
  },
  {
    tag: "RESEARCH VECTOR",
    title: "High-Density AI Models",
    desc: "Practical optimization, compact reasoning pipelines, and low-latency intelligence designed for real workloads.",
  },
  {
    tag: "VENTURE ENGINE",
    title: "Zero-to-One Startups",
    desc: "Transforming deep technical hypotheses into focused, production-ready software products.",
  },
];

const IDEOLOGY_PILLARS = [
  {
    num: "PILLAR 01",
    title: "Execution over Talk",
    icon: Terminal,
    desc: "Building working prototypes and production systems over endless discussions. Real software shipped to users outweighs abstract theory.",
  },
  {
    num: "PILLAR 02",
    title: "Interdependence",
    icon: GitBranch,
    desc: "Systems engineering, AI research, and product craft operate as one cohesive unit—eliminating friction between idea and launch.",
  },
  {
    num: "PILLAR 03",
    title: "Radical Resourcefulness",
    icon: Zap,
    desc: "Turning hard technical constraints into elegant, lean architectures rather than throwing unnecessary complexity at problems.",
  },
];

const VENTURES = [
  {
    code: "VENTURE 01",
    status: "LIVE",
    name: "Qwik Mailer",
    desc: "Transactional email API, authenticated SMTP relay, domain verification, and inbound email routing built for modern software teams.",
    href: "https://www.qwikmailer.in",
    domain: "qwikmailer.in",
  },
  {
    code: "VENTURE 02",
    status: "LIVE",
    name: "QwikForms",
    desc: "Schema-driven form builder, custom-domain intake portals, and automated submission workflows for growing businesses.",
    href: "https://forms.qwikmailer.in",
    domain: "forms.qwikmailer.in",
  },
];

export default function SeptetLabsHomePage() {
  const href = useSeptetHref();

  return (
    <div>
      {/* ─── 1. Hero Section ─────────────────────────────────────────────── */}
      <section className="pt-20 sm:pt-28 pb-20 px-5 sm:px-6 border-b border-[#EAEAEA]">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-bold mb-8 uppercase tracking-wider bg-white border border-[#EAEAEA] text-black shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
            <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
            <span>Deep-Tech Research &amp; 0-to-1 Venture Lab</span>
          </div>

          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black tracking-tight mb-6 leading-[1.06] text-black">
            Architecting the unseen.
          </h1>

          <p className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed text-[#666666]">
            An independent technology lab building autonomous systems, applied AI solutions, and zero-to-one startups through relentless execution.
          </p>

          <div className="flex flex-col sm:flex-row gap-3.5 justify-center mb-16">
            <Link
              href={href("/ventures")}
              className="inline-flex items-center justify-center gap-2 text-sm sm:text-base px-7 py-3.5 rounded-md font-semibold text-white bg-[#2563EB] hover:bg-[#1d4ed8] shadow-[0_2px_10px_rgba(37,99,235,0.28)] transition-all"
            >
              <span>Explore Ventures</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              href={href("/philosophy")}
              className="inline-flex items-center justify-center gap-2 text-sm sm:text-base px-7 py-3.5 rounded-md font-semibold text-black bg-white border border-[#EAEAEA] hover:bg-gray-50 transition-colors shadow-2xs"
            >
              <Terminal size={16} className="text-[#2563EB]" />
              <span>Read Our Ideology</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left pt-8 border-t border-gray-100 max-w-3xl mx-auto">
            {CORE_FOCUS.map((item) => (
              <div
                key={item.tag}
                className="p-4 rounded-lg bg-[#FAFAFA] border border-[#EAEAEA]"
              >
                <div className="text-[10px] font-mono font-bold text-[#2563EB] uppercase mb-1">
                  {item.tag}
                </div>
                <div className="font-bold text-sm text-black">{item.title}</div>
                <div className="text-xs text-gray-500 mt-1 leading-relaxed">
                  {item.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 2. Core Ideology Preview ────────────────────────────────────── */}
      <section className="py-20 px-5 sm:px-6 border-b border-[#EAEAEA] bg-[#FAFAFA]/50">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-2 text-gray-500">
                Core Ideology
              </p>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-black">
                Engineered for asymmetric output
              </h2>
            </div>
            <Link
              href={href("/philosophy")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1d4ed8] shrink-0"
            >
              <span>Read full philosophy</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {IDEOLOGY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.num}
                  className="p-7 rounded-lg bg-white border border-[#EAEAEA] hover:border-gray-300 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-5 bg-[#F5F5F5] border border-[#EAEAEA]">
                    <Icon size={18} className="text-black" />
                  </div>
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2563EB] mb-1">
                    {pillar.num}
                  </div>
                  <h3 className="font-bold text-lg mb-2.5 text-black">{pillar.title}</h3>
                  <p className="text-sm leading-relaxed text-[#666666]">{pillar.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── 3. Featured Ventures & Research Links ───────────────────────── */}
      <section className="py-20 px-5 sm:px-6 border-b border-[#EAEAEA] bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-2 text-gray-500">
                Launched Ventures
              </p>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-black">
                From research to live software
              </h2>
            </div>
            <Link
              href={href("/ventures")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-black hover:text-[#2563EB] transition-colors shrink-0"
            >
              <span>View all ventures</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-10">
            {VENTURES.map((venture) => (
              <a
                key={venture.code}
                href={venture.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group p-7 rounded-xl bg-white border border-[#EAEAEA] hover:border-gray-400 hover:shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[11px] font-mono font-bold text-[#2563EB]">
                      {venture.code}
                    </span>
                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {venture.status}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-black mb-2 group-hover:text-[#2563EB] transition-colors">
                    {venture.name}
                  </h3>
                  <p className="text-sm text-[#666666] leading-relaxed mb-6">
                    {venture.desc}
                  </p>
                </div>
                <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-mono text-gray-500">
                  <span>{venture.domain}</span>
                  <span className="inline-flex items-center gap-1 font-sans font-semibold text-black">
                    Visit <ArrowUpRight size={13} />
                  </span>
                </div>
              </a>
            ))}
          </div>

          {/* Research & Contact Quick Split */}
          <div className="grid md:grid-cols-2 gap-6">
            <Link
              href={href("/research")}
              className="p-6 rounded-xl bg-[#FAFAFA] border border-[#EAEAEA] hover:border-gray-300 transition-colors flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-white border border-[#EAEAEA] flex items-center justify-center shrink-0">
                  <Cpu size={18} className="text-[#2563EB]" />
                </div>
                <div>
                  <div className="text-sm font-bold text-black">AI &amp; Systems Research</div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    Explore our focus on autonomous workflows &amp; model efficiency.
                  </div>
                </div>
              </div>
              <ArrowRight size={16} className="text-gray-400 shrink-0" />
            </Link>

            <Link
              href={href("/contact")}
              className="p-6 rounded-xl bg-[#FAFAFA] border border-[#EAEAEA] hover:border-gray-300 transition-colors flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-white border border-[#EAEAEA] flex items-center justify-center shrink-0">
                  <Layers size={18} className="text-black" />
                </div>
                <div>
                  <div className="text-sm font-bold text-black">Partner with Septet Labs</div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    Reach out for product collaborations, startups &amp; inquiries.
                  </div>
                </div>
              </div>
              <ArrowRight size={16} className="text-gray-400 shrink-0" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
