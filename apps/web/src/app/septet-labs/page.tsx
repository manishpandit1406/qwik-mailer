"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SEPTET_APPLY_URL, useSeptetHref } from "@/components/septet/SeptetShell";

const CORE_VECTORS = [
  {
    num: "01",
    label: "Foundation",
    title: "Autonomous Systems",
    desc: "Multi-agent cognitive engines with deterministic execution bounds.",
  },
  {
    num: "02",
    label: "Research Vector",
    title: "High-Density AI Models",
    desc: "Extreme quantization and latency compression for edge hardware.",
  },
  {
    num: "03",
    label: "Venture Engine",
    title: "Zero-to-One Startups",
    desc: "From whitepaper to production codebases in 48-hour sprint cycles.",
  },
];

const IDEOLOGY = [
  {
    num: "01",
    title: "Execution over talk",
    desc: "Building working prototypes and functional code over endless discussions and slides.",
  },
  {
    num: "02",
    title: "Interdependence",
    desc: "Research, systems engineering, and product craft operating as a single cognitive mesh.",
  },
  {
    num: "03",
    title: "Radical resourcefulness",
    desc: "Engineering lighter quantization, leaner runtimes, and clean protocols instead of throwing excess compute at bottlenecks.",
  },
];

const RESEARCH_PREVIEW = [
  {
    tag: "SYS // 01",
    name: "Hyperion Agent Runtime",
    desc: "Deterministic agent state runtime with zero-copy memory transfers and sub-millisecond thread scheduling.",
    stack: "Rust · Bare Metal · Zero-Copy",
  },
  {
    tag: "AI // 02",
    name: "NeuralFold Quantizer",
    desc: "Lossless 2.4-bit model distillation designed for consumer edge hardware and minimal power draw.",
    stack: "CUDA · Matrix Distillation · PyTorch",
  },
  {
    tag: "NET // 03",
    name: "Chronos Consensus Mesh",
    desc: "Decentralized state verification for multi-agent swarms with zero-overhead proof generation.",
    stack: "Zero-Knowledge · gRPC · Go",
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
            Deep-Tech Research &amp; 0-to-1 Startup Lab
          </p>
          <h1 className="text-4xl sm:text-5xl md:text-[56px] font-semibold tracking-[-0.03em] leading-[1.06] text-[#111111] mb-6">
            Architecting the unseen.
          </h1>
          <p className="text-base sm:text-lg text-[#555555] leading-relaxed max-w-2xl mb-9">
            Building autonomous systems, high-density AI solutions, and zero-to-one startups through relentless execution.
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              href={href("/research")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium bg-[#111111] text-white hover:bg-[#2a2a2a] transition-colors"
            >
              <span>Explore research</span>
              <ArrowRight size={15} />
            </Link>
            <Link
              href={href("/philosophy")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111111] underline underline-offset-4 decoration-[#D4D4D4] hover:decoration-[#111111] transition-colors"
            >
              <span>Read manifesto</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* 3-Column Foundation / Vector / Engine */}
      <section className="max-w-5xl mx-auto border-t border-[#E7E5E4] py-14">
        <div className="grid md:grid-cols-3 gap-10">
          {CORE_VECTORS.map((item) => (
            <div key={item.num}>
              <div className="text-[11px] font-mono text-[#888888] mb-2">
                {item.num} · {item.label}
              </div>
              <h2 className="text-[16px] font-semibold text-[#111111] mb-2">
                {item.title}
              </h2>
              <p className="text-sm text-[#555555] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Ideology + Research Testbeds Split */}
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
              {IDEOLOGY.map((p) => (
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

          {/* Right: Research Testbeds */}
          <div className="lg:col-span-6">
            <div className="flex items-baseline justify-between mb-6">
              <h2 className="text-lg font-semibold tracking-tight text-[#111111]">
                Frontier research
              </h2>
              <Link
                href={href("/research")}
                className="text-xs font-medium text-[#666666] hover:text-[#111111] transition-colors"
              >
                All testbeds →
              </Link>
            </div>

            <div className="divide-y divide-[#E7E5E4] border-y border-[#E7E5E4]">
              {RESEARCH_PREVIEW.map((item) => (
                <Link
                  key={item.tag}
                  href={href("/research")}
                  className="group py-5 block"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[15px] font-semibold text-[#111111] group-hover:text-[#2563EB] transition-colors">
                      {item.name}
                    </span>
                    <span className="text-[11px] font-mono text-[#888888]">
                      {item.tag}
                    </span>
                  </div>
                  <p className="text-sm text-[#555555] leading-relaxed mb-1.5">
                    {item.desc}
                  </p>
                  <span className="text-xs font-mono text-[#888888]">{item.stack}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Bottom Callout */}
      <section className="max-w-5xl mx-auto border-t border-[#E7E5E4] py-14 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-[#555555]">
          Building at the frontier? Join a sprint or start a conversation with the lab.
        </p>
        <div className="flex items-center gap-5 shrink-0">
          <a
            href={SEPTET_APPLY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#111111] underline underline-offset-4 decoration-[#D4D4D4] hover:decoration-[#111111]"
          >
            <span>Submit proof of work</span>
            <ArrowUpRight size={14} />
          </a>
          <Link
            href={href("/contact")}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#666666] hover:text-[#111111]"
          >
            <span>Contact</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </section>
    </div>
  );
}
