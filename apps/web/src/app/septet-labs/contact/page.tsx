"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { SEPTET_APPLY_URL } from "@/components/septet/SeptetShell";

export default function SeptetContactPage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Research Collaboration");
  const [message, setMessage] = useState("");

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`[Septet Labs] ${topic} — ${name || "Inquiry"}`);
    const body = encodeURIComponent(
      `Name: ${name}\nReply Email: ${email}\nTopic: ${topic}\n\n${message}`,
    );
    window.location.href = `mailto:contact@septetlabs.in?subject=${subject}&body=${body}`;
  };

  return (
    <div className="px-6 py-16 sm:py-24">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-2xl pb-14 border-b border-[#E7E5E4]">
          <p className="text-[13px] font-medium text-[#2563EB] mb-3">Contact</p>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#111111] mb-5 leading-[1.08]">
            Get in touch.
          </h1>
          <p className="text-base text-[#555555] leading-relaxed">
            For deep-tech partnerships, research discussions, or builder fellowships, write to us directly.
          </p>
        </div>

        <div className="py-12 grid md:grid-cols-12 gap-12 items-start">
          {/* Left: Direct Channels */}
          <div className="md:col-span-5 space-y-8">
            <div className="space-y-4">
              <h2 className="text-xs font-mono uppercase tracking-wider text-[#888888]">
                Email
              </h2>

              {[
                { label: "General & Partnerships", address: "contact@septetlabs.in", id: "contact" },
                { label: "Lab Inquiries", address: "hello@septetlabs.in", id: "hello" },
              ].map((item) => (
                <div
                  key={item.id}
                  className="pb-4 border-b border-[#E7E5E4] flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs text-[#777777] mb-0.5">{item.label}</div>
                    <a
                      href={`mailto:${item.address}`}
                      className="text-sm font-mono font-medium text-[#111111] hover:text-[#2563EB] transition-colors"
                    >
                      {item.address}
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.address, item.id)}
                    className="text-xs text-[#666666] hover:text-[#111111] inline-flex items-center gap-1 shrink-0"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check size={12} className="text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy size={12} /> Copy
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-3 text-sm">
              <h2 className="text-xs font-mono uppercase tracking-wider text-[#888888]">
                Links
              </h2>
              <div>
                <a
                  href="https://www.linkedin.com/company/septetlabs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#111111] hover:text-[#2563EB] transition-colors"
                >
                  LinkedIn <ArrowUpRight size={14} />
                </a>
              </div>
              <div>
                <a
                  href={SEPTET_APPLY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#111111] hover:text-[#2563EB] transition-colors"
                >
                  Remote Internship / Proof of Work <ArrowUpRight size={14} />
                </a>
              </div>
              <p className="text-xs text-[#777777] pt-2">septetlabs.in</p>
            </div>
          </div>

          {/* Right: Clean Form */}
          <div className="md:col-span-7">
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#888888] mb-6">
              Write a message
            </h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#555555] mb-1.5">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#555555] mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555555] mb-1.5">
                  Topic
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="input"
                >
                  <option value="Research Collaboration">Research Collaboration</option>
                  <option value="Partnerships">Partnerships</option>
                  <option value="Venture Studio">Venture Studio</option>
                  <option value="General Inquiry">General Inquiry</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555555] mb-1.5">
                  Message
                </label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share what you are working on..."
                  className="input resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#888888]">
                  Opens your mail client to contact@septetlabs.in
                </span>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-md text-sm font-medium bg-[#111111] text-white hover:bg-[#2a2a2a] transition-colors"
                >
                  Open in mail app
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
