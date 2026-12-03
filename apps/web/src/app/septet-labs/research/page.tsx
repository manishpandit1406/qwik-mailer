"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BrainCircuit, Cpu, Network, ShieldCheck } from "lucide-react";
import { useSeptetHref } from "@/components/septet/SeptetShell";

const RESEARCH_AREAS = [
  {
    id: "autonomous",
    code: "VECTOR // 01",
    title: "Autonomous Systems",
    icon: Cpu,
    headline: "Deterministic software orchestration with clear guardrails.",
    overview:
      "We study how autonomous multi-step software systems can execute complex operational workflows reliably—combining structured state transitions, validation contracts, and verifiable side effects.",
    focusPoints: [
      "Multi-step tool execution with strict failure recovery",
      "Low-latency event processing and asynchronous job queues",
      "Predictable guardrails for production software automation",
    ],
  },
  {
    id: "ai-models",
    code: "VECTOR // 02",
    title: "Applied AI & Efficiency",
    icon: BrainCircuit,
    headline: "High-density intelligence tailored for real latency & cost bounds.",
    overview:
      "Rather than relying on oversized models for every task, our AI research explores task-specific routing, structured extraction, and lightweight optimization that stays fast under production load.",
    focusPoints: [
      "Model routing between lightweight and reasoning tiers",
      "Automated drafting, summarization & structured parsing",
      "Evaluation harnesses for accuracy and deterministic JSON output",
    ],
  },
  {
    id: "systems",
    code: "VECTOR // 03",
    title: "Resilient Messaging & Trust",
    icon: ShieldCheck,
    headline: "High-integrity communication protocols and abuse prevention.",
    overview:
      "Modern developer products depend on trustworthy delivery and clean reputation signals. We engineer verification pipelines, real-time telemetry, and automated anti-abuse scoring.",
    focusPoints: [
      "Cryptographic domain authentication and policy verification",
      "Real-time reputation scoring & automated bounce suppression",
      "High-integrity webhook delivery with verifiable event trails",
    ],
  },
];

export default function SeptetResearchPage() {
  const href = useSeptetHref();
  const [activeArea, setActiveArea] = useState(RESEARCH_AREAS[0].id);

  const selected =
    RESEARCH_AREAS.find((r) => r.id === activeArea) ?? RESEARCH_AREAS[0];
  const SelectedIcon = selected.icon;

  return (
    <div className="py-16 sm:py-24 px-5 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-3xl mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-[#FAFAFA] border border-[#EAEAEA] text-[#2563EB] mb-5">
            Applied R&amp;D Vectors
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-black mb-5 leading-[1.08]">
            Research grounded in working systems.
          </h1>
          <p className="text-base sm:text-lg text-[#666666] leading-relaxed">
            Our engineering research focuses on solving practical bottlenecks across autonomous workflows, applied AI latency, and trustworthy software communication.
          </p>
        </div>

        {/* Interactive Focus Switcher */}
        <div className="grid lg:grid-cols-12 gap-6 mb-14">
          <div className="lg:col-span-4 space-y-2.5">
            {RESEARCH_AREAS.map((area) => {
              const Icon = area.icon;
              const isSelected = area.id === activeArea;
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => setActiveArea(area.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 ${
                    isSelected
                      ? "bg-white border-black shadow-2xs"
                      : "bg-[#FAFAFA] border-[#EAEAEA] hover:bg-white hover:border-gray-300"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                      isSelected
                        ? "bg-black text-white border-black"
                        : "bg-white text-gray-600 border-[#EAEAEA]"
                    }`}
                  >
                    <Icon size={15} />
                  </div>
                  <div>
                    <div className="text-[10px] font-mono font-bold text-[#2563EB]">
                      {area.code}
                    </div>
                    <div className="text-sm font-bold text-black mt-0.5">{area.title}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 rounded-2xl bg-white border border-[#EAEAEA] p-7 sm:p-9 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <SelectedIcon size={18} className="text-[#2563EB]" />
                <span className="text-xs font-mono font-bold text-[#2563EB]">
                  {selected.code}
                </span>
              </div>

              <h2 className="text-2xl font-bold text-black tracking-tight mb-2">
                {selected.headline}
              </h2>
              <p className="text-sm text-[#666666] leading-relaxed mb-6">
                {selected.overview}
              </p>

              <div className="space-y-2.5 pt-5 border-t border-gray-100">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-gray-400">
                  Core Exploration Areas
                </div>
                {selected.focusPoints.map((pt) => (
                  <div key={pt} className="flex items-center gap-2.5 text-sm text-gray-800">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0" />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-gray-500 inline-flex items-center gap-1.5">
                <Network size={13} /> Applied directly across Septet Labs ventures
              </span>
              <Link
                href={href("/ventures")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-black hover:text-[#2563EB]"
              >
                <span>See live products</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
