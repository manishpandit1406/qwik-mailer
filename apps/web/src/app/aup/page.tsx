"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Footer } from "../../components/Footer";

export default function AcceptableUsePolicyPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<{ name: string; avatarUrl?: string | null }>({ name: "User", avatarUrl: null });

  useEffect(() => {
    const token = localStorage.getItem("mf_access_token");
    setIsLoggedIn(!!token);
    const userStr = localStorage.getItem("mf_user");
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr);
        setUser({ name: parsed.name || "User", avatarUrl: parsed.avatarUrl || null });
      } catch {}
    }
    if (token) {
      const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      fetch(`${API}/v1/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.json())
        .then((res) => {
          if (res?.success && res?.data) {
            setUser({ name: res.data.name || "User", avatarUrl: res.data.avatarUrl || null });
          }
        })
        .catch(() => {});
    }
  }, []);

  return (
    <div className="min-h-screen font-sans selection:bg-black selection:text-white bg-[#fafafa]">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between w-full relative">
          <Link href="/" className="flex items-center gap-2.5 font-bold">
            <img
              src="/qwikmailer-icon.png"
              alt="Qwik Mailer"
              className="w-8 h-8 rounded-lg object-contain shadow-sm"
            />
            <span className="text-black tracking-tight font-bold">Qwikmailer</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
            {["Home", "Features", "Pricing", "Docs", "Blog"].map((item) => (
              <Link
                key={item}
                href={item === "Home" ? "/" : item === "Docs" ? "/docs" : item === "Blog" ? "/blog" : `/#${item.toLowerCase()}`}
                className="text-sm font-medium transition-colors duration-150 border-b-2 pb-1 hover:text-black text-gray-500 border-transparent"
              >
                {item}
              </Link>
            ))}
          </div>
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
                  user.name?.[0] || "U"
                )}
              </Link>
            ) : (
              <>
                <Link href="/login" className="px-3 py-1.5 rounded-md font-medium text-sm text-gray-500 hover:bg-gray-100 hover:text-black transition-colors hidden sm:block">
                  Sign In
                </Link>
                <Link href="/register" className="px-4 py-2 rounded-md font-semibold text-sm bg-black text-white hover:bg-gray-900 transition-all shadow-sm">
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-20 pb-32 flex flex-col md:flex-row gap-12">
        {/* Sidebar */}
        <aside className="md:w-64 shrink-0 hidden md:block">
          <div className="sticky top-24">
            <h3 className="font-bold text-black text-sm uppercase tracking-wider mb-4">Table of Contents</h3>
            <ul className="space-y-3 text-sm font-medium text-gray-500">
              <li><a href="#scope" className="hover:text-black transition-colors">1. Transactional-Only Scope</a></li>
              <li><a href="#prohibited" className="hover:text-black transition-colors">2. Prohibited Email Practices</a></li>
              <li><a href="#smtp-controls" className="hover:text-black transition-colors">3. SMTP Relay &amp; Inbound Rules</a></li>
              <li><a href="#authentication" className="hover:text-black transition-colors">4. Domain Auth (SPF/DKIM/DMARC)</a></li>
              <li><a href="#enforcement" className="hover:text-black transition-colors">5. Bounce &amp; Complaint Thresholds</a></li>
              <li><a href="#abuse" className="hover:text-black transition-colors">6. Abuse Desk &amp; Reporting</a></li>
            </ul>
          </div>
        </aside>

        {/* Content */}
        <div className="flex-1">
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-black text-black mb-4 tracking-tight">Acceptable Use &amp; Anti-Spam Policy</h1>
            <p className="text-gray-500 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              Effective Date: December 2, 2026
            </p>
          </div>

          <div className="prose prose-gray max-w-none text-gray-600 space-y-8 [&>h2]:text-2xl [&>h2]:font-bold [&>h2]:text-black [&>h2]:mt-12 [&>h2]:mb-4 [&>h2]:pb-2 [&>h2]:border-b [&>h2]:border-gray-100 [&>p]:leading-relaxed [&>ul]:list-disc [&>ul]:pl-6 [&>ul]:space-y-2 [&_strong]:text-black">
            <h2 id="scope">1. Strictly Transactional Scope</h2>
            <p>
              Qwik Mailer operates exclusively as a <strong>transactional email delivery, authenticated SMTP relay, and inbound email routing service</strong> for software applications and verified businesses. Permitted email traffic is strictly limited to 1-to-1 user-triggered or application-triggered communications, including:
            </p>
            <ul>
              <li>One-time passcodes (OTPs), multi-factor authentication alerts, and login verification codes.</li>
              <li>Account registration confirmations, password reset links, and security notifications.</li>
              <li>Billing invoices, payment receipts, subscription renewals, and shipping notifications.</li>
              <li>System incident alerts, webhook notifications, and direct two-way customer support replies via inbound routing.</li>
            </ul>

            <h2 id="prohibited">2. Prohibited Email Practices</h2>
            <p>To safeguard sender IP reputation and comply with RFC standards, CAN-SPAM, GDPR, and upstream cloud provider policies (including the AWS Acceptable Use Policy), the following activities are strictly forbidden:</p>
            <ul>
              <li>Sending unsolicited bulk email (UBE), cold sales outreach, lead-generation blasts, or unsolicited commercial advertisements.</li>
              <li>Using purchased, rented, scraped, brokered, or third-party email lists under any circumstances.</li>
              <li>Sending phishing lures, malware attachments, deceptive subject lines, or spoofed sender identities.</li>
              <li>Probing, harvesting, or dictionary-attacking external mail servers, or attempting to circumvent rate limits or suppression lists.</li>
            </ul>

            <h2 id="smtp-controls">3. SMTP Relay &amp; Inbound Security Controls</h2>
            <p>All outbound and inbound SMTP infrastructure operated by Qwik Mailer enforces strict authentication and rate-control guardrails:</p>
            <ul>
              <li><strong>No Open Relays:</strong> Anonymous SMTP relaying is disabled globally. Every outbound submission must authenticate using scoped API keys or unique project SMTP credentials over TLS.</li>
              <li><strong>Inbound Verification:</strong> Inbound mail routing verifies recipient domain ownership, strips executable/malicious attachments, and validates sender authentication headers (SPF/DKIM/DMARC).</li>
              <li><strong>Per-Account Throttling:</strong> Plan-tiered per-second rate limits and daily quotas prevent sudden traffic spikes or compromised-credential floods.</li>
            </ul>

            <h2 id="authentication">4. Domain Authentication (SPF, DKIM &amp; DMARC)</h2>
            <p>Every customer organization must prove ownership of its sending domain before production email delivery is unlocked. Mandatory DNS configuration includes:</p>
            <ul>
              <li><strong>SPF:</strong> Explicitly authorizing Qwik Mailer / AWS SES relays for the domain.</li>
              <li><strong>DKIM:</strong> Cryptographic 2048-bit signing of all outbound messages.</li>
              <li><strong>DMARC:</strong> Published alignment and reporting policy protecting against domain spoofing.</li>
            </ul>

            <h2 id="enforcement">5. Automated Bounce &amp; Complaint Enforcement</h2>
            <div className="bg-red-50 text-red-900 p-4 rounded-lg border border-red-100 my-4">
              <strong>Zero-Tolerance Thresholds:</strong> Qwik Mailer tracks hard bounces and recipient spam complaints in real time. Hard-bouncing and complaining addresses are permanently placed on an automated Suppression List. Any account exceeding a <strong>5.0% hard bounce rate</strong> or a <strong>0.1% spam complaint rate</strong> is immediately paused and investigated. Confirmed spam or unsolicited bulk blasts result in immediate permanent termination without refund.
            </div>

            <h2 id="abuse">6. Abuse Desk &amp; Reporting</h2>
            <p>
              We operate an active Abuse Desk and respond promptly to all network abuse reports, spam complaints, or misdirected bounce inquiries.
            </p>
            <p>
              To report abuse or request immediate blocklisting/suppression of an address, email us with full message headers at:<br />
              <strong>abuse@qwikmailer.in</strong><br />
              General support &amp; compliance inquiries: <strong>support@qwikmailer.in</strong>
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
