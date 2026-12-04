"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Users,
  LogOut,
  Bell,
  Menu,
  X,
  ShieldAlert,
  ArrowLeft,
  Globe,
  Ban,
  LifeBuoy,
  FolderKanban,
  FileText,
  Mail,
  Activity,
  Award,
  BadgeCheck,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  {
    label: "Overview",
    href: "/admin",
    icon: <LayoutDashboard size={16} />,
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: <Users size={16} />,
  },
  {
    label: "Projects",
    href: "/admin/projects",
    icon: <FolderKanban size={16} />,
  },
  {
    label: "Forms",
    href: "/admin/forms",
    icon: <FileText size={16} />,
  },
  {
    label: "Offer Letters",
    href: "/admin/offer-letters",
    icon: <Award size={16} />,
  },
  {
    label: "Certificates",
    href: "/admin/certificates",
    icon: <BadgeCheck size={16} />,
  },
  {
    label: "Email Logs",
    href: "/admin/logs",
    icon: <Mail size={16} />,
  },
  {
    label: "Domains",
    href: "/admin/domains",
    icon: <Globe size={16} />,
  },
  {
    label: "Support",
    href: "/admin/support",
    icon: <LifeBuoy size={16} />,
  },
  {
    label: "Suppression",
    href: "/admin/suppression",
    icon: <Ban size={16} />,
  },
  {
    label: "System Health",
    href: "/admin/system",
    icon: <Activity size={16} />,
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const isCollapsed = !isHovered;

  const [user, setUser] = useState<{name: string, email?: string, role?: string, avatarUrl?: string | null}>({ name: "Admin", email: "admin@qwikmailer.in", role: "admin", avatarUrl: null });
  const [userInitial, setUserInitial] = useState("A");

  useEffect(() => {
    const userStr = localStorage.getItem("mf_user");
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr);
        if (parsed.role !== "admin") {
          localStorage.removeItem("mf_access_token");
          localStorage.removeItem("mf_refresh_token");
          localStorage.removeItem("mf_user");
          router.push("/admin/login?error=unauthorized");
          return;
        }
        setUser(parsed);
        if (parsed.name) setUserInitial(parsed.name[0].toUpperCase());
      } catch (e) {}
    } else {
      router.push("/admin/login");
    }

    const fetchMe = async () => {
      try {
        const token = localStorage.getItem("mf_access_token");
        if (!token) return;
        const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
        const res = await fetch(`${API}/v1/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
        const json = await res.json();
        if (json.success && json.data) {
          const freshUser = json.data;
          if (freshUser.role !== "admin") {
            localStorage.removeItem("mf_access_token");
            localStorage.removeItem("mf_refresh_token");
            localStorage.removeItem("mf_user");
            router.push("/admin/login?error=unauthorized");
            return;
          }
          setUser(prev => ({ ...prev, role: freshUser.role, name: freshUser.name || prev.name, avatarUrl: freshUser.avatarUrl || null }));
          if (freshUser.name) setUserInitial(freshUser.name[0].toUpperCase());
          
          if (userStr) {
            try {
              const parsed = JSON.parse(userStr);
              parsed.role = freshUser.role;
              parsed.avatarUrl = freshUser.avatarUrl || null;
              localStorage.setItem("mf_user", JSON.stringify(parsed));
            } catch (e) {}
          }
        }
      } catch (e) {}
    };
    fetchMe();

    // Inactivity timeout: Auto-logout after 30 minutes of idle time
    let inactivityTimer: NodeJS.Timeout;
    const resetTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        handleLogout();
      }, 30 * 60 * 1000);
    };

    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach(evt => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      clearTimeout(inactivityTimer);
      events.forEach(evt => window.removeEventListener(evt, resetTimer));
    };
  }, [router]);

  function handleLogout() {
    localStorage.removeItem("mf_access_token");
    localStorage.removeItem("mf_refresh_token");
    localStorage.removeItem("mf_user");
    localStorage.removeItem("mf_active_team");
    router.push("/admin/login");
  }

  return (
    <div className="flex flex-col h-screen bg-[#fafafa] font-sans text-gray-900 overflow-hidden">
      {/* Top Full-Width Header */}
      <header className="h-16 shrink-0 flex items-center justify-between px-4 lg:px-6 bg-white border-b border-gray-200 z-50">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden text-gray-600 hover:bg-gray-100 p-2 rounded-md transition-colors"
          >
            <Menu size={20} />
          </button>

          <Link href="/admin" className="flex items-center gap-2.5 font-bold group">
            <img
              src="/qwikmailer-icon.png"
              alt="Qwik Mailer"
              className="w-8 h-8 rounded-lg object-contain shadow-2xs group-hover:scale-105 transition-transform shrink-0"
            />
            <div className="flex items-center gap-1.5 leading-none">
              <span className="text-gray-900 tracking-tight font-bold text-sm hidden sm:block">Qwikmailer</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-gray-900 text-white uppercase tracking-wider hidden sm:inline-block">
                Admin
              </span>
            </div>
          </Link>
        </div>

        <div className="ml-auto flex items-center gap-4">
          <Link href="/dashboard" className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 border border-gray-200 hover:bg-gray-200 transition-colors cursor-pointer">
            <ArrowLeft size={12} className="text-gray-500" />
            <span className="text-xs font-semibold text-gray-600">Back to Dashboard</span>
          </Link>
          <div className="flex items-center gap-2 pl-4 border-l border-gray-200">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-8 h-8 rounded-full object-cover shadow-sm border border-gray-200"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-gray-800 to-black text-white flex items-center justify-center text-sm font-bold shadow-sm">
                {userInitial}
              </div>
            )}
            <span className="text-sm font-medium text-gray-700 hidden sm:block">
              {user.name}
            </span>
          </div>
        </div>
      </header>

      {/* Main Body below header */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Mobile sidebar overlay */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={`fixed inset-y-0 left-0 z-50 bg-white border-r border-gray-200 transform transition-all duration-300 ease-in-out lg:static flex flex-col mt-16 lg:mt-0 overflow-x-hidden shrink-0 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          } ${isCollapsed ? "w-16" : "w-64"}`}
        >
          {/* Mobile header */}
          <div className="h-16 flex items-center px-4 border-b border-gray-100 shrink-0 lg:hidden">
            <Link href="/admin" className="flex items-center gap-2.5 font-bold">
              <img
                src="/qwikmailer-icon.png"
                alt="Qwik Mailer"
                className="w-8 h-8 rounded-lg object-contain shadow-2xs shrink-0"
              />
              <div className="flex items-center gap-1.5 leading-none">
                <span className="text-gray-900 tracking-tight font-bold text-sm">Qwikmailer</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-gray-900 text-white uppercase tracking-wider">
                  Admin
                </span>
              </div>
            </Link>
            <button
              onClick={() => setMobileOpen(false)}
              className="ml-auto text-gray-500 hover:bg-gray-100 p-1.5 rounded-md"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex flex-col h-full overflow-hidden">
            {/* Nav */}
            <div className="p-0 py-4 flex-1 overflow-y-auto overflow-x-hidden">
              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center px-3 py-2 mx-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap overflow-hidden ${
                        isActive
                          ? "bg-gray-100 text-gray-900 shadow-sm"
                          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      }`}
                    >
                      <div className="w-6 shrink-0 flex justify-center mr-3">
                        <span className={isActive ? "text-gray-900" : "text-gray-400"}>
                          {item.icon}
                        </span>
                      </div>
                      <span
                        className={`transition-opacity duration-300 ${
                          isCollapsed ? "opacity-0" : "opacity-100"
                        }`}
                      >
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="py-3 border-t border-gray-100 overflow-x-hidden shrink-0">
              <button
                onClick={handleLogout}
                className="flex w-full items-center px-3 py-2 mx-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors whitespace-nowrap overflow-hidden"
              >
                <div className="w-6 shrink-0 flex justify-center mr-3">
                  <LogOut size={16} />
                </div>
                <span
                  className={`transition-opacity duration-300 ${
                    isCollapsed ? "opacity-0" : "opacity-100"
                  }`}
                >
                  Log out
                </span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-4 lg:p-6 relative bg-[#fafafa] flex flex-col">
          {children}
        </main>
      </div>
    </div>
  );
}
