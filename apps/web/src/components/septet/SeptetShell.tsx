"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";

const SeptetBaseContext = createContext<string>("");

export function useSeptetHref() {
  const basePath = useContext(SeptetBaseContext);
  return (subpath: string) => {
    if (!subpath || subpath === "/") {
      return basePath || "/";
    }
    return `${basePath}${subpath}`;
  };
}

const NAV_ITEMS = [
  { label: "Home", path: "/" },
  { label: "Philosophy", path: "/philosophy" },
  { label: "Ventures", path: "/ventures" },
  { label: "Research", path: "/research" },
  { label: "Contact", path: "/contact" },
];

const CAREERS_URL =
  "https://apply.septetlabs.in/septet-labs-remote-internship-application";

export function SeptetShell({
  basePath,
  children,
}: {
  basePath: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/";
  const normalizedPath = pathname.replace(/^\/septet-labs/, "") || "/";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const buildHref = (subpath: string) => {
    if (!subpath || subpath === "/") {
      return basePath || "/";
    }
    return `${basePath}${subpath}`;
  };

  useEffect(() => {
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
    <SeptetBaseContext.Provider value={basePath}>
      <div
        className="min-h-screen flex flex-col overflow-x-hidden bg-white text-[#0A0A0A] antialiased selection:bg-[#0A0A0A] selection:text-white relative"
        style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
      >
        {/* Subtle Dot Grid Background */}
        <div
          className="fixed inset-0 z-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(#000 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* ─── Top Navigation Bar ─────────────────────────────────────────── */}
        <header className="sticky top-0 z-50 border-b border-[#EAEAEA] bg-white/90 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between relative">
            <Link href={buildHref("/")} className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-md flex items-center justify-center bg-white border border-[#EAEAEA] overflow-hidden shadow-2xs group-hover:scale-105 transition-transform">
                <img
                  src="/septet-logo.png"
                  alt="Septet Labs"
                  className="w-full h-full object-contain p-0.5"
                />
              </div>
              <span className="font-extrabold text-base tracking-tight text-black">
                Septet <span className="text-[#2563EB]">Labs</span>
              </span>
            </Link>

            {/* Centered Multi-Page Nav */}
            <nav className="hidden md:flex items-center gap-7 absolute left-1/2 -translate-x-1/2">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.path === "/"
                    ? normalizedPath === "/"
                    : normalizedPath.startsWith(item.path);
                return (
                  <Link
                    key={item.path}
                    href={buildHref(item.path)}
                    className={`text-sm font-medium transition-colors py-1 border-b-2 ${
                      isActive
                        ? "text-black border-black"
                        : "text-gray-500 border-transparent hover:text-black"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Right CTA */}
            <div className="flex items-center gap-2.5">
              <Link
                href={buildHref("/ventures")}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-black text-white hover:bg-neutral-800 transition-colors shadow-2xs"
              >
                <span>Our Ventures</span>
                <ArrowRight size={13} />
              </Link>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="md:hidden p-2 rounded-lg border border-[#EAEAEA] bg-white text-gray-700 hover:text-black"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden border-t border-[#EAEAEA] bg-white px-5 py-4 space-y-1.5 shadow-lg">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.path === "/"
                    ? normalizedPath === "/"
                    : normalizedPath.startsWith(item.path);
                return (
                  <Link
                    key={item.path}
                    href={buildHref(item.path)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-gray-100 text-black font-semibold"
                        : "text-gray-600 hover:text-black hover:bg-gray-50"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          )}
        </header>

        {/* ─── Page Content ───────────────────────────────────────────────── */}
        <main className="flex-1 relative z-10">{children}</main>

        {/* ─── Shared Footer ──────────────────────────────────────────────── */}
        <footer className="relative z-10 border-t border-[#EAEAEA] bg-[#FAFAFA]/70 py-10 px-5 sm:px-6">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-5 text-center md:text-left">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-md flex items-center justify-center bg-white border border-[#EAEAEA] shrink-0">
                <img
                  src="/septet-logo.png"
                  alt="Septet Labs"
                  className="w-5 h-5 object-contain"
                />
              </div>
              <div className="text-left">
                <span className="font-extrabold text-sm tracking-tight text-black">
                  Septet <span className="text-[#2563EB]">Labs</span>
                </span>
                <p className="text-xs text-[#666666]">
                  Architecting the unseen. Quiet progress, loud results.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-gray-500">
              <Link href={buildHref("/philosophy")} className="hover:text-black transition-colors">
                Philosophy
              </Link>
              <Link href={buildHref("/ventures")} className="hover:text-black transition-colors">
                Ventures
              </Link>
              <Link href={buildHref("/research")} className="hover:text-black transition-colors">
                Research
              </Link>
              <Link href={buildHref("/contact")} className="hover:text-black transition-colors">
                Contact
              </Link>
              <a
                href={CAREERS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-black transition-colors inline-flex items-center gap-0.5"
              >
                Careers <ArrowUpRight size={11} />
              </a>
              <a
                href="https://www.qwikmailer.in/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-black transition-colors"
              >
                Privacy
              </a>
              <a
                href="https://www.qwikmailer.in/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-black transition-colors"
              >
                Terms
              </a>
            </div>

            <div className="text-xs text-[#999999] font-mono">
              © 2026 Septet Labs. All rights reserved.
            </div>
          </div>
        </footer>
      </div>
    </SeptetBaseContext.Provider>
  );
}
