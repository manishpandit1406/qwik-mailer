"use client";
import Link from "next/link";
import { Mail } from "lucide-react";
import { useState, useEffect } from "react";
import { Footer } from "../../components/Footer";

export default function AboutPage() {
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
                className={`text-sm font-medium transition-colors duration-150 border-b-2 pb-1 hover:text-black text-gray-500 border-transparent`}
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
                    user.name?.[0] || 'U'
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

      <main className="max-w-3xl mx-auto px-6 py-20 pb-32">
        <h1 className="text-4xl md:text-5xl font-black text-black mb-4 tracking-tight">About Qwik Mailer</h1>
        <p className="text-gray-500 mb-12">Building reliable transactional email &amp; inbound SMTP infrastructure.</p>

        <div className="prose prose-gray max-w-none text-gray-600 space-y-6 [&>h2]:text-2xl [&>h2]:font-bold [&>h2]:text-black [&>h2]:mt-10 [&>h2]:mb-4 [&>p]:leading-relaxed [&>ul]:list-disc [&>ul]:pl-6 [&>ul]:space-y-2 [&_strong]:text-black">
          <p>
            Qwik Mailer was founded with a simple mission: to make transactional email delivery and inbound email routing reliable, fast, and accessible for developers. We understand that application-critical emails — from OTPs and password resets to invoices and support replies — must reach the inbox every time.
          </p>

          <h2>Our Story</h2>
          <p>
            Tired of clunky APIs, poor deliverability, and complex setups, our team of developers decided to build the tool we always wanted. Qwik Mailer combines modern architecture with AI-driven spam protection to ensure your emails reach the inbox.
          </p>

          <h2>Our Values</h2>
          <ul>
            <li><strong>Developer First:</strong> Everything from our API design to our documentation is created with the developer experience in mind.</li>
            <li><strong>Reliability:</strong> We treat your emails as critical infrastructure. Our systems are built for high availability.</li>
            <li><strong>Transparency:</strong> No hidden fees, clear metrics, and honest communication.</li>
          </ul>

          <h2>Join Us</h2>
          <p>
            We're a fast-growing team of passionate engineers and designers. Check out our <Link href="/careers" className="text-blue-600 hover:underline">Careers</Link> page to see open roles.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
