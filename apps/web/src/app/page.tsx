"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Footer } from "../components/Footer";
import {
  Zap,
  Shield,
  BarChart3,
  Globe,
  Code2,
  ArrowRight,
  CheckCircle2,
  Star,
  Mail,
  Lock,
  Cpu,
  Webhook,
  ChevronRight,
  Github,
  Twitter,
  Sparkles,
  Send,
  Activity,
  User,
  XCircle,
} from "lucide-react"; // ─── Animated Counter ─────────────────────────────────────────────────────────
function Counter({
  end,
  suffix = "",
  duration = 2000,
}: {
  end: number;
  suffix?: string;
  duration?: number;
}) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const start = 0;
    const step = (end - start) / (duration / 16);
    let current = start;
    const timer = setInterval(() => {
      current += step;
      if (current >= end) {
        setCount(end);
        clearInterval(timer);
      } else setCount(Math.floor(current));
    }, 16);
    return () => clearInterval(timer);
  }, [end, duration]);
  return (
    <span>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
} // ─── Floating Orb (Removed for premium look) ──────────────────────────────────
function FloatingOrb({ className }: { className: string }) {
  return null;
} // ─── Feature Card ──────────────────────────────────────────────────────────────
interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  delay?: string;
}
function FeatureCard({
  icon,
  title,
  description,
  delay = "0ms",
}: FeatureCardProps) {
  return (
    <div
      className="glass-card p-6 animate-fade-up group"
      style={{ animationDelay: delay }}
    >
      {" "}
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center mb-4 transition-all duration-200 group-hover:scale-110"
        style={{ background: "#f5f5f5", color: "#000000", border: "1px solid #eaeaea" }}
      >
        {icon}
      </div>{" "}
      <h3
        className="font-semibold text-base mb-2"
        style={{ color: "var(--text-primary)" }}
      >
        {title}
      </h3>{" "}
      <p
        className="text-sm leading-relaxed"
        style={{ color: "var(--text-secondary)" }}
      >
        {description}
      </p>{" "}
    </div>
  );
} // ─── Pricing Card ──────────────────────────────────────────────────────────────
interface PricingCardProps {
  name: string;
  price: string;
  period?: string;
  description: string;
  features: { text: string; included: boolean }[];
  cta: string;
  highlighted?: boolean;
}
function PricingCard({
  name,
  price,
  period,
  description,
  features,
  cta,
  highlighted,
}: PricingCardProps) {
  return (
    <div className={`glass-card p-8 flex flex-col relative h-full hover:shadow-2xl transition-all duration-300 bg-white ${highlighted ? "border-2 border-indigo-600 shadow-xl z-10 scale-105" : "border border-gray-200 hover:border-indigo-300"}`}>
      {highlighted && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20">
          <span className="bg-indigo-600 text-white px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full shadow-md">
            Most Popular
          </span>
        </div>
      )}
      <div className="mb-6">
        <h3 className="text-xl font-bold mb-1 text-gray-900">{name}</h3>
        <div className="text-4xl font-black mb-2 text-gray-900">
          {price}
          {period && <span className="text-sm text-gray-500 font-medium">/{period}</span>}
        </div>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
      <ul className="space-y-3 mb-8 flex-1 text-sm">
        {features.map((f, i) => (
          <li key={i} className={`flex items-start gap-2 ${f.included ? "text-gray-700" : "text-gray-400"}`}>
            {f.included ? (
              <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
            ) : (
              <XCircle size={16} className="text-gray-300 shrink-0 mt-0.5" />
            )}
            <span>{f.text}</span>
          </li>
        ))}
      </ul>
      <Link
        href={name === "Custom" ? "mailto:support@qwikmailer.in" : "/register"}
        className={`w-full text-center block ${highlighted ? "bg-gray-900 hover:bg-gray-800 text-white shadow-md" : "btn-secondary border-gray-200 hover:border-indigo-300 bg-gray-50 hover:bg-indigo-50 text-gray-900"} font-semibold rounded-lg px-4 py-3 text-sm transition-all`}
      >
        {cta}
      </Link>
    </div>
  );
} // ─── Code Snippet ─────────────────────────────────────────────────────────────
const codeSnippet = `// Dispatch a transactional OTP or receipt in 30 seconds
import { QwikMailer } from "qwik-mailer";

const mailer = new QwikMailer({
  apiKey: "mf_live_••••••••••••"
});

await mailer.send({
  from: "no-reply@yourdomain.com",
  to: "user@example.com",
  subject: "Your login verification code: 482910",
  html: "<p>Use code <strong>482910</strong> to verify your sign-in.</p>"
});

// 🟢 Signed (DKIM/SPF) & delivered in 89ms`; // ─── Main Landing Page ────────────────────────────────────────────────────────
export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<{name: string; avatarUrl?: string | null}>({ name: "User", avatarUrl: null });

  useEffect(() => {
    const token = localStorage.getItem("mf_access_token");
    setIsLoggedIn(!!token);
    const userStr = localStorage.getItem("mf_user");
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr);
        setUser({ name: parsed.name || "User", avatarUrl: parsed.avatarUrl || null });
      } catch (e) {}
    }
    if (token) {
      const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      fetch(`${API}/v1/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.json())
        .then((res) => {
          if (res?.success && res?.data) {
            setUser({ name: res.data.name || "User", avatarUrl: res.data.avatarUrl || null });
            try {
              const existing = JSON.parse(localStorage.getItem("mf_user") || "{}");
              localStorage.setItem("mf_user", JSON.stringify({ ...existing, ...res.data }));
            } catch (e) {}
          }
        })
        .catch(() => {});
    }
  }, []);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Qwik Mailer",
    "operatingSystem": "Web, Cloud",
    "applicationCategory": "BusinessApplication",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    },
    "description": "Strictly transactional B2B SaaS email delivery, authenticated SMTP relay, and inbound email routing platform for developers and startups.",
    "url": "https://qwikmailer.in",
    "publisher": {
      "@type": "Organization",
      "name": "Qwik Mailer",
      "url": "https://qwikmailer.in"
    }
  };

  const features = [
    {
      icon: <Zap size={20} />,
      title: "Authenticated SMTP & REST API",
      description:
        "Sub-200ms API response times. Dispatch OTPs, password resets, and receipts over TLS-encrypted SMTP or REST API.",
    },
    {
      icon: <Mail size={20} />,
      title: "Inbound & Outbound Routing",
      description:
        "Parse incoming replies, support tickets, and system mail to JSON webhooks while sending verified transactional responses.",
    },
    {
      icon: <Shield size={20} />,
      title: "Strict Anti-Abuse Engine",
      description:
        "Zero open-relay policy, reputation scoring, disposable email detection, and automatic hard-bounce/complaint suppression.",
    },
    {
      icon: <Globe size={20} />,
      title: "Enforced SPF, DKIM & DMARC",
      description:
        "Mandatory DNS domain verification and automated 2048-bit DKIM signing before production traffic is permitted.",
    },
    {
      icon: <BarChart3 size={20} />,
      title: "Delivery Diagnostics & Logs",
      description:
        "Inspect SMTP responses, delivery latency, bounces, and suppression events in real time with complete header traceability.",
    },
    {
      icon: <Webhook size={20} />,
      title: "Real-Time Event Webhooks",
      description:
        "Signed HMAC-SHA256 webhooks for delivered, bounced, deferred, opened, and complaint notifications.",
    },
    {
      icon: <Lock size={20} />,
      title: "Enterprise Access Security",
      description:
        "Scoped API keys, JWT auth, TOTP 2FA, WebAuthn passkeys, RBAC team controls, and full audit logs.",
    },
    {
      icon: <Cpu size={20} />,
      title: "Sandbox & Pre-Send Checks",
      description:
        "Test transactional templates in isolated sandbox inboxes and scan payloads against spam triggers prior to dispatch.",
    },
  ];
  const plans = [
    {
      name: "Free",
      price: "₹0",
      description: "For side projects, staging, and app testing",
      features: [
        { text: "Transactional Emails: 100/day (≈3,000/mo)", included: true },
        { text: "Throughput: 1 email/sec", included: true },
        { text: "Delivery Logs & Diagnostics", included: true },
        { text: "Projects: 1", included: true },
        { text: "Verified Webhook Intake Forms", included: true },
        { text: "Verified Recipients: 250", included: true },
        { text: "REST API Access", included: true },
        { text: "Authenticated SMTP Relay", included: true },
        { text: "Testing Sandbox: 100 emails/day", included: true },
        { text: "Sender Identity: 1 Shared, 1 Custom Domain", included: true },
        { text: "Email Validation & Suppression", included: true },
        { text: "Transactional Templates", included: true },
        { text: "Ticket Support", included: true },
        { text: "Team Members", included: false },
        { text: "Inbound & Event Webhooks", included: false },
        { text: "Scheduled Notifications", included: false },
      ],
      cta: "Start for Free",
    },
    {
      name: "Starter",
      price: "₹199",
      period: "month",
      description: "For growing SaaS apps and production OTPs",
      features: [
        { text: "Transactional Emails: 5,000/month", included: true },
        { text: "Throughput: 3 emails/sec", included: true },
        { text: "Delivery Logs & Diagnostics", included: true },
        { text: "Team Members: 3", included: true },
        { text: "Projects: 2", included: true },
        { text: "Verified Webhook Intake Forms", included: true },
        { text: "Verified Recipients: 2,000", included: true },
        { text: "REST API Access", included: true },
        { text: "Authenticated SMTP Relay", included: true },
        { text: "Inbound & Event Webhooks", included: true },
        { text: "Testing Sandbox: 100 emails/day", included: true },
        { text: "Sender Identity: 1 Shared, 5 Custom Domains", included: true },
        { text: "Email Validation & Suppression", included: true },
        { text: "Transactional Templates", included: true },
        { text: "Ticket Support", included: true },
        { text: "Scheduled Notifications", included: false },
      ],
      cta: "Start Starter",
      highlighted: true,
    },
    {
      name: "Pro",
      price: "₹1,599",
      period: "month",
      description: "For scaling applications with high-volume alerts",
      features: [
        { text: "Transactional Emails: 50,000/month", included: true },
        { text: "Throughput: 5 emails/sec", included: true },
        { text: "Delivery Logs & Diagnostics", included: true },
        { text: "Team Members: 5", included: true },
        { text: "Projects: 5", included: true },
        { text: "Verified Webhook Intake Forms", included: true },
        { text: "Verified Recipients: 20,000", included: true },
        { text: "REST API Access", included: true },
        { text: "Authenticated SMTP Relay", included: true },
        { text: "Inbound & Event Webhooks", included: true },
        { text: "Testing Sandbox: 100 emails/day", included: true },
        { text: "Sender Identity: 1 Shared, 10 Custom Domains", included: true },
        { text: "Email Validation & Suppression", included: true },
        { text: "Transactional Templates", included: true },
        { text: "Scheduled Notifications", included: true },
        { text: "Ticket Support: Priority", included: true },
      ],
      cta: "Upgrade to Pro",
    },
    {
      name: "Business",
      price: "₹5,599",
      period: "month",
      description: "For organizations running mission-critical mail",
      features: [
        { text: "Transactional Emails: 250,000/month", included: true },
        { text: "Throughput: 20 emails/sec", included: true },
        { text: "Delivery Logs & Diagnostics", included: true },
        { text: "Team Members: Unlimited", included: true },
        { text: "Projects: Unlimited", included: true },
        { text: "Verified Webhook Intake Forms", included: true },
        { text: "Verified Recipients: Unlimited", included: true },
        { text: "REST API Access", included: true },
        { text: "Authenticated SMTP Relay", included: true },
        { text: "Inbound & Event Webhooks", included: true },
        { text: "Testing Sandbox: Unlimited", included: true },
        { text: "Sender Identity: Unlimited Domains", included: true },
        { text: "Email Validation: 100k/mo", included: true },
        { text: "Transactional Templates", included: true },
        { text: "Scheduled Notifications", included: true },
        { text: "Ticket Support: Premium & SLA", included: true },
      ],
      cta: "Upgrade to Business",
    },
    {
      name: "Custom",
      price: "Custom",
      period: "",
      description: "For dedicated enterprise SMTP & inbound clusters",
      features: [
        { text: "Transactional Emails: Unlimited/Custom", included: true },
        { text: "Speed: Dedicated Throughput", included: true },
        { text: "Analytics: Full SMTP Diagnostics", included: true },
        { text: "Projects: Unlimited", included: true },
        { text: "Verified Webhook Intake Forms", included: true },
        { text: "Verified Recipients: Unlimited", included: true },
        { text: "REST API Access", included: true },
        { text: "Authenticated SMTP Relay", included: true },
        { text: "Testing Sandbox: Unlimited", included: true },
        { text: "Sender Identity: Dedicated IPs & PTR", included: true },
        { text: "Email Validation: Custom volume", included: true },
        { text: "Transactional Templates", included: true },
        { text: "Ticket Support: Dedicated Manager", included: true },
        { text: "Team Members: Unlimited", included: true },
        { text: "Inbound & Event Webhooks", included: true },
        { text: "Scheduled Notifications", included: true },
      ],
      cta: "Contact Sales",
    },
  ];
  return (
    <div
      className="min-h-screen overflow-x-hidden font-sans selection:bg-black selection:text-white"
      style={{ background: "var(--bg-primary)" }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Subtle Dot Grid Background */}
      <div 
        className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none" 
        style={{ backgroundImage: "radial-gradient(#000 1px, transparent 1px)", backgroundSize: "24px 24px" }} 
      />
      {/* ─── Navbar ──────────────────────────────────────────────────────── */}{" "}
      <nav
        className="fixed top-0 inset-x-0 z-50 border-b bg-white/80 backdrop-blur-md"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        {" "}
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between relative">
          {" "}
          <Link
            href="/"
            className="flex items-center gap-2.5 font-bold text-lg"
          >
            {" "}
            <img
              src="/qwikmailer-icon.png"
              alt="Qwik Mailer"
              className="w-8 h-8 rounded-lg object-contain shadow-sm"
            />
            <span className="text-black tracking-tight font-bold">Qwikmailer</span>
          </Link>{" "}
          <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
            {["Home", "Features", "Pricing", "Docs", "Blog"].map((item) => (
              <Link
                key={item}
                href={item === "Home" ? "/" : item === "Docs" ? "/docs" : item === "Blog" ? "/blog" : `/#${item.toLowerCase()}`}
                className={`text-sm font-medium transition-colors duration-150 border-b-2 pb-1 hover:text-black ${
                  item === "Home" ? "text-black border-black" : "text-gray-500 border-transparent"
                }`}
              >
                {item}
              </Link>
            ))}
          </div>{" "}
          <div className="flex items-center gap-3">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center transition-transform hover:scale-105 font-bold uppercase text-sm shadow-sm overflow-hidden"
                title="Go to Dashboard"
              >
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name || "User"} className="w-full h-full object-cover" />
                ) : (
                  user.name?.[0] || 'U'
                )}
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn-ghost hidden sm:block">
                  Sign In
                </Link>
                <Link href="/register" className="btn-primary">
                  Get Started Free
                </Link>
              </>
            )}
          </div>{" "}
        </div>{" "}
      </nav>{" "}
      {/* ─── Hero ────────────────────────────────────────────────────────── */}{" "}
      <section className="relative pt-32 pb-24 px-6">
        {" "}
        <div className="max-w-4xl mx-auto text-center">
          {" "}
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-bold mb-8 animate-fade-in uppercase tracking-wider"
            style={{
              background: "#ffffff",
              border: "1px solid #eaeaea",
              color: "#000000",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
            }}
          >
            <Zap size={12} fill="black" /> Strictly Transactional Email &amp; SMTP Relay
          </div>{" "}
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black tracking-tight mb-6 animate-fade-up leading-[1.1] text-black">
            Transactional email <br /> built for reliability
          </h1>{" "}
          <p
            className="text-lg md:text-xl max-w-2xl mx-auto mb-10 animate-fade-up leading-relaxed"
            style={{ color: "var(--text-secondary)", animationDelay: "100ms" }}
          >
            {" "}
            Dedicated infrastructure for application-triggered outbound and inbound email — OTPs, password resets, billing receipts, system alerts, and inbound webhook parsing with mandatory SPF, DKIM, and DMARC enforcement.{" "}
          </p>{" "}
          <div
            className="flex flex-col sm:flex-row gap-4 justify-center mb-16 animate-fade-up"
            style={{ animationDelay: "200ms" }}
          >
            {" "}
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="btn-primary flex items-center gap-2 justify-center text-base px-8 py-3.5"
              >
                Go to Dashboard <ArrowRight size={16} />
              </Link>
            ) : (
              <Link
                href="/register"
                className="btn-primary flex items-center gap-2 justify-center text-base px-8 py-3.5"
              >
                Start Free <ArrowRight size={16} />
              </Link>
            )}{" "}
            <Link
              href="/docs"
              className="btn-secondary flex items-center gap-2 justify-center text-base px-8 py-3.5"
            >
              {" "}
              <Code2 size={16} /> View API Docs{" "}
            </Link>{" "}
          </div>{" "}
          {/* Stats */}{" "}
          <div
            className="grid grid-cols-3 gap-6 max-w-xl mx-auto animate-fade-up stagger-children border-t border-gray-100 pt-8"
            style={{ animationDelay: "300ms" }}
          >
            {[
              { label: "Emails Sent", value: 1000000, suffix: "+" },
              { label: "Inbox Rate", value: 97, suffix: "%" },
              { label: "API Latency", value: 89, suffix: "ms" },
            ].map(({ label, value, suffix }) => (
              <div key={label} className="text-center">
                <div className="text-3xl font-black mb-1 text-black tracking-tighter">
                  <Counter end={value} suffix={suffix} />
                </div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-gray-500">{label}</div>
              </div>
            ))}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* ─── Code Demo ───────────────────────────────────────────────────── */}{" "}
      <section id="code" className="py-16 px-6">
        {" "}
        <div className="max-w-3xl mx-auto">
          {" "}
          <div className="glass-card overflow-hidden">
            {" "}
            {/* Window chrome */}{" "}
            <div
              className="flex items-center gap-2 px-4 py-3 border-b"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              {" "}
              <div className="w-3 h-3 rounded-full bg-red-500/70" />{" "}
              <div className="w-3 h-3 rounded-full bg-yellow-500/70" />{" "}
              <div className="w-3 h-3 rounded-full bg-green-500/70" />{" "}
              <span
                className="ml-3 text-xs font-mono"
                style={{ color: "var(--text-muted)" }}
              >
                send-email.ts
              </span>{" "}
            </div>{" "}
            <pre
              className="p-6 text-sm font-mono overflow-x-auto whitespace-pre leading-relaxed"
              style={{ color: "#333333" }}
            >
              {" "}
              <code>{codeSnippet}</code>{" "}
            </pre>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* ─── Features ────────────────────────────────────────────────────── */}{" "}
      <section id="features" className="py-24 px-6">
        {" "}
        <div className="max-w-7xl mx-auto">
          {" "}
          <div className="text-center mb-16">
            {" "}
            <p
              className="text-xs font-bold uppercase tracking-widest mb-3"
              style={{ color: "var(--accent-light)" }}
            >
              {" "}
              Everything You Need{" "}
            </p>{" "}
            <h2 className="text-4xl font-black mb-4 text-black tracking-tight">
              Engineered for transactional &amp; inbound email
            </h2>{" "}
            <p
              className="text-lg max-w-2xl mx-auto"
              style={{ color: "var(--text-secondary)" }}
            >
              {" "}
              From verification OTPs and password resets to invoices, security alerts, and inbound email parsing — one transactional API and authenticated SMTP relay.{" "}
            </p>{" "}
          </div>{" "}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 stagger-children">
            {" "}
            {features.map(({ icon, title, description }, i) => (
              <FeatureCard
                key={title}
                icon={icon}
                title={title}
                description={description}
                delay={`${i * 50}ms`}
              />
            ))}{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* ─── Dashboard Preview ────────────────────────────────────────────── */}{" "}
      <section className="py-16 px-6">
        {" "}
        <div className="max-w-6xl mx-auto">
          {" "}
          <div className="text-center mb-12">
            {" "}
            <h2 className="text-3xl font-black mb-3 text-black tracking-tight">
              Powerful dashboard
            </h2>{" "}
            <p style={{ color: "var(--text-secondary)" }}>
              Monitor your email performance in real-time.
            </p>{" "}
          </div>{" "}
          {/* Mock dashboard UI */}{" "}
          <div className="glass-card overflow-hidden">
            {" "}
            <div
              className="p-4 border-b flex items-center gap-3"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              {" "}
              <img
                src="/qwikmailer-icon.png"
                alt="Qwik Mailer"
                className="w-6 h-6 rounded-md object-contain"
              />{" "}
              <span className="text-sm font-semibold">
                Qwik Mailer Dashboard
              </span>{" "}
              <div className="ml-auto flex items-center gap-1.5">
                {" "}
                <div className="status-dot active" />{" "}
                <span
                  className="text-xs"
                  style={{ color: "var(--text-muted)" }}
                >
                  All systems operational
                </span>{" "}
              </div>{" "}
            </div>{" "}
            <div
              className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4 border-b"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              {" "}
              {[
                {
                  label: "Sent Today",
                  value: "12,483",
                  change: "+8.2%",
                  up: true,
                },
                {
                  label: "Delivery Rate",
                  value: "97.4%",
                  change: "+1.1%",
                  up: true,
                },
                {
                  label: "Open Rate",
                  value: "28.3%",
                  change: "+3.4%",
                  up: true,
                },
                {
                  label: "Bounce Rate",
                  value: "0.8%",
                  change: "-0.3%",
                  up: false,
                },
              ].map(({ label, value, change, up }) => (
                <div
                  key={label}
                  className="p-4 rounded-xl"
                  style={{
                    background: "rgba(99,102,241,0.06)",
                    border: "1px solid rgba(99,102,241,0.1)",
                  }}
                >
                  {" "}
                  <p className="metric-label mb-1">{label}</p>{" "}
                  <p
                    className="text-2xl font-bold mb-1"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {value}
                  </p>{" "}
                  <p
                    className="text-xs font-medium"
                    style={{ color: up ? "#10b981" : "#f59e0b" }}
                  >
                    {change} this week
                  </p>{" "}
                </div>
              ))}{" "}
            </div>{" "}
            {/* Fake chart bars */}{" "}
            <div className="p-6">
              {" "}
              <p
                className="text-xs font-semibold mb-4 uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                Last 7 Days
              </p>{" "}
              <div className="flex items-end gap-2 h-24">
                {" "}
                {[40, 65, 55, 80, 70, 90, 85].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t-md transition-all"
                    style={{
                      height: `${h}%`,
                      background: i === 6 ? '#000' : '#eaeaea',
                      opacity: 1,
                    }}
                  />
                ))}{" "}
              </div>{" "}
              <div className="flex justify-between mt-2">
                {" "}
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <span
                    key={d}
                    className="text-xs flex-1 text-center"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {d}
                  </span>
                ))}{" "}
              </div>{" "}
            </div>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* ─── Strict Transactional & Compliance Safeguards ───────────────── */}
      <section className="py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="bg-white border border-gray-200 rounded-2xl p-8 md:p-10 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-6 border-b border-gray-100">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-1.5">
                  Network Integrity &amp; Abuse Prevention
                </p>
                <h2 className="text-2xl sm:text-3xl font-black text-black tracking-tight">
                  Strict Transactional-Only Relay Standards
                </h2>
              </div>
              <Link
                href="/aup"
                className="text-xs font-semibold text-black border border-gray-200 hover:border-black px-4 py-2 rounded-lg transition-colors whitespace-nowrap self-start md:self-auto"
              >
                Read Anti-Spam Policy →
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
              <div className="space-y-1.5">
                <div className="font-bold text-black flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                  1-to-1 Transactional Scope
                </div>
                <p className="text-gray-500 text-xs leading-relaxed">
                  Strictly reserved for user-triggered OTPs, password resets, billing notifications, receipts, and inbound reply routing. No cold blasts or purchased lists.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="font-bold text-black flex items-center gap-2">
                  <Lock size={16} className="text-emerald-600 shrink-0" />
                  Authenticated SMTP Only
                </div>
                <p className="text-gray-500 text-xs leading-relaxed">
                  Zero open relays. Every outbound submission requires scoped API keys or authenticated SMTP credentials over TLS encryption.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="font-bold text-black flex items-center gap-2">
                  <Globe size={16} className="text-emerald-600 shrink-0" />
                  Verified Domains (SPF/DKIM)
                </div>
                <p className="text-gray-500 text-xs leading-relaxed">
                  Custom domains require verified DNS ownership with SPF, 2048-bit DKIM, and DMARC alignment prior to live dispatch.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="font-bold text-black flex items-center gap-2">
                  <Shield size={16} className="text-emerald-600 shrink-0" />
                  Auto-Suppression &amp; Abuse Desk
                </div>
                <p className="text-gray-500 text-xs leading-relaxed">
                  Automatic suppression of hard bounces and complaints (&gt;5% bounce or &gt;0.1% complaint auto-suspends). Active desk at abuse@qwikmailer.in.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Pricing ─────────────────────────────────────────────────────── */}{" "}
      <section id="pricing" className="py-24 px-6">
        {" "}
        <div className="max-w-5xl mx-auto">
          {" "}
          <div className="text-center mb-16">
            {" "}
            <p
              className="text-xs font-bold uppercase tracking-widest mb-3"
              style={{ color: "var(--accent-light)" }}
            >
              Pricing
            </p>{" "}
            <h2 className="text-4xl font-black mb-4 text-black tracking-tight">
              Simple, honest pricing
            </h2>{" "}
            <p style={{ color: "var(--text-secondary)" }}>
              No hidden fees. Predictable monthly quotas for transactional &amp; inbound email. Cancel anytime.
            </p>{" "}
          </div>{" "}
          <div 
            className="flex overflow-x-auto gap-6 pb-8 snap-x snap-mandatory pt-8 -mx-6 px-6 md:mx-0 md:px-4 hide-scrollbar" 
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {" "}
            {plans.map((plan) => (
              <div key={plan.name} className="shrink-0 w-[85vw] max-w-[320px] snap-center h-auto">
                <PricingCard {...plan} />
              </div>
            ))}{" "}
          </div>{" "}
          <p
            className="text-center text-xs mt-6"
            style={{ color: "var(--text-muted)" }}
          >
            {" "}
            *Fair use and our strictly transactional Acceptable Use Policy apply. Dedicated IP/SMTP clusters available for 1M+ transactional emails/month.{" "}
          </p>{" "}
        </div>{" "}
      </section>{" "}
      {/* ─── CTA ──────────────────────────────────────────────────────────── */}{" "}
      <section className="py-24 px-6">
        {" "}
        <div className="max-w-3xl mx-auto text-center glass-card p-16 relative overflow-hidden">
          {" "}
          <div
            className="absolute inset-0 opacity-30"
            style={{
              background:
                "radial-gradient(circle at center, rgba(99,102,241,0.3), transparent 70%)",
            }}
          />{" "}
          <div className="relative">
            {" "}
            <h2 className="text-4xl font-black mb-4 text-black tracking-tight">
              Ready to ship your
              <br />
              email infrastructure?
            </h2>{" "}
            <p className="mb-8" style={{ color: "var(--text-secondary)" }}>
              {" "}
              Join thousands of developers sending smarter emails with Qwik
              Mailer.{" "}
            </p>{" "}
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="btn-primary inline-flex items-center gap-2 text-base px-8 py-3.5"
              >
                Go to Dashboard <ArrowRight size={16} />
              </Link>
            ) : (
              <Link
                href="/register"
                className="btn-primary inline-flex items-center gap-2 text-base px-8 py-3.5"
              >
                Get Started Free <ArrowRight size={16} />
              </Link>
            )}{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      <Footer />
    </div>
  );
}
