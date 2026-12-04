"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SEPTET_APPLY_URL, useSeptetHref } from "@/components/septet/SeptetShell";

const VENTURE_TRACKS = [
  {
    num: "01",
    tag: "Autonomous Systems",
    title: "Agentic Runtimes & Tooling",
    description:
      "Turning low-level cognitive execution engines into fault-tolerant software platforms with deterministic bounds.",
    focus: "Low-latency scheduling, memory safety, and verifiable pipelines",
  },
  {
    num: "02",
    tag: "Applied Intelligence",
    title: "Edge & Compact AI Products",
    description:
      "Deploying distilled, quantized neural architectures where privacy, response speed, and hardware efficiency matter most.",
    focus: "Quantized inference, multi-modal perception, and model compression",
  },
  {
    num: "03",
    tag: "Zero-to-One Incubation",
    title: "Standalone Deep-Tech Startups",
    description:
      "Spun out directly from working lab prototypes—skipping bloated planning cycles in favor of real benchmarks and shipped code.",
    focus: "Whitepaper to functional production artifact",
  },
];

export default function SeptetVenturesPage() {
  const href = useSeptetHref();

  return (
    <div className="px-6 py-16 sm:py-24">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-2xl pb-14 border-b border-[#E7E5E4]">
          <p className="text-[13px] font-medium text-[#2563EB] mb-3">
            Zero-to-One Venture Engine
          </p>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#111111] mb-5 leading-[1.08]">
            From hypothesis to production software.
          </h1>
          <p className="text-base text-[#555555] leading-relaxed">
            Septet Labs incubates focused deep-tech ventures born from our core research in autonomous systems and compact AI.
          </p>
        </div>

        <div className="divide-y divide-[#E7E5E4] border-b border-[#E7E5E4]">
          {VENTURE_TRACKS.map((track) => (
            <section
              key={track.num}
              className="py-12 grid md:grid-cols-12 gap-8 items-start"
            >
              <div className="md:col-span-4 space-y-1">
                <div className="text-xs font-mono text-[#888888]">
                  {track.num} / {track.tag}
                </div>
                <h2 className="text-xl font-semibold tracking-tight text-[#111111]">
                  {track.title}
                </h2>
              </div>

              <div className="md:col-span-5">
                <p className="text-[15px] text-[#444444] leading-relaxed">
                  {track.description}
                </p>
              </div>

              <div className="md:col-span-3">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#888888] mb-1">
                  Focus
                </div>
                <p className="text-xs text-[#555555] leading-relaxed">{track.focus}</p>
              </div>
            </section>
          ))}
        </div>

        {/* Fellowship / Proof of Work Callout */}
        <div className="py-12 border-b border-[#E7E5E4] grid md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-8 space-y-2">
            <div className="text-xs font-mono text-[#2563EB]">OPEN VECTOR · INVITE / APPLICATION</div>
            <h3 className="text-2xl font-semibold tracking-tight text-[#111111]">
              Guest Builder Sprint Seat
            </h3>
            <p className="text-sm text-[#555555] leading-relaxed max-w-xl">
              We periodically sponsor exceptional builders and researchers to collaborate on zero-to-one sprints. No resume theater—only GitHub PRs and working code.
            </p>
          </div>
          <div className="md:col-span-4 md:text-right">
            <a
              href={SEPTET_APPLY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md text-sm font-medium bg-[#111111] text-white hover:bg-[#2a2a2a] transition-colors"
            >
              <span>Submit proof of work</span>
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>

        <div className="pt-12 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#555555]">
            Interested in collaborating or partnering with the lab?
          </p>
          <Link
            href={href("/contact")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111111] underline underline-offset-4 decoration-[#D4D4D4] hover:decoration-[#111111]"
          >
            <span>Initiate conversation</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
