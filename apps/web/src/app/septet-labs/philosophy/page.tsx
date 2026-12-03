"use client";

import Link from "next/link";
import { ArrowRight, Compass, GitBranch, Layers, Terminal, Zap } from "lucide-react";
import { useSeptetHref } from "@/components/septet/SeptetShell";

const PRINCIPLES = [
  {
    code: "01",
    tag: "CORE PRINCIPLE",
    title: "Execution over Talk",
    icon: Terminal,
    summary:
      "Building working prototypes and real systems outweighs endless discussions, slides, and committee delays.",
    detail:
      "Every thesis at Septet Labs is tested in real software. Working products, real latency measurements, and live user feedback resolve debates faster than weeks of theoretical planning.",
    metricLabel: "STANDARD",
    metricValue: "SHIPPED SOFTWARE",
  },
  {
    code: "02",
    tag: "CORE PRINCIPLE",
    title: "Interdependence",
    icon: GitBranch,
    summary:
      "Systems engineering, applied AI research, and product design move as one tight loop without rigid handoffs.",
    detail:
      "When research and product engineering sit together, breakthroughs translate directly into user-facing capabilities without translation loss or bureaucratic bottlenecks.",
    metricLabel: "STRUCTURE",
    metricValue: "ZERO SILOS",
  },
  {
    code: "03",
    tag: "CORE PRINCIPLE",
    title: "Radical Resourcefulness",
    icon: Zap,
    summary:
      "Hard constraints inspire cleaner engineering. We build lean architectures rather than masking flaws with brute force.",
    detail:
      "Whether optimizing inference pipelines or designing high-throughput messaging queues, we focus on architectural clarity, predictable performance, and durable fundamentals.",
    metricLabel: "APPROACH",
    metricValue: "LEAN ARCHITECTURE",
  },
  {
    code: "04",
    tag: "CORE PRINCIPLE",
    title: "First-Principles Craft",
    icon: Compass,
    summary:
      "We study underlying protocols, mathematics, and user behavior directly instead of blindly stacking abstractions.",
    detail:
      "Understanding the metal, the network, and the domain deeply lets us build tools that remain fast, reliable, and adaptable as technology evolves.",
    metricLabel: "MINDSET",
    metricValue: "FIRST PRINCIPLES",
  },
];

export default function SeptetPhilosophyPage() {
  const href = useSeptetHref();

  return (
    <div className="py-16 sm:py-24 px-5 sm:px-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="max-w-3xl mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-[#FAFAFA] border border-[#EAEAEA] text-[#2563EB] mb-5">
            Manifesto &amp; Core Ideology
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-black mb-5 leading-[1.08]">
            Quiet progress, loud results.
          </h1>
          <p className="text-base sm:text-lg text-[#666666] leading-relaxed">
            Traditional organizations often slow down under coordination drag and endless meetings. Septet Labs exists around a simple belief: small, deeply focused builders ship disproportionate value when freed from unnecessary layers.
          </p>
        </div>

        {/* Principles Grid */}
        <div className="grid md:grid-cols-2 gap-6 mb-16">
          {PRINCIPLES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.code}
                className="p-7 sm:p-8 rounded-xl bg-white border border-[#EAEAEA] hover:border-gray-300 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-10 h-10 rounded-lg bg-[#FAFAFA] border border-[#EAEAEA] flex items-center justify-center">
                      <Icon size={18} className="text-black" />
                    </div>
                    <span className="text-xs font-mono font-bold text-[#2563EB]">
                      {item.tag} // {item.code}
                    </span>
                  </div>

                  <h2 className="text-xl font-bold text-black mb-2.5">{item.title}</h2>
                  <p className="text-sm font-medium text-gray-800 mb-3 leading-relaxed">
                    {item.summary}
                  </p>
                  <p className="text-xs sm:text-sm text-[#666666] leading-relaxed mb-6">
                    {item.detail}
                  </p>
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-gray-400">{item.metricLabel}</span>
                  <span className="font-bold text-black">{item.metricValue}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Vision Statement Card */}
        <div className="rounded-2xl border border-[#EAEAEA] bg-[#FAFAFA] p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#2563EB] uppercase mb-2">
              <Layers size={14} /> From Lab to Production
            </div>
            <h3 className="text-2xl font-bold text-black mb-2">
              Ideas only matter when they work in the real world.
            </h3>
            <p className="text-sm text-[#666666] leading-relaxed">
              Every research thesis at Septet Labs aims toward real-world products people and developers rely on every day.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href={href("/ventures")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-[#2563EB] text-white hover:bg-[#1d4ed8] transition-colors"
            >
              <span>See Our Ventures</span>
              <ArrowRight size={15} />
            </Link>
            <Link
              href={href("/research")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-white border border-[#EAEAEA] text-black hover:bg-gray-50 transition-colors"
            >
              <span>Research Focus</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
