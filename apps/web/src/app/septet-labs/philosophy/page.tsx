"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useSeptetHref } from "@/components/septet/SeptetShell";

const MANIFESTO_SECTIONS = [
  {
    num: "01",
    title: "Execution over talk",
    paragraphs: [
      "Building working prototypes and functional code matters more than endless discussions. We believe working software and real latency benchmarks invalidate thousands of words of theory.",
      "Every hypothesis is tested in code early. Compiling systems and live benchmarks settle architectural questions faster than committee meetings.",
    ],
  },
  {
    num: "02",
    title: "Interdependence",
    paragraphs: [
      "Traditional organizations suffer from coordination drag, endless meetings, and political overhead.",
      "We operate with zero hierarchy drag—systems engineers, AI researchers, and product architects collaborate as a single cognitive mesh where breakthroughs move straight into production.",
    ],
  },
  {
    num: "03",
    title: "Radical resourcefulness",
    paragraphs: [
      "Turning complex technical bottlenecks into scalable systems does not require throwing massive compute at every problem.",
      "We engineer lighter quantization, leaner runtimes, and cleaner protocols—achieving high output through architectural precision.",
    ],
  },
  {
    num: "04",
    title: "Zero-to-one velocity",
    paragraphs: [
      "From mathematical framing and interface contracts to tested, deployed artifacts, we compress the loop between abstract research and working reality.",
    ],
  },
];

export default function SeptetPhilosophyPage() {
  const href = useSeptetHref();

  return (
    <div className="px-6 py-16 sm:py-24">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-2xl pb-14 border-b border-[#E7E5E4]">
          <p className="text-[13px] font-medium text-[#2563EB] mb-3">
            Core Ideology &amp; Manifesto
          </p>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#111111] mb-5 leading-[1.08]">
            Engineered for asymmetric output.
          </h1>
          <p className="text-base text-[#555555] leading-relaxed">
            Quiet progress, loud results. Septet Labs exists to turn frontier systems and AI research into lean, durable zero-to-one ventures.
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
                  PILLAR {section.num}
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
            See our frontier research testbeds and venture thesis.
          </p>
          <div className="flex items-center gap-5">
            <Link
              href={href("/research")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111111] underline underline-offset-4 decoration-[#D4D4D4] hover:decoration-[#111111]"
            >
              <span>Research</span>
              <ArrowRight size={14} />
            </Link>
            <Link
              href={href("/ventures")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111111] underline underline-offset-4 decoration-[#D4D4D4] hover:decoration-[#111111]"
            >
              <span>Ventures</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
