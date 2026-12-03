"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, Globe, Mail, Send } from "lucide-react";

const CAREERS_URL =
  "https://apply.septetlabs.in/septet-labs-remote-internship-application";

export default function SeptetContactPage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("General Inquiry");
  const [message, setMessage] = useState("");

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
  };

  const handleComposeMail = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`[Septet Labs] ${topic} — ${name || "Inquiry"}`);
    const body = encodeURIComponent(
      `Name: ${name}\nReply Email: ${email}\nTopic: ${topic}\n\n${message}`,
    );
    window.location.href = `mailto:contact@septetlabs.in?subject=${subject}&body=${body}`;
  };

  return (
    <div className="py-16 sm:py-24 px-5 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-2xl mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-[#FAFAFA] border border-[#EAEAEA] text-[#2563EB] mb-5">
            Contact &amp; Inquiries
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-black mb-4 leading-[1.08]">
            Connect with Septet Labs.
          </h1>
          <p className="text-base sm:text-lg text-[#666666] leading-relaxed">
            Reach out directly for venture inquiries, technical partnerships, research collaboration, or product support.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left: Direct Channels */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-6 rounded-xl bg-white border border-[#EAEAEA] space-y-4">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-gray-400">
                Direct Email
              </div>

              {[
                { label: "General & Partnerships", address: "contact@septetlabs.in", id: "contact" },
                { label: "Product & Inquiries", address: "hello@septetlabs.in", id: "hello" },
              ].map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-lg bg-[#FAFAFA] border border-[#EAEAEA] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-gray-500">{item.label}</div>
                    <a
                      href={`mailto:${item.address}`}
                      className="text-xs sm:text-sm font-mono font-semibold text-black hover:text-[#2563EB] truncate block"
                    >
                      {item.address}
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.address, item.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#EAEAEA] hover:border-gray-300 text-[11px] font-medium text-gray-700 shrink-0"
                  >
                    {copiedId === item.id ? (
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
              ))}
            </div>

            <div className="p-6 rounded-xl bg-[#FAFAFA] border border-[#EAEAEA] space-y-3">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-gray-400">
                Official Links
              </div>
              <a
                href="https://www.linkedin.com/company/septetlabs"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-lg bg-white border border-[#EAEAEA] hover:border-gray-300 text-xs font-semibold text-black transition-colors"
              >
                <span>LinkedIn · Septet Labs</span>
                <ArrowUpRight size={14} className="text-gray-500" />
              </a>
              <a
                href={CAREERS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-lg bg-white border border-[#EAEAEA] hover:border-gray-300 text-xs font-semibold text-black transition-colors"
              >
                <span>Careers &amp; Fellowship Portal</span>
                <ArrowUpRight size={14} className="text-gray-500" />
              </a>
              <div className="pt-2 flex items-center gap-2 text-xs text-gray-500">
                <Globe size={13} className="text-gray-400" />
                <span>septetlabs.in · India</span>
              </div>
            </div>
          </div>

          {/* Right: Clean Inquiry Composer */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#EAEAEA] p-6 sm:p-8">
            <div className="flex items-center gap-2 mb-5">
              <Mail size={16} className="text-[#2563EB]" />
              <h2 className="text-lg font-bold text-black">Send a Message</h2>
            </div>

            <form onSubmit={handleComposeMail} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Topic
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="input"
                >
                  <option value="General Inquiry">General Inquiry</option>
                  <option value="Partnerships">Partnerships</option>
                  <option value="Ventures & Products">Ventures &amp; Products</option>
                  <option value="Research Collaboration">Research Collaboration</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Message
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what you're working on or how we can help..."
                  className="input resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-gray-400">
                  Opens your default email client addressed to contact@septetlabs.in
                </span>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-xs sm:text-sm font-semibold bg-[#2563EB] text-white hover:bg-[#1d4ed8] transition-colors"
                >
                  <Send size={14} />
                  <span>Compose Email</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
