"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Cloud,
  GitBranch,
  Layers,
  Mail,
  Menu,
  Server,
  ShieldCheck,
  Terminal,
  X,
  Zap,
} from "lucide-react";

const HOSTED_FORM_URL =
  "https://apply.septetlabs.in/septet-labs-remote-internship-application";

const PRODUCTS = [
  {
    code: "PROD // 01",
    status: "LIVE IN PRODUCTION",
    statusStyle: "bg-emerald-50 text-emerald-700 border-emerald-200",
    name: "Qwik Mailer",
    tagline: "Transactional Email API, SMTP Relay & Inbound Routing",
    description:
      "Developer-first email infrastructure built on AWS for OTPs, password resets, billing receipts, and automated inbound email parsing with SPF, DKIM, and DMARC enforcement.",
    stack: ["AWS EC2", "Amazon S3", "Amazon SES", "PostgreSQL", "Redis"],
    href: "https://www.qwikmailer.in",
    cta: "Visit qwikmailer.in",
  },
  {
    code: "PROD // 02",
    status: "LIVE IN PRODUCTION",
    statusStyle: "bg-emerald-50 text-emerald-700 border-emerald-200",
    name: "QwikForms",
    tagline: "Hosted Form Builder, Intake Portals & Workflow Automation",
    description:
      "Multi-tenant form infrastructure powering custom-domain application portals, structured submission pipelines, automated notifications, and webhook integrations.",
    stack: ["Next.js", "Fastify", "BullMQ", "Amazon S3", "Custom Domains"],
    href: "https://forms.qwikmailer.in",
    cta: "Visit forms.qwikmailer.in",
  },
  {
    code: "R&D // 03",
    status: "ACTIVE DEVELOPMENT",
    statusStyle: "bg-blue-50 text-blue-700 border-blue-200",
    name: "Applied AI & Compute Runtime",
    tagline: "Autonomous Agent Pipelines & Low-Latency Tool Orchestration",
    description:
      "Applied AI systems for automated workflow triage, intelligent document generation, spam/reputation scoring, and efficient cloud inference orchestration.",
    stack: ["Multi-Agent Workflows", "LLM Tool Calling", "Distributed Workers"],
    href: "#research",
    cta: "Explore R&D Initiatives",
  },
];

const PILLARS = [
  {
    num: "PILLAR 01",
    title: "Execution over Talk",
    icon: Terminal,
    desc: "We prioritize shipping production software over endless theory. Working codebases, automated telemetry, and real customer workloads validate every architectural decision.",
    footerLeft: "CORE FOCUS",
    footerRight: "PRODUCTION SOFTWARE",
  },
  {
    num: "PILLAR 02",
    title: "Cross-Functional Ownership",
    icon: GitBranch,
    desc: "A synchronized 7-member unit where systems engineers, AI researchers, product architects, and growth leads ship together without organizational drag.",
    footerLeft: "OPERATING MODEL",
    footerRight: "HIGH VELOCITY",
  },
  {
    num: "PILLAR 03",
    title: "Cloud Efficiency",
    icon: Zap,
    desc: "Rather than over-provisioning infrastructure, we engineer lean runtimes, strict queue isolation, and predictable unit economics from day one.",
    footerLeft: "INFRASTRUCTURE",
    footerRight: "COST-EFFICIENT SCALE",
  },
];

const SQUAD_ROLES = [
  {
    code: "PILLAR // 01",
    badge: "Lead Architect",
    featured: true,
    title: "Team Lead",
    role: "Founding Lead & Systems Architecture",
    desc: "Oversees product architecture, cloud infrastructure strategy, and zero-to-one execution across all Septet Labs platforms.",
    bullets: ["End-to-End Cloud Architecture", "Product & Venture Strategy"],
  },
  {
    code: "PILLAR // 02",
    title: "Systems Builder",
    role: "Distributed Systems & Cloud Infra",
    desc: "Engineers high-throughput backend pipelines, queue workers, SMTP/messaging relays, and fault-tolerant AWS services.",
    bullets: ["TypeScript, Rust & Node.js", "High-Throughput Queues & Storage"],
  },
  {
    code: "PILLAR // 03",
    title: "Platform Engineer",
    role: "APIs, Web Runtimes & DevTools",
    desc: "Builds developer dashboards, REST APIs, multi-tenant auth, webhook pipelines, and customer-facing SaaS workflows.",
    bullets: ["Developer APIs & SDKs", "Real-Time Telemetry & Logs"],
  },
  {
    code: "PILLAR // 04",
    title: "AI / R&D Specialist",
    role: "Model Optimization & Inference",
    desc: "Researches compact reasoning workflows, prompt/eval harnesses, and latency-optimized inference pipelines.",
    bullets: ["LLM Evaluation & Routing", "Latency & Cost Optimization"],
  },
  {
    code: "PILLAR // 05",
    title: "Applied AI Engineer",
    role: "Autonomous Workflows & Automation",
    desc: "Integrates multi-modal AI capabilities into production tools including intelligent replies, form automation, and anomaly detection.",
    bullets: ["Multi-Modal Tool Calling", "Automated Abuse & Triage Agents"],
  },
  {
    code: "PILLAR // 06",
    title: "Product Manager",
    role: "Developer Experience & Specs",
    desc: "Translates complex infrastructure primitives into intuitive developer workflows, documentation, and product roadmaps.",
    bullets: ["Technical Specifications", "Customer Onboarding & DX"],
  },
  {
    code: "PILLAR // 07",
    title: "Growth & DevRel Lead",
    role: "Ecosystem & Go-To-Market",
    desc: "Drives developer adoption, technical content, startup partnerships, and community distribution across launched products.",
    bullets: ["Developer Ecosystem & GTM", "Partnerships & Distribution"],
  },
];

const RESEARCH_INITIATIVES = [
  {
    code: "SYS // 01",
    badge: "INFRASTRUCTURE",
    badgeStyle: "bg-emerald-50 text-emerald-700 border-emerald-200",
    title: "Hyperion Worker Runtime",
    desc: "Deterministic background job and messaging pipeline designed for isolated tenant throughput, webhook retries, and predictable delivery SLAs.",
    tags: ["BullMQ", "Redis", "PostgreSQL"],
  },
  {
    code: "AI // 02",
    badge: "OPTIMIZATION",
    badgeStyle: "bg-blue-50 text-blue-700 border-blue-200",
    title: "NeuralFold Quantizer",
    desc: "Lightweight model distillation and routing benchmarks for running structured classification and extraction tasks with minimal compute overhead.",
    tags: ["PyTorch", "Quantization", "Edge Inference"],
  },
  {
    code: "SEC // 03",
    badge: "DELIVERABILITY",
    badgeStyle: "bg-emerald-50 text-emerald-700 border-emerald-200",
    title: "Guardian Reputation Engine",
    desc: "Automated bounce classification, domain DNS verification (SPF, DKIM, DMARC), and real-time sender health scoring for cloud messaging.",
    tags: ["SPF / DKIM / DMARC", "SNS Telemetry", "Suppression"],
  },
];

const SPRINT_PHASES = [
  {
    time: "00:00 — 08:00",
    title: "Architecture Spec & Data Contracts",
    desc: "Define core API contracts, PostgreSQL schemas, security boundaries, and measurable latency targets.",
  },
  {
    time: "08:00 — 24:00",
    title: "Core Backend, Queues & Infrastructure",
    desc: "Implement API routes, worker queues, storage integration, and automated validation tests.",
  },
  {
    time: "24:00 — 36:00",
    title: "Frontend UX & Applied AI Integration",
    desc: "Build the production web interface, wire real-time telemetry, and stress-test edge failure modes.",
  },
  {
    time: "36:00 — 48:00",
    title: "Cloud Rollout, Monitoring & Launch",
    desc: "Deploy to AWS production infrastructure, verify SSL/DNS and health checks, and ship to users.",
  },
];

export default function SeptetLabsPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [challengeModalOpen, setChallengeModalOpen] = useState(false);

  useEffect(() => {
    document.title = "Septet Labs — Cloud Developer Infrastructure & Applied AI Studio";
    const existingIcons = document.querySelectorAll("link[rel*='icon']");
    existingIcons.forEach((el) => el.setAttribute("href", "/septet-logo.png"));
    if (existingIcons.length === 0) {
      const link = document.createElement("link");
      link.rel = "icon";
      link.href = "/septet-logo.png";
      document.head.appendChild(link);
    }
  }, []);

  return (
    <div
      className="min-h-screen overflow-x-hidden font-sans selection:bg-black selection:text-white bg-white text-black relative"
      style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
    >
      {/* Subtle Dot Grid Background */}
      <div
        className="absolute inset-0 z-0 opacity-[0.035] pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(#000 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* ─── 1. Navigation Bar ──────────────────────────────────────────────── */}
      <nav className="fixed top-0 inset-x-0 z-50 border-b bg-white/90 backdrop-blur-md border-[#eaeaea]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between relative">
          <Link href="/septet-labs" className="flex items-center gap-2.5 font-bold text-lg group">
            <div className="w-8 h-8 rounded-md flex items-center justify-center bg-white border border-[#eaeaea] overflow-hidden shadow-sm group-hover:scale-105 transition-transform">
              <img
                src="/septet-logo.png"
                alt="Septet Labs"
                className="w-full h-full object-contain p-0.5"
              />
            </div>
            <span className="text-black tracking-tight font-extrabold text-base">
              Septet <span className="text-[#2563EB]">Labs</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-7 absolute left-1/2 -translate-x-1/2">
            <a href="#products" className="text-sm font-medium text-gray-600 hover:text-black transition-colors">
              Products
            </a>
            <a href="#architecture" className="text-sm font-medium text-gray-600 hover:text-black transition-colors">
              Principles
            </a>
            <a href="#squad" className="text-sm font-medium text-gray-600 hover:text-black transition-colors">
              Team
            </a>
            <a href="#research" className="text-sm font-medium text-gray-600 hover:text-black transition-colors">
              R&amp;D
            </a>
            <a href="#contact" className="text-sm font-medium text-gray-600 hover:text-black transition-colors">
              Contact
            </a>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setChallengeModalOpen(true)}
              className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-600 hover:text-black px-3 py-1.5 rounded-md hover:bg-gray-100 transition-colors"
            >
              <Terminal size={14} className="text-[#2563EB]" />
              <span>48h Protocol</span>
            </button>

            <a
              href="https://www.qwikmailer.in"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md font-semibold text-sm bg-black text-white hover:bg-gray-800 transition-colors shadow-sm whitespace-nowrap"
            >
              <span>Qwik Mailer</span>
              <ArrowUpRight size={14} />
            </a>

            <a
              href="#products"
              className="sm:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-black text-white hover:bg-gray-800 transition-colors whitespace-nowrap"
            >
              <span>Products</span>
              <ArrowRight size={12} />
            </a>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg border border-[#eaeaea] text-gray-700 hover:text-black hover:bg-gray-50 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden px-5 py-4 border-b border-[#eaeaea] bg-white shadow-lg space-y-2">
            <a href="#products" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-black hover:bg-gray-50">
              Products &amp; Cloud Stack
            </a>
            <a href="#architecture" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-black hover:bg-gray-50">
              Engineering Principles
            </a>
            <a href="#squad" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-black hover:bg-gray-50">
              The 7-Member Squad
            </a>
            <a href="#research" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-black hover:bg-gray-50">
              R&amp;D Initiatives
            </a>
            <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-black hover:bg-gray-50">
              Contact
            </a>
            <div className="pt-2 border-t border-gray-100">
              <a
                href="https://www.qwikmailer.in"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2.5 rounded-md font-semibold text-sm bg-black text-white text-center flex items-center justify-center gap-1.5"
              >
                <span>Open Qwik Mailer</span>
                <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
        )}
      </nav>

      {/* ─── 2. Hero Section ──────────────────────────────────────────────── */}
      <section id="vision" className="relative pt-32 sm:pt-36 pb-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-bold mb-7 uppercase tracking-wider bg-white border border-[#eaeaea] text-black shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
            <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
            <span>Cloud Developer Infrastructure &amp; Applied AI Startup</span>
          </div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight mb-6 leading-[1.08] text-black">
            Architecting the unseen.
          </h1>

          <p className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto mb-9 leading-relaxed text-[#555555]">
            Septet Labs builds production cloud developer platforms, transactional messaging APIs, and applied AI systems—powering{" "}
            <a
              href="https://www.qwikmailer.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-black underline decoration-[#2563EB] underline-offset-4 hover:text-[#2563EB] transition-colors"
            >
              Qwik Mailer
            </a>{" "}
            and{" "}
            <a
              href="https://forms.qwikmailer.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-black underline decoration-[#2563EB] underline-offset-4 hover:text-[#2563EB] transition-colors"
            >
              QwikForms
            </a>{" "}
            on AWS.
          </p>

          <div className="flex flex-col sm:flex-row gap-3.5 justify-center mb-14">
            <a
              href="#products"
              className="inline-flex items-center justify-center gap-2 text-sm sm:text-base px-7 py-3.5 rounded-md font-semibold text-white bg-[#2563EB] hover:bg-[#1d4ed8] shadow-[0_2px_10px_rgba(37,99,235,0.28)] transition-all"
            >
              <span>Explore Live Products</span>
              <ArrowRight size={16} />
            </a>
            <a
              href="#contact"
              className="inline-flex items-center justify-center gap-2 text-sm sm:text-base px-7 py-3.5 rounded-md font-semibold text-black bg-white border border-[#eaeaea] hover:bg-gray-50 transition-colors shadow-sm"
            >
              <Mail size={16} className="text-[#2563EB]" />
              <span>Contact Startup Team</span>
            </a>
          </div>

          {/* Core Lab Focus Triad */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left pt-8 border-t border-gray-100 max-w-3xl mx-auto">
            <div className="p-4 rounded-lg bg-[#fafafa] border border-[#eaeaea]">
              <div className="text-[10px] font-mono font-bold text-[#2563EB] uppercase mb-1">
                FLAGSHIP PRODUCT
              </div>
              <div className="font-bold text-sm text-black">Qwik Mailer</div>
              <div className="text-xs text-gray-500 mt-1">
                Transactional email API, authenticated SMTP relay &amp; inbound routing.
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#fafafa] border border-[#eaeaea]">
              <div className="text-[10px] font-mono font-bold text-[#2563EB] uppercase mb-1">
                WORKFLOW PLATFORM
              </div>
              <div className="font-bold text-sm text-black">QwikForms &amp; Portals</div>
              <div className="text-xs text-gray-500 mt-1">
                Hosted custom-domain intake portals, schemas, and webhook automation.
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#fafafa] border border-[#eaeaea]">
              <div className="text-[10px] font-mono font-bold text-[#2563EB] uppercase mb-1">
                APPLIED AI &amp; R&amp;D
              </div>
              <div className="font-bold text-sm text-black">Autonomous Systems</div>
              <div className="text-xs text-gray-500 mt-1">
                Distributed worker pipelines, LLM workflows, and reputation intelligence.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 3. Live Products & Cloud Stack ───────────────────────────────── */}
      <section id="products" className="py-20 px-6 border-t border-gray-100 bg-[#fafafa]/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-bold uppercase tracking-widest mb-3 text-gray-500">
              Production Platforms &amp; Architecture
            </p>
            <h2 className="text-3xl sm:text-4xl font-black mb-4 text-black tracking-tight">
              Built and operating in production
            </h2>
            <p className="text-base sm:text-lg max-w-2xl mx-auto text-[#666666]">
              Septet Labs develops commercial cloud software and developer infrastructure engineered for high availability on AWS.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-10">
            {PRODUCTS.map((product) => {
              const isExternal = product.href.startsWith("http");
              return (
                <div
                  key={product.code}
                  className="p-7 rounded-xl bg-white border border-[#eaeaea] hover:border-gray-300 hover:shadow-sm transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className="text-[10px] font-mono font-bold text-[#2563EB]">
                        {product.code}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${product.statusStyle}`}
                      >
                        {product.status}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-black mb-1">{product.name}</h3>
                    <p className="text-xs font-semibold text-gray-500 mb-3">{product.tagline}</p>
                    <p className="text-xs sm:text-sm text-[#666666] leading-relaxed mb-5">
                      {product.description}
                    </p>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-gray-100">
                    <div className="flex flex-wrap gap-1.5">
                      {product.stack.map((tech) => (
                        <span
                          key={tech}
                          className="text-[10px] font-mono px-2 py-0.5 rounded border border-[#eaeaea] text-gray-600 bg-[#fafafa]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    <a
                      href={product.href}
                      target={isExternal ? "_blank" : undefined}
                      rel={isExternal ? "noopener noreferrer" : undefined}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-black hover:text-[#2563EB] transition-colors"
                    >
                      <span>{product.cta}</span>
                      {isExternal ? <ArrowUpRight size={13} /> : <ArrowRight size={13} />}
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cloud Infrastructure Summary Strip */}
          <div className="rounded-xl bg-white border border-[#eaeaea] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#fafafa] border border-[#eaeaea] flex items-center justify-center shrink-0">
                <Cloud size={18} className="text-[#2563EB]" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-black">
                  AWS Cloud Infrastructure Stack
                </h4>
                <p className="text-xs text-[#666666] mt-0.5">
                  Production workloads deployed in <span className="font-mono text-black">ap-south-1</span> using EC2, S3, SES v2, SNS telemetry, PostgreSQL, and Redis/BullMQ.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 text-[11px] font-mono text-gray-600">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#fafafa] border border-[#eaeaea]">
                <Server size={12} className="text-black" /> TypeScript / Next.js / Fastify
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#fafafa] border border-[#eaeaea]">
                <ShieldCheck size={12} className="text-emerald-600" /> SPF / DKIM / DMARC / TLS
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 4. Core Engineering Principles ───────────────────────────────── */}
      <section id="architecture" className="py-20 px-6 border-t border-gray-100">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-bold uppercase tracking-widest mb-3 text-gray-500">
              Core Engineering Principles
            </p>
            <h2 className="text-3xl sm:text-4xl font-black mb-4 text-black tracking-tight">
              Engineered for high-leverage output
            </h2>
            <p className="text-base sm:text-lg max-w-2xl mx-auto text-[#666666]">
              Septet Labs operates as a focused 7-member engineering unit—eliminating coordination overhead to ship reliable systems rapidly.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.num}
                  className="p-8 rounded-lg bg-white border border-[#eaeaea] hover:border-gray-400 hover:shadow-sm transition-all"
                >
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-5 bg-[#f5f5f5] text-black border border-[#eaeaea]">
                    <Icon size={20} className="text-black" />
                  </div>
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2563EB] mb-1">
                    {pillar.num}
                  </div>
                  <h3 className="font-bold text-xl mb-3 text-black">{pillar.title}</h3>
                  <p className="text-sm leading-relaxed text-[#666666] mb-6">{pillar.desc}</p>
                  <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500 font-mono">
                    <span>{pillar.footerLeft}</span>
                    <span className="font-bold text-black">{pillar.footerRight}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── 5. The Squad Breakdown (7-Member Architecture) ────────────────── */}
      <section id="squad" className="py-20 px-6 border-t border-gray-100 bg-[#fafafa]/40">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-bold uppercase tracking-widest mb-3 text-gray-500">
              Team &amp; Organization
            </p>
            <h2 className="text-3xl sm:text-4xl font-black mb-4 text-black tracking-tight">
              7 Pillars. Zero redundant layers.
            </h2>
            <p className="text-base sm:text-lg max-w-2xl mx-auto text-[#666666]">
              Composed of 1 Founding Lead, 2 Systems &amp; Platform Builders, 2 AI/R&amp;D Specialists, 1 Product Lead, and 1 Growth/DevRel Lead.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {SQUAD_ROLES.map((member) => (
              <div
                key={member.code}
                className={`p-6 rounded-lg bg-white flex flex-col justify-between relative ${
                  member.featured
                    ? "border-2 border-black shadow-sm"
                    : "border border-[#eaeaea] hover:border-gray-400 transition-colors"
                }`}
              >
                {member.badge && (
                  <div className="absolute -top-3 left-4">
                    <span className="bg-black text-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md">
                      {member.badge}
                    </span>
                  </div>
                )}
                <div>
                  <div className={`flex items-center justify-between ${member.badge ? "mt-2" : ""} mb-3`}>
                    <span className="text-xs font-mono font-bold text-[#2563EB]">{member.code}</span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                        member.featured
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-gray-50 text-gray-600 border-gray-200"
                      }`}
                    >
                      ACTIVE
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-0.5">{member.title}</h3>
                  <p className="text-xs font-semibold text-gray-500 mb-3">{member.role}</p>
                  <p className="text-xs text-gray-600 leading-relaxed mb-4">{member.desc}</p>
                  <div className="space-y-1.5 pt-3 border-t border-gray-100 text-xs text-gray-700">
                    {member.bullets.map((b) => (
                      <div key={b} className="flex items-center gap-2">
                        <Check size={14} className="text-black shrink-0" />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}

            {/* Internship / Builder Callout */}
            <div className="p-6 rounded-lg bg-white border border-dashed border-gray-300 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-bold text-[#2563EB]">APPRENTICESHIP</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                    OPEN
                  </span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-0.5">Engineering Fellowship</h3>
                <p className="text-xs font-semibold text-gray-500 mb-3">Remote Internship &amp; Sprint Track</p>
                <p className="text-xs text-gray-600 leading-relaxed mb-4">
                  We invite builders and researchers to collaborate on real production repositories and 48-hour build sprints.
                </p>
              </div>
              <a
                href={HOSTED_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full text-center py-2.5 rounded-md text-xs font-bold uppercase tracking-wider bg-white border border-gray-300 text-black hover:bg-black hover:text-white transition-all"
              >
                Apply via QwikForms
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 6. Research & Applied Systems ────────────────────────────────── */}
      <section id="research" className="py-20 px-6 border-t border-gray-100">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-bold uppercase tracking-widest mb-3 text-gray-500">
              Active R&amp;D Initiatives
            </p>
            <h2 className="text-3xl sm:text-4xl font-black mb-4 text-black tracking-tight">
              Internal engineering testbeds
            </h2>
            <p className="text-base sm:text-lg max-w-2xl mx-auto text-[#666666]">
              Foundational infrastructure components powering reliability, deliverability, and AI workflows across our products.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {RESEARCH_INITIATIVES.map((item) => (
              <div
                key={item.code}
                className="p-6 rounded-lg bg-white border border-[#eaeaea] flex flex-col justify-between hover:border-gray-400 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-mono font-bold text-[#2563EB]">{item.code}</span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${item.badgeStyle}`}>
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-black mb-2">{item.title}</h3>
                  <p className="text-xs text-[#666666] leading-relaxed mb-6">{item.desc}</p>
                </div>
                <div className="pt-4 border-t border-gray-100 flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-mono px-2 py-0.5 rounded border border-[#eaeaea] text-gray-600 bg-white"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 7. Rapid Prototyping Protocol ────────────────────────────────── */}
      <section id="challenge" className="py-20 px-6 border-t border-gray-100 bg-[#fafafa]/40">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-bold uppercase tracking-widest mb-3 text-gray-500">
              Rapid Engineering Cadence
            </p>
            <h2 className="text-3xl sm:text-4xl font-black mb-4 text-black tracking-tight">
              From technical spec to production in 48 hours
            </h2>
            <p className="text-base sm:text-lg max-w-2xl mx-auto text-[#666666]">
              Our internal sprint workflow moves new features and zero-to-one prototypes directly to live cloud deployment with automated verification.
            </p>
          </div>

          <div className="space-y-4">
            {SPRINT_PHASES.map((phase) => (
              <div
                key={phase.time}
                className="p-6 rounded-lg bg-white border border-[#eaeaea] flex flex-col sm:flex-row sm:items-start gap-4"
              >
                <div className="text-sm font-mono font-bold text-[#2563EB] shrink-0 pt-0.5">
                  {phase.time}
                </div>
                <div>
                  <h3 className="font-bold text-base text-black mb-1">{phase.title}</h3>
                  <p className="text-xs text-[#666666] leading-relaxed">{phase.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 8. Contact & Partnership CTA ─────────────────────────────────── */}
      <section id="contact" className="py-16 sm:py-24 px-4 sm:px-6 border-t border-gray-100 bg-white">
        <div className="max-w-3xl mx-auto text-center p-6 sm:p-10 md:p-14 rounded-2xl sm:rounded-3xl border border-[#eaeaea] bg-white shadow-sm relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              background: "radial-gradient(circle at center, rgba(37,99,235,0.22), transparent 70%)",
            }}
          />

          <div className="relative z-10">
            <div className="w-11 h-11 rounded-xl mx-auto mb-5 flex items-center justify-center bg-white border border-[#eaeaea] shadow-sm">
              <img src="/septet-logo.png" alt="Septet Labs" className="w-7 h-7 object-contain" />
            </div>

            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black mb-3 text-black tracking-tight leading-tight">
              Partner or build with Septet Labs
            </h2>
            <p className="mb-7 max-w-xl mx-auto text-[#666666] text-xs sm:text-base leading-relaxed">
              For product inquiries, cloud partnerships, startup collaborations, or engineering roles, reach our team directly.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mb-7">
              <a
                href="mailto:contact@septetlabs.in"
                className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm w-full sm:w-auto px-6 py-3 rounded-md font-semibold text-white bg-[#2563EB] hover:bg-[#1d4ed8] shadow-[0_2px_8px_rgba(37,99,235,0.3)] transition-all"
              >
                <Mail size={15} />
                <span>contact@septetlabs.in</span>
              </a>
              <a
                href={HOSTED_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm w-full sm:w-auto px-6 py-3 rounded-md font-semibold text-black bg-white border border-[#eaeaea] hover:bg-gray-50 transition-colors shadow-sm"
              >
                <Layers size={15} className="text-[#2563EB]" />
                <span>Builder Application</span>
              </a>
            </div>

            <div className="pt-5 border-t border-gray-100 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-gray-500">
              <span>
                Domain: <strong className="text-gray-800 font-mono">septetlabs.in</strong>
              </span>
              <span>
                Support:{" "}
                <a href="mailto:hello@septetlabs.in" className="text-gray-800 font-mono hover:underline">
                  hello@septetlabs.in
                </a>
              </span>
              <a
                href="https://www.linkedin.com/company/septetlabs"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-800 font-medium hover:text-[#2563EB] inline-flex items-center gap-1"
              >
                LinkedIn <ArrowUpRight size={12} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 9. Footer ─────────────────────────────────────────────────────── */}
      <footer className="py-10 px-4 sm:px-6 border-t border-[#eaeaea] bg-[#fafafa]/60">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md flex items-center justify-center bg-white border border-[#eaeaea] shrink-0">
              <img src="/septet-logo.png" alt="Septet Labs" className="w-5 h-5 object-contain" />
            </div>
            <div className="text-left">
              <span className="font-extrabold text-sm tracking-tight text-black">
                Septet <span className="text-[#2563EB]">Labs</span>
              </span>
              <p className="text-xs text-[#666666]">
                Cloud Infrastructure &amp; Applied AI Studio · India
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-gray-500">
            <a href="https://www.qwikmailer.in" target="_blank" rel="noopener noreferrer" className="hover:text-black">
              Qwik Mailer
            </a>
            <a href="https://forms.qwikmailer.in" target="_blank" rel="noopener noreferrer" className="hover:text-black">
              QwikForms
            </a>
            <a href="https://www.qwikmailer.in/privacy" target="_blank" rel="noopener noreferrer" className="hover:text-black">
              Privacy Policy
            </a>
            <a href="https://www.qwikmailer.in/terms" target="_blank" rel="noopener noreferrer" className="hover:text-black">
              Terms of Service
            </a>
            <a href="mailto:contact@septetlabs.in" className="hover:text-black font-mono">
              contact@septetlabs.in
            </a>
          </div>

          <div className="text-xs text-[#999999] font-mono">
            © 2026 Septet Labs. All rights reserved.
          </div>
        </div>
      </footer>

      {/* ─── Modal: 48-Hour Sprint Specification ───────────────────────────── */}
      {challengeModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setChallengeModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm"
        >
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#eaeaea] bg-white text-black p-5 sm:p-8 relative shadow-2xl">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded bg-black flex items-center justify-center shrink-0">
                  <Terminal size={14} className="text-white" />
                </div>
                <span className="text-[10px] sm:text-xs font-mono font-bold uppercase tracking-wider text-[#2563EB] truncate">
                  SPRINT SPECIFICATION
                </span>
              </div>
              <button
                onClick={() => setChallengeModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-black flex items-center justify-center transition-colors shrink-0 -mr-1"
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <h3 className="text-xl sm:text-2xl font-black tracking-tight mb-2">
              The 48-Hour Build Protocol
            </h3>
            <p className="text-xs sm:text-sm text-[#666666] mb-5 leading-relaxed">
              Our sprint methodology for taking an engineering specification to tested cloud deployment within 48 hours.
            </p>

            <div className="space-y-3 mb-6">
              {SPRINT_PHASES.map((step) => (
                <div
                  key={step.time}
                  className="p-3.5 sm:p-4 rounded-xl border border-[#eaeaea] bg-[#fafafa] flex flex-col sm:flex-row items-start gap-2.5 sm:gap-4"
                >
                  <div className="text-xs font-mono font-bold text-[#2563EB] shrink-0">
                    {step.time}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-black">{step.title}</h4>
                    <p className="text-[11px] text-[#666666] mt-0.5">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-2.5 sm:gap-3">
              <button
                onClick={() => setChallengeModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-md font-semibold text-xs sm:text-sm bg-white border border-[#eaeaea] text-black hover:bg-gray-50"
              >
                Close
              </button>
              <a
                href={HOSTED_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setChallengeModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-md font-semibold text-xs sm:text-sm bg-[#2563EB] text-white hover:bg-[#1d4ed8] inline-flex items-center justify-center"
              >
                Apply for Fellowship
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
