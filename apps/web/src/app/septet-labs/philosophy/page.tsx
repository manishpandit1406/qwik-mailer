"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useSeptetHref } from "@/components/septet/SeptetShell";

const MANIFESTO_SECTIONS = [
  {
    num: "01",
    title: "Execution over talk",
    paragraphs: [
      "Ideas are cheap until they run in production. We prefer shipping working prototypes and testing them against real usage over spending weeks polishing slide decks.",
      "Working software exposes assumptions immediately. Real latency, edge cases, and customer behavior teach us more in days than months of theoretical debate.",
    ],
  },
  {
    num: "02",
    title: "Interdependence",
    paragraphs: [
      "Most organizations slow down because research, engineering, and product live in separate silos with heavy handoff layers.",
      "At Septet Labs, research and product engineering sit together. Findings flow straight into real software, and customer problems shape what we study next.",
    ],
  },
  {
    num: "03",
    title: "Radical resourcefulness",
    paragraphs: [
      "Hard constraints usually produce better engineering. Rather than masking bottlenecks with unnecessary layers, we simplify the underlying architecture.",
      "Clean protocols, disciplined scope, and fast iteration let a focused lab compete with much larger teams without sacrificing reliability.",
    ],
  },
  {
    num: "04",
    title: "First principles",
    paragraphs: [
      "Before adopting any pattern or abstraction, we try to understand the fundamentals underneath—protocols, data flow, failure modes, and human ergonomics.",
      "That habit keeps our systems understandable, debuggable, and adaptable as AI and software tooling evolve.",
    ],
  },
];

export default function SeptetPhilosophyPage() {
  const href = useSeptetHref();

  return (
    <div className="px-6 py-16 sm:py-24">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-2xl pb-14 border-b border-[#E7E5E4]">
          <p className="text-[13px] font-medium text-[#2563EB] mb-3">Philosophy</p>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#111111] mb-5 leading-[1.08]">
            Quiet progress, loud results.
          </h1>
          <p className="text-base text-[#555555] leading-relaxed">
            Septet Labs was started around a simple observation: small, focused groups build better technology when they spend less time coordinating and more time making things work.
          </p>
        </div>

        <div className="divide-y divide-[#E7E5E4] border-b border-[#E7E5E4]">
          {MANIFESTO_SECTIONS.map((section) => (
            <section
              key={section.num}
              className="py-12 grid md:grid-cols-12 gap-6 md:gap-12 items-start"
            >
              <div className="md:col-span-4">
                <div className="text-xs font-mono text-[#888888] mb-1.5">
                  {section.num}
                </div>
                <h2 className="text-xl font-semibold tracking-tight text-[#111111]">
                  {section.title}
                </h2>
              </div>

              <div className="md:col-span-8 space-y-4">
                {section.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className="text-[15px] text-[#444444] leading-[1.7] max-w-2xl"
                  >
                    {p}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="pt-12 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#555555]">
            See how these principles translate into live products and research.
          </p>
          <div className="flex items-center gap-5">
            <Link
              href={href("/ventures")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111111] underline underline-offset-4 decoration-[#D4D4D4] hover:decoration-[#111111]"
            >
              <span>Ventures</span>
              <ArrowRight size={14} />
            </Link>
            <Link
              href={href("/research")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111111] underline underline-offset-4 decoration-[#D4D4D4] hover:decoration-[#111111]"
            >
              <span>Research</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
