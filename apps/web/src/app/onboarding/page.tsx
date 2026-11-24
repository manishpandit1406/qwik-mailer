"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Mail, ArrowLeft, ArrowRight, Building, Globe, Phone, Briefcase, MapPin, CheckCircle2, ChevronRight, AlertCircle, RefreshCw } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userName, setUserName] = useState("");
  
  // Step 1 & 2: Profile & Address
  const [form, setForm] = useState({
    companyName: "",
    websiteUrl: "",
    countryCode: "+91",
    phoneNumber: "",
    useCase: "transactional",
    companyAddress: "",
    companyAddress2: "",
    city: "",
    state: "",
    zipCode: "",
    country: "",
  });

  // Step 3: Domain Setup
  const [domainStrategy, setDomainStrategy] = useState<"custom" | "shared" | "">("");
  const [customDomain, setCustomDomain] = useState("");
  const [sharedPrefix, setSharedPrefix] = useState("");
  const [sharedDisplayName, setSharedDisplayName] = useState("");
  const [sharedReplyTo, setSharedReplyTo] = useState("");
  const [sharedNickname, setSharedNickname] = useState("");
  const [isAwaitingOtp, setIsAwaitingOtp] = useState(false);
  const [sharedOtp, setSharedOtp] = useState("");
  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  useEffect(() => {
    const token = localStorage.getItem("mf_access_token");
    if (!token) {
      router.push("/login");
      return;
    }
    const userStr = localStorage.getItem("mf_user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        if (user.onboardingCompleted) {
          router.push("/dashboard");
        }
        if (user.email) {
          setUserEmail(user.email);
          setSharedReplyTo(user.email); // Default replyTo to registered email
        }
        if (user.name) {
          setUserName(user.name);
        }
      } catch (e) {}
    }
  }, [router]);

  function getEffectiveCompanyName() {
    if (form.companyName.trim()) return form.companyName.trim();
    if (userName.trim()) return `${userName.trim()}'s Project`;
    return "My Project";
  }

  // Sync prefix and display name with company or project name
  useEffect(() => {
    const effective = form.companyName.trim() || (userName.trim() ? `${userName.trim()}'s Project` : "");
    if (effective && !sharedPrefix && !sharedDisplayName) {
      setSharedPrefix(effective.toLowerCase().replace(/[^a-z0-9-]/g, ''));
      setSharedDisplayName(effective);
    }
  }, [form.companyName, userName]);

  function handleStep1Submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.companyName.trim()) {
      const defaultName = getEffectiveCompanyName();
      setForm((prev) => ({ ...prev, companyName: defaultName }));
    }
    setStep(2);
  }

  async function handleStep2Submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("mf_access_token");
      const effectiveCompany = getEffectiveCompanyName();
      const res = await fetch(`${API}/v1/auth/onboarding`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          companyName: effectiveCompany,
          websiteUrl: form.websiteUrl 
            ? (form.websiteUrl.startsWith('http') ? form.websiteUrl : `https://${form.websiteUrl}`) 
            : "",
          phoneNumber: `${form.countryCode} ${form.phoneNumber}`,
          useCase: form.useCase,
          companyAddress: form.companyAddress,
          companyAddress2: form.companyAddress2,
          city: form.city,
          state: form.state,
          zipCode: form.zipCode,
          country: form.country,
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      // Update local storage
      const userStr = localStorage.getItem("mf_user");
      if (userStr) {
        const user = JSON.parse(userStr);
        user.onboardingCompleted = true;
        localStorage.setItem("mf_user", JSON.stringify(user));
      }

      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleStep3Submit(e: React.FormEvent) {
    e.preventDefault();
    if (!domainStrategy) {
      setError("Please select a domain strategy to continue.");
      return;
    }

    setLoading(true);
    setError("");
    setMsg(null);
    const token = localStorage.getItem("mf_access_token");

    try {
      if (domainStrategy === "custom") {
        if (!customDomain) throw new Error("Please enter your domain name.");
        const res = await fetch(`${API}/v1/domains`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ domain: customDomain.trim() })
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.error);
        const urlParams = new URLSearchParams(window.location.search);
        const redirect = urlParams.get('redirect') || "/projects";
        if (redirect.startsWith("http")) {
          window.location.href = redirect;
        } else {
          router.push(redirect);
        }
      } else if (domainStrategy === "shared") {
        // Skip sender identity setup — user will create senders inside their project
        const urlParams = new URLSearchParams(window.location.search);
        const redirect = urlParams.get('redirect') || "/projects";
        if (redirect.startsWith("http")) {
          window.location.href = redirect;
        } else {
          router.push(redirect);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to setup domain.");
    } finally {
      setLoading(false);
    }
  }

  function handleSkip() {
    const urlParams = new URLSearchParams(window.location.search);
    const redirect = urlParams.get('redirect') || "/dashboard";
    if (redirect.startsWith("http")) {
      window.location.href = redirect;
    } else {
      router.push(redirect);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6 font-sans selection:bg-blue-500/30 text-gray-900">
      <div className="w-full max-w-[600px] animate-fade-in py-12">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2.5 font-bold text-xl mb-6">
            <img
              src="/qwikmailer-icon.png"
              alt="Qwik Mailer"
              className="w-8 h-8 rounded-lg object-contain shadow-sm"
            />
            <span className="text-gray-900 tracking-tight font-semibold">Qwikmailer</span>
          </div>
          
          <div className="flex items-center justify-center gap-3 mb-6 text-sm font-medium">
            <div className={`flex items-center gap-2 ${step >= 1 ? 'text-black' : 'text-gray-400'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step >= 1 ? 'bg-black text-white' : 'bg-gray-200 text-gray-500'}`}>1</div>
              Profile
            </div>
            <div className={`w-8 h-px ${step >= 2 ? 'bg-black' : 'bg-gray-200'}`}></div>
            <div className={`flex items-center gap-2 ${step >= 2 ? 'text-black' : 'text-gray-400'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step >= 2 ? 'bg-black text-white' : 'bg-gray-200 text-gray-500'}`}>2</div>
              Address
            </div>
            <div className={`w-8 h-px ${step >= 3 ? 'bg-black' : 'bg-gray-200'}`}></div>
            <div className={`flex items-center gap-2 ${step >= 3 ? 'text-black' : 'text-gray-400'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step >= 3 ? 'bg-black text-white' : 'bg-gray-200 text-gray-500'}`}>3</div>
              Domain
            </div>
          </div>

          <h1 className="text-2xl font-bold mb-2 text-gray-900 tracking-tight">
            {step === 1 ? "Welcome to Qwik Mailer" : step === 2 ? "Your Mailing Address" : "Set up your Sending Domain"}
          </h1>
          <p className="text-sm text-gray-500">
            {step === 1 ? "Let's get your account set up." : step === 2 ? "We need a few details for CAN-SPAM compliance and billing." : "Choose how you want to send emails."}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-xl">
          {error && (
            <div className="mb-6 px-4 py-3 rounded-lg text-sm bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-2">
              <AlertCircle size={16} /> {error}
            </div>
          )}
          {msg && (
            <div className="mb-6 px-4 py-3 rounded-lg text-sm bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center gap-2">
              <CheckCircle2 size={16} /> {msg.text}
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleStep1Submit} className="space-y-6">
              <div className="space-y-5">
                <h3 className="font-semibold text-base border-b border-gray-200 pb-2 text-gray-900">Company & Project Details</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Building size={14} /> Company or Project Name
                      </span>
                      <span className="text-xs text-gray-400 font-normal">Optional</span>
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm text-gray-900 placeholder:text-gray-400"
                      placeholder={userName ? `${userName}'s Project or Acme Corp` : "Acme Corp or My Project"}
                      value={form.companyName}
                      onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    />
                    <p className="text-[11px] text-gray-400 mt-1">
                      Leave blank to use "{userName ? `${userName}'s Project` : 'My Project'}"
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-2">
                      <Globe size={14} /> Website URL
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm text-gray-900 placeholder:text-gray-500"
                      placeholder="acme.com"
                      value={form.websiteUrl}
                      onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-2">
                      <Phone size={14} /> Phone Number *
                    </label>
                    <div className="flex gap-2">
                      <select
                        className="w-[90px] px-2 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm text-gray-900"
                        value={form.countryCode}
                        onChange={(e) => setForm({ ...form, countryCode: e.target.value })}
                      >
                        <option value="+1">🇺🇸 +1</option>
                        <option value="+91">🇮🇳 +91</option>
                        <option value="+44">🇬🇧 +44</option>
                        <option value="+61">🇦🇺 +61</option>
                      </select>
                      <input
                        type="tel" required
                        className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm text-gray-900 placeholder:text-gray-500"
                        placeholder="99999 00000"
                        value={form.phoneNumber}
                        onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-2">
                      <Briefcase size={14} /> Primary Use Case *
                    </label>
                    <select
                      required
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm text-gray-900"
                      value={form.useCase}
                      onChange={(e) => setForm({ ...form, useCase: e.target.value })}
                    >
                      <option value="transactional">Transactional Emails</option>
                      <option value="marketing">Marketing & Newsletters</option>
                      <option value="cold_outreach">Cold Email Outreach</option>
                      <option value="testing">Personal Project</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-md shadow-sm text-sm font-medium text-white bg-black hover:bg-gray-800 transition-colors focus:outline-none"
                >
                  Continue to Address <ArrowRight size={16} />
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleStep2Submit} className="space-y-6">
              <div className="space-y-5">
                <h3 className="font-semibold text-base border-b border-gray-200 pb-2 text-gray-900 flex items-center gap-2">
                  <MapPin size={16} className="text-gray-500" /> Address & Billing
                </h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Address Line 1 *</label>
                    <input
                      type="text" required
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm text-gray-900 placeholder:text-gray-500"
                      placeholder="123 Main St"
                      value={form.companyAddress}
                      onChange={(e) => setForm({ ...form, companyAddress: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Address Line 2 <span className="text-gray-500 font-normal">(Optional)</span></label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm text-gray-900 placeholder:text-gray-500"
                      placeholder="Suite / Apt"
                      value={form.companyAddress2}
                      onChange={(e) => setForm({ ...form, companyAddress2: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">City *</label>
                      <input
                        type="text" required
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm text-gray-900 placeholder:text-gray-500"
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">State/Province *</label>
                      <input
                        type="text" required
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm text-gray-900 placeholder:text-gray-500"
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">ZIP Code *</label>
                      <input
                        type="text" required
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm text-gray-900 placeholder:text-gray-500"
                        value={form.zipCode}
                        onChange={(e) => setForm({ ...form, zipCode: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Country *</label>
                      <input
                        type="text" required
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm text-gray-900 placeholder:text-gray-500"
                        placeholder="United States"
                        value={form.country}
                        onChange={(e) => setForm({ ...form, country: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

              <div className="pt-5 border-t border-gray-200 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg shadow-2xs hover:bg-gray-50 hover:text-gray-900 transition-all shrink-0"
                >
                  <ArrowLeft size={15} /> Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-6 rounded-lg shadow-sm text-sm font-semibold text-white bg-gray-900 hover:bg-black transition-all focus:outline-none disabled:opacity-50 whitespace-nowrap"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>Continue to Domain Setup <ArrowRight size={16} /></>
                  )}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleStep3Submit} className="space-y-6">
              {!isAwaitingOtp && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div 
                      onClick={() => setDomainStrategy("custom")}
                      className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${domainStrategy === 'custom' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300 bg-white'}`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-bold text-gray-900">Custom Domain</h3>
                        {domainStrategy === 'custom' && <CheckCircle2 size={18} className="text-blue-500" />}
                      </div>
                      <p className="text-xs text-gray-500">I have my own domain name (e.g. acme.com) and access to its DNS settings.</p>
                    </div>

                    <div 
                      onClick={() => setDomainStrategy("shared")}
                      className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${domainStrategy === 'shared' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300 bg-white'}`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-bold text-gray-900">Shared Domain</h3>
                        {domainStrategy === 'shared' && <CheckCircle2 size={18} className="text-blue-500" />}
                      </div>
                      <p className="text-xs text-gray-500">I don't have a domain. Use the Qwik Mailer shared domain to start sending immediately.</p>
                    </div>
                  </div>
              )}

              {domainStrategy === "custom" && (
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 animate-fade-in">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Enter your Domain Name</label>
                  <div className="flex items-center border border-gray-300 rounded-md overflow-hidden bg-white shadow-sm focus-within:ring-1 focus-within:ring-black focus-within:border-black">
                    <div className="px-3 bg-gray-50 text-gray-500 border-r border-gray-300 text-sm">@</div>
                    <input
                      type="text" required
                      className="w-full px-3 py-2 focus:outline-none sm:text-sm text-gray-900 placeholder:text-gray-500"
                      placeholder="yourcompany.com"
                      value={customDomain}
                      onChange={(e) => setCustomDomain(e.target.value)}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">You will need to add DNS records to verify ownership.</p>
                </div>
              )}

              {/* Shared domain: no extra fields — user sets up sender inside their project */}
              {domainStrategy === "shared" && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800 animate-fade-in">
                  <p className="font-medium mb-1">✅ You're all set!</p>
                  <p className="text-blue-700">You can create your sender identity from inside your project after setup.</p>
                </div>
              )}

              <div className="pt-5 border-t border-gray-200 flex items-center justify-between gap-3">
                {!isAwaitingOtp ? (
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg shadow-2xs hover:bg-gray-50 hover:text-gray-900 transition-all shrink-0"
                  >
                    <ArrowLeft size={15} /> Back
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleSkip}
                    className="px-4 py-2.5 text-sm font-medium text-gray-500 hover:text-gray-900 hover:bg-gray-100/70 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Skip for now
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !domainStrategy}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-black transition-all disabled:opacity-40 shadow-sm whitespace-nowrap"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-gray-300 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>{domainStrategy === "shared" ? "Continue to Projects" : "Complete Setup"}</span>
                        <ArrowRight size={15} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
