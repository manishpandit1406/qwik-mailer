"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useSeptetHref } from "@/components/septet/SeptetShell";

const TOPICS = [
  {
    id: "autonomous",
    num: "01",
    title: "Autonomous Systems",
    headline: "Software workflows that execute reliably without babysitting.",
    paragraphs: [
      "Modern software teams rely on dozens of disconnected background triggers. We study how structured agent workflows can handle multi-step tasks while staying predictable and easy to inspect.",
      "Our focus is on clear state transitions, explicit failure recovery, and measurable execution rather than open-ended black boxes.",
    ],
    areas: [
      "Reliable multi-step tool execution",
      "Asynchronous job isolation and retry design",
      "Inspectable audit trails for automated actions",
    ],
  },
  {
    id: "ai-efficiency",
    num: "02",
    title: "High-Density AI Models",
    headline: "Right-sized intelligence tuned for real latency and cost.",
    paragraphs: [
      "Not every problem needs the largest frontier model. Many real-world tasks—structured parsing, classification, short drafts, and triage—run better on smaller, task-specific pipelines.",
      "We explore prompt discipline, model routing, and quantization techniques that keep latency low enough for everyday developer products.",
    ],
    areas: [
      "Task routing across fast and reasoning models",
      "Deterministic structured outputs for backend APIs",
      "Practical evaluation against real product edge cases",
    ],
  },
  {
    id: "messaging-trust",
    num: "03",
    title: "Messaging & Deliverability",
    headline: "Trustworthy communication protocols at scale.",
    paragraphs: [
      "Sending transactional messages reliably requires more than calling an endpoint. Domain alignment, cryptographic verification, and rapid abuse detection determine whether critical messages reach users.",
      "Lessons from building Qwik Mailer directly feed into our ongoing work on reputation scoring and automated suppression.",
    ],
    areas: [
      "Domain verification and authentication checks",
      "Automated bounce and complaint handling",
      "Signal-based sender reputation protection",
    ],
  },
];

export default function SeptetResearchPage() {
  const href = useSeptetHref();
  const [activeId, setActiveId] = useState(TOPICS[0].id);
  const current = TOPICS.find((t) => t.id === activeId) ?? TOPICS[0];

  return (
    <div className="px-6 py-16 sm:py-24">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-2xl pb-14 border-b border-[#E7E5E4]">
          <p className="text-[13px] font-medium text-[#2563EB] mb-3">Research</p>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#111111] mb-5 leading-[1.08]">
            Questions we are working on.
          </h1>
          <p className="text-base text-[#555555] leading-relaxed">
            Our research is practical by design: we study problems directly tied to building faster, safer, and more autonomous software.
          </p>
        </div>

        {/* Clean Two-Column Index Layout */}
        <div className="py-12 grid md:grid-cols-12 gap-10 border-b border-[#E7E5E4]">
          {/* Topic Selector */}
          <div className="md:col-span-4 space-y-1">
            {TOPICS.map((topic) => {
              const selected = topic.id === activeId;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setActiveId(topic.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-md transition-colors flex items-baseline gap-3 ${
                    selected
                      ? "bg-[#F3F3F0] text-[#111111] font-medium"
                      : "text-[#666666] hover:text-[#111111] hover:bg-[#F8F8F6]"
                  }`}
                >
                  <span className="text-xs font-mono text-[#999999]">{topic.num}</span>
                  <span className="text-sm">{topic.title}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Note */}
          <div className="md:col-span-8 space-y-6">
            <div>
              <div className="text-xs font-mono text-[#2563EB] mb-2">
                {current.num} / {current.title}
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-[#111111]">
                {current.headline}
              </h2>
            </div>

            <div className="space-y-4">
              {current.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className="text-[15px] text-[#444444] leading-[1.7] max-w-2xl"
                >
                  {p}
                </p>
              ))}
            </div>

            <div className="pt-6 border-t border-[#E7E5E4]">
              <div className="text-xs font-medium text-[#888888] uppercase tracking-wider mb-3">
                Current Focus
              </div>
              <ul className="space-y-2 text-sm text-[#333333]">
                {current.areas.map((a) => (
                  <li key={a} className="flex items-start gap-2.5">
                    <span className="text-[#2563EB] select-none">—</span>
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-12 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#555555]">
            Our research powers real products in production today.
          </p>
          <Link
            href={href("/ventures")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111111] underline underline-offset-4 decoration-[#D4D4D4] hover:decoration-[#111111]"
          >
            <span>Explore ventures</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
