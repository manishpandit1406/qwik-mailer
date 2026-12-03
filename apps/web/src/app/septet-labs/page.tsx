"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Cloud,
  Code2,
  Copy,
  FileCheck2,
  Globe,
  Lock,
  Mail,
  Menu,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
  Webhook,
  X,
} from "lucide-react";

type ShowcaseTab = "api" | "forms" | "deliverability";

const CAREERS_URL =
  "https://apply.septetlabs.in/septet-labs-remote-internship-application";

const PRODUCTS = [
  {
    code: "01",
    badge: "LIVE",
    badgeTone: "bg-emerald-50 text-emerald-700 border-emerald-200",
    name: "Qwik Mailer",
    subtitle: "Transactional Email API, SMTP Relay & Inbound Routing",
    description:
      "Reliable email delivery infrastructure built for OTPs, password resets, security alerts, billing receipts, and automated inbound email parsing.",
    highlights: [
      "REST API & authenticated SMTP submission",
      "Automated SPF, DKIM, and DMARC verification",
      "Real-time webhooks, logs & bounce suppression",
    ],
    tags: ["AWS EC2", "Amazon S3", "Amazon SES", "PostgreSQL", "Redis"],
    href: "https://www.qwikmailer.in",
    cta: "Open Qwik Mailer",
  },
  {
    code: "02",
    badge: "LIVE",
    badgeTone: "bg-emerald-50 text-emerald-700 border-emerald-200",
    name: "QwikForms",
    subtitle: "Hosted Forms, Portals & Automated Workflows",
    description:
      "Multi-tenant form infrastructure powering custom-domain application portals, structured data intake, instant notifications, and webhook pipelines.",
    highlights: [
      "Custom domain portals & branded intake flows",
      "Structured submissions with CSV/XLSX export",
      "Event webhooks & automated email triggers",
    ],
    tags: ["Next.js", "Fastify", "BullMQ", "Amazon S3"],
    href: "https://forms.qwikmailer.in",
    cta: "Open QwikForms",
  },
];

const CAPABILITIES = [
  {
    id: "deliverability",
    icon: ShieldCheck,
    title: "Deliverability & Authentication",
    desc: "Strict sender verification, automated DKIM key rotation, SPF/DMARC checks, and real-time bounce and complaint suppression protect domain reputation.",
    meta: "SPF · DKIM · DMARC · TLS",
  },
  {
    id: "cloud",
    icon: Cloud,
    title: "Cloud-Native Reliability",
    desc: "Hosted on AWS (ap-south-1) with queue-backed job isolation, automated retry policies, S3 presigned media delivery, and continuous health telemetry.",
    meta: "AWS EC2 · S3 · SES · SNS",
  },
  {
    id: "security",
    icon: Lock,
    title: "Security & Access Control",
    desc: "Multi-factor authentication (TOTP & WebAuthn passkeys), role-based workspace permissions, scoped API keys, and strict SSRF/input validation.",
    meta: "2FA · Passkeys · RBAC",
  },
  {
    id: "dx",
    icon: Code2,
    title: "Developer-First Integration",
    desc: "Consistent REST endpoints, standard SMTP relay compatibility, live sandbox testing, and structured delivery event logs for rapid onboarding.",
    meta: "REST · SMTP · Webhooks",
  },
];

const API_SNIPPET = `POST https://api.qwikmailer.in/v1/emails
Authorization: Bearer qm_live_••••••••••••

{
  "from": "noreply@yourdomain.com",
  "to": "customer@example.com",
  "subject": "Verify your account",
  "html": "<p>Your verification code is <strong>482910</strong>.</p>"
}`;

export default function SeptetLabsPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("api");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Septet Labs — Cloud Developer Infrastructure & Applied Software";
    const existingIcons = document.querySelectorAll("link[rel*='icon']");
    existingIcons.forEach((el) => el.setAttribute("href", "/septet-logo.png"));
    if (existingIcons.length === 0) {
      const link = document.createElement("link");
      link.rel = "icon";
      link.href = "/septet-logo.png";
      document.head.appendChild(link);
    }
  }, []);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey((curr) => (curr === id ? null : curr)), 1600);
  };

  return (
    <div
      className="min-h-screen overflow-x-hidden bg-[#FAFAFA] text-[#0A0A0A] antialiased selection:bg-[#0A0A0A] selection:text-white"
      style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
    >
      {/* ─── 1. Minimal Navigation Bar ──────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-[#E5E5E5] bg-white/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/septet-labs" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white border border-[#E5E5E5] overflow-hidden shadow-2xs group-hover:border-gray-300 transition-colors">
              <img
                src="/septet-logo.png"
                alt="Septet Labs"
                className="w-full h-full object-contain p-0.5"
              />
            </div>
            <span className="font-bold text-base tracking-tight text-[#0A0A0A]">
              Septet <span className="text-[#2563EB]">Labs</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-gray-600">
            <a href="#products" className="hover:text-[#0A0A0A] transition-colors">
              Products
            </a>
            <a href="#capabilities" className="hover:text-[#0A0A0A] transition-colors">
              Capabilities
            </a>
            <a href="#security" className="hover:text-[#0A0A0A] transition-colors">
              Security
            </a>
            <a href="#contact" className="hover:text-[#0A0A0A] transition-colors">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href="https://www.qwikmailer.in"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0A0A0A] text-white hover:bg-neutral-800 transition-colors shadow-xs"
            >
              <span>Qwik Mailer</span>
              <ArrowUpRight size={13} />
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg border border-[#E5E5E5] bg-white text-gray-700 hover:text-black"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E5E5E5] bg-white px-5 py-4 space-y-2">
            <a
              href="#products"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-gray-700 hover:text-black"
            >
              Products
            </a>
            <a
              href="#capabilities"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-gray-700 hover:text-black"
            >
              Capabilities
            </a>
            <a
              href="#security"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-gray-700 hover:text-black"
            >
              Security
            </a>
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-gray-700 hover:text-black"
            >
              Contact
            </a>
            <div className="pt-2 border-t border-gray-100">
              <a
                href="https://www.qwikmailer.in"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[#0A0A0A] text-white flex items-center justify-center gap-1.5"
              >
                <span>Open Qwik Mailer</span>
                <ArrowUpRight size={13} />
              </a>
            </div>
          </div>
        )}
      </header>

      {/* ─── 2. Editorial Hero + Interactive Product Showcase ───────────────── */}
      <section className="border-b border-[#E5E5E5] bg-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Editorial Pitch */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAFAFA] border border-[#E5E5E5] text-xs font-medium text-gray-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Cloud Infrastructure &amp; Applied Software</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.03em] leading-[1.06] text-[#0A0A0A]">
                Architecting reliable developer infrastructure.
              </h1>

              <p className="text-base sm:text-lg text-gray-600 leading-relaxed max-w-xl">
                Septet Labs builds production cloud platforms for messaging, workflow automation, and applied AI—powering{" "}
                <a
                  href="https://www.qwikmailer.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0A0A0A] underline decoration-[#2563EB] underline-offset-4 hover:text-[#2563EB] transition-colors"
                >
                  Qwik Mailer
                </a>{" "}
                and{" "}
                <a
                  href="https://forms.qwikmailer.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0A0A0A] underline decoration-[#2563EB] underline-offset-4 hover:text-[#2563EB] transition-colors"
                >
                  QwikForms
                </a>
                .
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#products"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#2563EB] text-white hover:bg-[#1d4ed8] transition-colors shadow-xs"
                >
                  <span>Explore Products</span>
                  <ArrowRight size={15} />
                </a>
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-white border border-[#E5E5E5] text-[#0A0A0A] hover:bg-gray-50 transition-colors"
                >
                  <Mail size={15} className="text-gray-500" />
                  <span>Contact Us</span>
                </a>
              </div>

              <div className="pt-5 border-t border-gray-100 grid grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="font-semibold text-[#0A0A0A]">2 Live Platforms</div>
                  <div className="text-gray-500 mt-0.5">Email API &amp; Forms</div>
                </div>
                <div>
                  <div className="font-semibold text-[#0A0A0A]">AWS ap-south-1</div>
                  <div className="text-gray-500 mt-0.5">Cloud infrastructure</div>
                </div>
                <div>
                  <div className="font-semibold text-[#0A0A0A]">SPF · DKIM · TLS</div>
                  <div className="text-gray-500 mt-0.5">Authenticated delivery</div>
                </div>
              </div>
            </div>

            {/* Right Interactive Product Showcase */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-[#0B0B0D] border border-zinc-800 shadow-xl overflow-hidden text-zinc-100">
                {/* Tab Bar */}
                <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800 bg-zinc-950/60">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { key: "api", label: "Qwik Mailer API", icon: Terminal },
                        { key: "forms", label: "QwikForms", icon: FileCheck2 },
                        { key: "deliverability", label: "Deliverability", icon: Activity },
                      ] as Array<{ key: ShowcaseTab; label: string; icon: any }>
                    ).map((tab) => {
                      const Icon = tab.icon;
                      const active = activeTab === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setActiveTab(tab.key)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                            active
                              ? "bg-zinc-800 text-white"
                              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                          }`}
                        >
                          <Icon size={12} className={active ? "text-[#60A5FA]" : ""} />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeTab === "api" && (
                    <button
                      type="button"
                      onClick={() => handleCopy(API_SNIPPET, "hero-api")}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                    >
                      {copiedKey === "hero-api" ? (
                        <>
                          <Check size={11} className="text-emerald-400" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy size={11} /> Copy
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Tab Content */}
                <div className="p-5 min-h-[290px] flex flex-col justify-between">
                  {activeTab === "api" && (
                    <div className="space-y-4">
                      <pre className="text-xs font-mono leading-relaxed text-zinc-200 overflow-x-auto">
                        {API_SNIPPET}
                      </pre>
                      <div className="rounded-lg bg-zinc-900/90 border border-zinc-800 p-3 text-xs font-mono flex flex-wrap items-center justify-between gap-2">
                        <span className="text-emerald-400">202 Accepted · msg_9f2a8c</span>
                        <span className="text-zinc-400">DKIM: signed · TLS: enforced</span>
                      </div>
                    </div>
                  )}

                  {activeTab === "forms" && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span className="font-mono">forms.qwikmailer.in</span>
                        <span className="text-emerald-400 font-medium">Custom Domain Active</span>
                      </div>

                      <div className="space-y-2.5 rounded-xl bg-zinc-900/80 border border-zinc-800 p-4 text-xs">
                        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                          <span className="font-semibold text-white">Structured Portal Flow</span>
                          <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 font-mono text-[10px]">
                            SCHEMA VALIDATED
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                          <div className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800">
                            <span className="text-zinc-500 block">Submission</span>
                            <span className="text-zinc-200 font-medium">Custom domain portal</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800">
                            <span className="text-zinc-500 block">Webhook Delivery</span>
                            <span className="text-emerald-400 font-mono">200 OK · 142ms</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800">
                            <span className="text-zinc-500 block">Notifications</span>
                            <span className="text-zinc-200 font-medium">Automated confirmation</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800">
                            <span className="text-zinc-500 block">Export</span>
                            <span className="text-zinc-200 font-medium">CSV / XLSX / API</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
                        <span>Zero-code form builder + programmatic webhooks</span>
                        <a
                          href="https://forms.qwikmailer.in"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-white hover:text-[#60A5FA] inline-flex items-center gap-1 font-medium"
                        >
                          Visit <ArrowUpRight size={12} />
                        </a>
                      </div>
                    </div>
                  )}

                  {activeTab === "deliverability" && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span>Sender Authentication &amp; Cloud Pipeline</span>
                        <span className="font-mono text-emerald-400">ALL CHECKS PASSING</span>
                      </div>

                      <div className="space-y-2 text-xs">
                        {[
                          { label: "SPF Alignment", detail: "Strict domain authorization", status: "PASS" },
                          { label: "DKIM Signing", detail: "2048-bit cryptographic headers", status: "VERIFIED" },
                          { label: "DMARC Enforcement", detail: "Policy enforcement & reporting", status: "ACTIVE" },
                          { label: "Suppression Engine", detail: "Auto bounce & complaint guard", status: "ENABLED" },
                        ].map((row) => (
                          <div
                            key={row.label}
                            className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800"
                          >
                            <div>
                              <span className="font-medium text-white">{row.label}</span>
                              <span className="text-zinc-400 ml-2 hidden sm:inline">· {row.detail}</span>
                            </div>
                            <span className="font-mono text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                              {row.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 3. Products Section ────────────────────────────────────────────── */}
      <section id="products" className="py-20 px-5 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#2563EB] mb-2">
                Products
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[#0A0A0A]">
                Production platforms by Septet Labs
              </h2>
            </div>
            <p className="text-sm text-gray-500 max-w-md">
              Built for engineering teams and growing businesses that depend on reliable messaging and workflow automation.
            </p>
          </div>

          {/* Two Live Flagship Cards */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {PRODUCTS.map((product) => (
              <div
                key={product.code}
                className="rounded-2xl bg-white border border-[#E5E5E5] p-6 sm:p-8 flex flex-col justify-between hover:border-gray-300 hover:shadow-sm transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-mono text-gray-400">{product.code}</span>
                    <span
                      className={`text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full border ${product.badgeTone}`}
                    >
                      {product.badge}
                    </span>
                  </div>

                  <h3 className="text-2xl font-bold tracking-tight text-[#0A0A0A]">
                    {product.name}
                  </h3>
                  <p className="text-xs font-medium text-gray-500 mt-1 mb-4">
                    {product.subtitle}
                  </p>
                  <p className="text-sm text-gray-600 leading-relaxed mb-6">
                    {product.description}
                  </p>

                  <ul className="space-y-2 mb-6">
                    {product.highlights.map((item) => (
                      <li key={item} className="flex items-center gap-2 text-xs text-gray-700">
                        <CheckCircle2 size={14} className="text-[#2563EB] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {product.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FAFAFA] border border-[#E5E5E5] text-gray-600"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <a
                    href={product.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A0A0A] hover:text-[#2563EB] transition-colors shrink-0"
                  >
                    <span>{product.cta}</span>
                    <ArrowUpRight size={13} />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Applied AI Strip */}
          <div className="rounded-2xl bg-white border border-[#E5E5E5] p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#FAFAFA] border border-[#E5E5E5] flex items-center justify-center shrink-0">
                <Sparkles size={18} className="text-[#2563EB]" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-base font-bold text-[#0A0A0A]">
                    Applied AI &amp; Workflow Intelligence
                  </h3>
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    INTEGRATED
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-2xl">
                  AI-assisted email drafting, smart inbox summarization, automated form generation, and deliverability risk scoring built directly into our cloud suite.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 text-[11px] font-mono text-gray-600">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]">
                <Server size={12} /> AWS ap-south-1
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]">
                <Webhook size={12} /> Event-Driven
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 4. Platform Capabilities & Security ────────────────────────────── */}
      <section id="capabilities" className="py-20 px-5 sm:px-6 border-t border-[#E5E5E5] bg-white">
        <div id="security" className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#2563EB] mb-2">
              Capabilities &amp; Security
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-[#0A0A0A] mb-3">
              Engineered for production reliability
            </h2>
            <p className="text-sm sm:text-base text-gray-600">
              Every Septet Labs product is built on strict authentication standards, isolated multi-tenant infrastructure, and transparent observability.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.id}
                  className="p-6 sm:p-7 rounded-2xl bg-[#FAFAFA]/70 border border-[#E5E5E5] hover:bg-white hover:border-gray-300 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="w-9 h-9 rounded-lg bg-white border border-[#E5E5E5] flex items-center justify-center mb-4">
                      <Icon size={17} className="text-[#0A0A0A]" />
                    </div>
                    <h3 className="text-base font-bold text-[#0A0A0A] mb-2">{cap.title}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-5">
                      {cap.desc}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-gray-200/70 text-[11px] font-mono text-gray-500">
                    {cap.meta}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── 5. Contact Section ─────────────────────────────────────────────── */}
      <section id="contact" className="py-20 px-5 sm:px-6 border-t border-[#E5E5E5]">
        <div className="max-w-4xl mx-auto rounded-2xl bg-white border border-[#E5E5E5] p-8 sm:p-12 shadow-2xs">
          <div className="grid md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-3">
              <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#2563EB]">
                Contact
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A]">
                Get in touch with Septet Labs
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                For product inquiries, startup partnerships, enterprise messaging requirements, or support, reach out to us directly.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-gray-500">
                <span className="inline-flex items-center gap-1.5">
                  <Globe size={13} className="text-gray-400" /> septetlabs.in
                </span>
                <span>India · Cloud Operations (ap-south-1)</span>
              </div>
            </div>

            <div className="md:col-span-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E5E5E5]">
                <a
                  href="mailto:contact@septetlabs.in"
                  className="text-xs sm:text-sm font-mono font-semibold text-[#0A0A0A] hover:text-[#2563EB] truncate"
                >
                  contact@septetlabs.in
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy("contact@septetlabs.in", "copy-contact")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#E5E5E5] hover:border-gray-300 text-[11px] font-medium text-gray-700 shrink-0"
                >
                  {copiedKey === "copy-contact" ? (
                    <>
                      <Check size={11} className="text-emerald-600" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy size={11} /> Copy
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E5E5E5]">
                <a
                  href="mailto:hello@septetlabs.in"
                  className="text-xs sm:text-sm font-mono font-semibold text-[#0A0A0A] hover:text-[#2563EB] truncate"
                >
                  hello@septetlabs.in
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy("hello@septetlabs.in", "copy-hello")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#E5E5E5] hover:border-gray-300 text-[11px] font-medium text-gray-700 shrink-0"
                >
                  {copiedKey === "copy-hello" ? (
                    <>
                      <Check size={11} className="text-emerald-600" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy size={11} /> Copy
                    </>
                  )}
                </button>
              </div>

              <a
                href="https://www.linkedin.com/company/septetlabs"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#0A0A0A] text-white hover:bg-neutral-800 transition-colors text-xs font-semibold"
              >
                <span>LinkedIn · Septet Labs</span>
                <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 6. Clean Footer ────────────────────────────────────────────────── */}
      <footer className="border-t border-[#E5E5E5] bg-white py-10 px-5 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md flex items-center justify-center bg-white border border-[#E5E5E5] shrink-0">
              <img src="/septet-logo.png" alt="Septet Labs" className="w-5 h-5 object-contain" />
            </div>
            <div>
              <span className="font-bold text-sm text-[#0A0A0A]">
                Septet <span className="text-[#2563EB]">Labs</span>
              </span>
              <span className="text-xs text-gray-500 ml-2">
                Cloud Infrastructure &amp; Applied Software
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-gray-500">
            <a
              href="https://www.qwikmailer.in"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0A0A0A] transition-colors"
            >
              Qwik Mailer
            </a>
            <a
              href="https://forms.qwikmailer.in"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0A0A0A] transition-colors"
            >
              QwikForms
            </a>
            <a
              href={CAREERS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0A0A0A] transition-colors"
            >
              Careers
            </a>
            <a
              href="https://www.qwikmailer.in/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0A0A0A] transition-colors"
            >
              Privacy Policy
            </a>
            <a
              href="https://www.qwikmailer.in/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0A0A0A] transition-colors"
            >
              Terms of Service
            </a>
          </div>

          <div className="text-xs text-gray-400 font-mono">
            © 2026 Septet Labs
          </div>
        </div>
      </footer>
    </div>
  );
}
