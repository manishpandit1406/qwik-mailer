"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRightLeft, CheckCircle2, AlertCircle, RefreshCw, ShieldAlert } from "lucide-react";
import { formatIST } from "@/lib/dateUtils";

interface TransferDetails {
  id: string;
  teamId: string;
  projectName: string;
  projectSlug: string;
  fromName?: string | null;
  fromEmail: string;
  toName?: string | null;
  toEmail: string;
  keepPreviousOwnerAsAdmin: boolean;
  status: string;
  expiresAt: string;
  formsCount?: number;
  contactsCount?: number;
  domainsCount?: number;
}

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function TransferAcceptPage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;

  const [transfer, setTransfer] = useState<TransferDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneState, setDoneState] = useState<"accepted" | "declined" | null>(null);
  const [loggedInEmail, setLoggedInEmail] = useState<string | null>(null);
  const [hasJwt, setHasJwt] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const jwt = localStorage.getItem("mf_access_token");
      setHasJwt(Boolean(jwt));
      try {
        const u = JSON.parse(localStorage.getItem("mf_user") || "{}");
        if (u?.email) setLoggedInEmail(String(u.email));
      } catch {}
    }

    if (!token) return;
    fetch(`${API}/v1/teams/transfer/${token}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setTransfer(json.data);
        else setError(json.error || "Transfer request not found or expired.");
      })
      .catch(() => setError("Could not load project transfer details."))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleRespond(action: "accept" | "decline") {
    const jwt = typeof window !== "undefined" ? localStorage.getItem("mf_access_token") : null;
    if (!jwt) {
      router.push(`/login?redirect=/transfer/${token}`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`${API}/v1/teams/transfer/${token}/${action}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${jwt}` },
      });
      const json = await res.json();
      if (json.success) {
        if (action === "accept" && json.data?.teamId) {
          localStorage.setItem("mf_active_team", json.data.teamId);
        }
        setDoneState(action === "accept" ? "accepted" : "declined");
        if (action === "accept") {
          setTimeout(() => router.push("/dashboard/settings"), 1800);
        }
      } else {
        setError(json.error || `Failed to ${action} transfer.`);
      }
    } catch {
      setError("Network error while processing transfer.");
    } finally {
      setSubmitting(false);
    }
  }

  const emailMismatch =
    Boolean(loggedInEmail && transfer?.toEmail) &&
    loggedInEmail!.toLowerCase() !== transfer!.toEmail.toLowerCase();

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#fafafa] text-gray-900">
      <div className="w-full max-w-lg bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
        <div className="flex items-center justify-center gap-2.5 mb-7">
          <img
            src="/qwikmailer-icon.png"
            alt="Qwik Mailer"
            className="w-8 h-8 rounded-lg object-contain shadow-sm"
          />
          <span className="text-xl font-bold tracking-tight text-black">Qwikmailer</span>
        </div>

        {loading && (
          <div className="flex flex-col items-center gap-3 py-10">
            <RefreshCw size={24} className="animate-spin text-indigo-500" />
            <p className="text-sm text-gray-500">Loading project transfer details...</p>
          </div>
        )}

        {!loading && error && !doneState && !transfer && (
          <div className="text-center py-4">
            <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={24} className="text-red-500" />
            </div>
            <h1 className="font-bold text-lg text-gray-900 mb-1">Transfer Unavailable</h1>
            <p className="text-sm text-gray-500 mb-6">{error}</p>
            <Link
              href="/projects"
              className="inline-block w-full bg-black text-white font-semibold py-2.5 px-4 rounded-xl text-sm hover:bg-gray-800 transition-colors"
            >
              Go to Projects
            </Link>
          </div>
        )}

        {doneState === "accepted" && (
          <div className="text-center py-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={26} className="text-emerald-600" />
            </div>
            <h1 className="font-bold text-lg text-gray-900 mb-1">Ownership Transferred</h1>
            <p className="text-sm text-gray-500 mb-4">
              You are now the Owner of <strong>{transfer?.projectName}</strong>. Redirecting to project settings...
            </p>
            <Link
              href="/dashboard/settings"
              className="inline-block bg-black text-white font-semibold py-2.5 px-5 rounded-xl text-sm hover:bg-gray-800 transition-colors"
            >
              Open Project Settings
            </Link>
          </div>
        )}

        {doneState === "declined" && (
          <div className="text-center py-4">
            <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <ArrowRightLeft size={22} className="text-gray-600" />
            </div>
            <h1 className="font-bold text-lg text-gray-900 mb-1">Transfer Declined</h1>
            <p className="text-sm text-gray-500 mb-6">
              You declined ownership of <strong>{transfer?.projectName}</strong>. No changes were made.
            </p>
            <Link
              href="/projects"
              className="inline-block bg-black text-white font-semibold py-2.5 px-5 rounded-xl text-sm hover:bg-gray-800 transition-colors"
            >
              Back to Projects
            </Link>
          </div>
        )}

        {!loading && !doneState && transfer && (
          <>
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4">
                <ArrowRightLeft size={24} className="text-indigo-600" />
              </div>
              <h1 className="text-xl font-bold text-gray-900 mb-1">Project Ownership Transfer</h1>
              <p className="text-sm text-gray-500">
                <strong>{transfer.fromName || transfer.fromEmail}</strong> wants to transfer this project to your account.
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {error}
              </div>
            )}

            {emailMismatch && (
              <div className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
                <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                <div>
                  This transfer was sent to <strong>{transfer.toEmail}</strong>, but you are currently signed in as{" "}
                  <strong>{loggedInEmail}</strong>.{" "}
                  <Link href={`/login?redirect=/transfer/${token}`} className="underline font-semibold">
                    Switch account
                  </Link>
                </div>
              </div>
            )}

            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-2.5 text-sm mb-5">
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Project</span>
                <span className="font-semibold text-gray-900 text-right">{transfer.projectName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Project ID</span>
                <span className="font-mono text-xs text-gray-700 text-right">/{transfer.projectSlug}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Current Owner</span>
                <span className="text-gray-800 text-right">{transfer.fromEmail}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Recipient</span>
                <span className="font-medium text-gray-900 text-right">{transfer.toEmail}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Previous Owner Role</span>
                <span className="text-gray-800 text-right">
                  {transfer.keepPreviousOwnerAsAdmin ? "Stays as Admin" : "Removed"}
                </span>
              </div>
              <div className="flex justify-between gap-4 pt-2 border-t border-gray-200 text-xs text-gray-500">
                <span>Includes</span>
                <span className="text-right">
                  {transfer.formsCount ?? 0} forms · {transfer.contactsCount ?? 0} contacts · {transfer.domainsCount ?? 0} domains
                </span>
              </div>
            </div>

            {!hasJwt ? (
              <Link
                href={`/login?redirect=/transfer/${token}`}
                className="block w-full text-center bg-black text-white font-semibold py-2.5 px-4 rounded-xl text-sm hover:bg-gray-800 transition-colors"
              >
                Sign in as {transfer.toEmail} to Accept
              </Link>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => handleRespond("decline")}
                  disabled={submitting}
                  className="flex-1 py-2.5 px-4 border border-gray-300 bg-white text-gray-700 font-semibold rounded-xl text-sm hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => handleRespond("accept")}
                  disabled={submitting || emailMismatch}
                  className="flex-1 py-2.5 px-4 bg-black text-white font-semibold rounded-xl text-sm hover:bg-gray-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting ? <RefreshCw size={15} className="animate-spin" /> : null}
                  {submitting ? "Transferring..." : "Accept Ownership"}
                </button>
              </div>
            )}

            <p className="text-center text-xs text-gray-400 mt-4">
              Expires on {formatIST(transfer.expiresAt, false)}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
