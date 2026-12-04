"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";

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
  { label: "Philosophy", path: "/philosophy" },
  { label: "Research", path: "/research" },
  { label: "Ventures", path: "/ventures" },
  { label: "Contact", path: "/contact" },
];

export const SEPTET_APPLY_URL =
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
        className="min-h-screen flex flex-col bg-[#FCFCFA] text-[#111111] antialiased selection:bg-[#111111] selection:text-white"
        style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
      >
        {/* Minimal Editorial Header */}
        <header className="sticky top-0 z-50 bg-[#FCFCFA]/90 backdrop-blur-md border-b border-[#E7E5E4]">
          <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
            <Link
              href={buildHref("/")}
              className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-[#111111]"
            >
              <img
                src="/septet-logo.png"
                alt="Septet Labs"
                className="w-6 h-6 object-contain"
              />
              <span>Septet Labs</span>
            </Link>

            <div className="hidden sm:flex items-center gap-7 text-[14px]">
              <nav className="flex items-center gap-7">
                {NAV_ITEMS.map((item) => {
                  const isActive = normalizedPath.startsWith(item.path);
                  return (
                    <Link
                      key={item.path}
                      href={buildHref(item.path)}
                      className={`transition-colors ${
                        isActive
                          ? "text-[#111111] font-medium underline underline-offset-8 decoration-[#111111]"
                          : "text-[#666666] hover:text-[#111111]"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <a
                href={SEPTET_APPLY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md text-[13px] font-medium bg-[#111111] text-white hover:bg-[#2a2a2a] transition-colors"
              >
                <span>Join</span>
                <ArrowUpRight size={13} />
              </a>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="sm:hidden p-1.5 text-[#444444] hover:text-[#111111]"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>

          {mobileMenuOpen && (
            <div className="sm:hidden border-t border-[#E7E5E4] bg-[#FCFCFA] px-6 py-4 space-y-2">
              <Link
                href={buildHref("/")}
                onClick={() => setMobileMenuOpen(false)}
                className={`block py-1.5 text-sm ${
                  normalizedPath === "/" ? "font-medium text-[#111111]" : "text-[#666666]"
                }`}
              >
                Home
              </Link>
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.path}
                  href={buildHref(item.path)}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block py-1.5 text-sm ${
                    normalizedPath.startsWith(item.path)
                      ? "font-medium text-[#111111]"
                      : "text-[#666666]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <a
                href={SEPTET_APPLY_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="block pt-2 text-sm font-medium text-[#111111]"
              >
                Join the Squad ↗
              </a>
            </div>
          )}
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full min-w-0">{children}</main>

        {/* Quiet Editorial Footer */}
        <footer className="border-t border-[#E7E5E4] py-10 px-6">
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[13px] text-[#666666]">
            <div>
              <span className="font-medium text-[#111111]">Septet Labs</span>
              <span className="mx-2 text-[#D4D4D4]">/</span>
              <span>Quiet progress, loud results.</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link href={buildHref("/philosophy")} className="hover:text-[#111111] transition-colors">
                Philosophy
              </Link>
              <Link href={buildHref("/research")} className="hover:text-[#111111] transition-colors">
                Research
              </Link>
              <Link href={buildHref("/ventures")} className="hover:text-[#111111] transition-colors">
                Ventures
              </Link>
              <Link href={buildHref("/contact")} className="hover:text-[#111111] transition-colors">
                Contact
              </Link>
              <a
                href={SEPTET_APPLY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#111111] transition-colors"
              >
                Apply ↗
              </a>
              <span className="text-[#999999]">© 2026 Septet Labs</span>
            </div>
          </div>
        </footer>
      </div>
    </SeptetBaseContext.Provider>
  );
}
