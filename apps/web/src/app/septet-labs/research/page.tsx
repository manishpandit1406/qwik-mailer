"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useSeptetHref } from "@/components/septet/SeptetShell";

const TESTBEDS = [
  {
    id: "hyperion",
    code: "SYS // 01",
    status: "Open Spec",
    title: "Hyperion Agent Runtime",
    headline: "Deterministic agent state runtime with zero-copy memory transfers.",
    overview:
      "Built to keep autonomous multi-agent execution predictable under strict latency and memory budgets, combining deterministic state transitions with sub-millisecond scheduling.",
    highlights: [
      "Zero-copy memory transfers across worker boundaries",
      "Sub-millisecond thread scheduling",
      "Hardware-accelerated memory paging and isolation",
    ],
    tags: ["Rust", "Bare Metal", "Zero-Copy"],
  },
  {
    id: "neuralfold",
    code: "AI // 02",
    status: "Benchmarking",
    title: "NeuralFold Quantizer",
    headline: "Lossless 2.4-bit model distillation for consumer edge hardware.",
    overview:
      "Rather than scaling hardware blindly, NeuralFold compresses model weights and inference paths so autonomous perception trees can run locally with minimal power draw.",
    highlights: [
      "Extreme low-bit parameter quantization",
      "Matrix distillation preserving reasoning fidelity",
      "Latency compression tuned for edge runtimes",
    ],
    tags: ["CUDA", "Matrix Distillation", "PyTorch"],
  },
  {
    id: "chronos",
    code: "NET // 03",
    status: "Testbed Pilot",
    title: "Chronos Consensus Mesh",
    headline: "Decentralized state verification for autonomous multi-agent swarms.",
    overview:
      "Enables distributed nodes and autonomous software agents to reach verifiable agreement with minimal communication overhead and deterministic state proofs.",
    highlights: [
      "Zero-overhead proof generation across peers",
      "Fault-tolerant peer-to-peer agreement",
      "Low-latency state synchronization",
    ],
    tags: ["Zero-Knowledge", "gRPC", "Go"],
  },
];

export default function SeptetResearchPage() {
  const href = useSeptetHref();
  const [activeId, setActiveId] = useState(TESTBEDS[0].id);
  const current = TESTBEDS.find((t) => t.id === activeId) ?? TESTBEDS[0];

  return (
    <div className="px-6 py-16 sm:py-24">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-2xl pb-14 border-b border-[#E7E5E4]">
          <p className="text-[13px] font-medium text-[#2563EB] mb-3">
            Active R&amp;D Initiatives
          </p>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#111111] mb-5 leading-[1.08]">
            Frontier research testbeds.
          </h1>
          <p className="text-base text-[#555555] leading-relaxed">
            Deep-tech systems and zero-to-one experiments evaluated against strict mathematical and latency bounds.
          </p>
        </div>

        {/* Interactive Two-Column Index */}
        <div className="py-12 grid md:grid-cols-12 gap-10 border-b border-[#E7E5E4]">
          <div className="md:col-span-4 space-y-1">
            {TESTBEDS.map((item) => {
              const selected = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  className={`w-full text-left px-3 py-3 rounded-md transition-colors flex flex-col gap-0.5 ${
                    selected
                      ? "bg-[#F3F3F0] text-[#111111]"
                      : "text-[#666666] hover:text-[#111111] hover:bg-[#F8F8F6]"
                  }`}
                >
                  <span className="text-[10px] font-mono text-[#888888]">{item.code}</span>
                  <span className={`text-sm ${selected ? "font-semibold" : "font-medium"}`}>
                    {item.title}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="md:col-span-8 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono mb-2">
                <span className="text-[#2563EB]">{current.code}</span>
                <span className="text-[#D4D4D4]">/</span>
                <span className="text-[#666666]">{current.status}</span>
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-[#111111] mb-2">
                {current.title}
              </h2>
              <p className="text-sm font-medium text-[#333333]">{current.headline}</p>
            </div>

            <p className="text-[15px] text-[#444444] leading-[1.7] max-w-2xl">
              {current.overview}
            </p>

            <div className="pt-5 border-t border-[#E7E5E4]">
              <div className="text-xs font-medium text-[#888888] uppercase tracking-wider mb-3">
                Architecture Focus
              </div>
              <ul className="space-y-2 text-sm text-[#333333] mb-6">
                {current.highlights.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span className="text-[#2563EB] select-none">—</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-2">
                {current.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs font-mono px-2.5 py-1 rounded bg-[#F5F5F4] text-[#444444]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-12 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#555555]">
            Explore how research moves into zero-to-one products.
          </p>
          <Link
            href={href("/ventures")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111111] underline underline-offset-4 decoration-[#D4D4D4] hover:decoration-[#111111]"
          >
            <span>Venture engine</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
