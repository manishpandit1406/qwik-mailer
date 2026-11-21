import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const rawHost = request.headers.get("host") ?? "";
  const host = rawHost.split(":")[0].toLowerCase();

  // Match forms.qwikmailer.in in production, or forms.localhost in dev
  const isFormsSubdomain =
    host === "forms.qwikmailer.in" ||
    host.startsWith("forms.localhost");

  if (isFormsSubdomain) {
    const { pathname } = request.nextUrl;

    // Only rewrite the root to the forms landing page.
    // /f/[id] and all other paths work as-is on the same Next.js app.
    if (pathname === "/") {
      const url = request.nextUrl.clone();
      url.pathname = "/forms-landing";
      return NextResponse.rewrite(url);
    }

    // Rewrite /dashboard to /forms-dashboard for the standalone forms dashboard
    if (pathname.startsWith("/dashboard")) {
      const url = request.nextUrl.clone();
      url.pathname = pathname.replace(/^\/dashboard/, "/forms-dashboard");
      return NextResponse.rewrite(url);
    }

    if (pathname === "/login") {
      const url = request.nextUrl.clone();
      url.pathname = "/forms-login";
      return NextResponse.rewrite(url);
    }

    if (pathname === "/register") {
      const url = request.nextUrl.clone();
      url.pathname = "/forms-register";
      return NextResponse.rewrite(url);
    }
  }

  const isInboxSubdomain =
    host === "inbox.qwikmailer.in" ||
    host.startsWith("inbox.localhost");

  if (isInboxSubdomain) {
    const { pathname } = request.nextUrl;

    if (pathname === "/") {
      const url = request.nextUrl.clone();
      url.pathname = "/inbox-landing";
      return NextResponse.rewrite(url);
    }

    if (pathname.startsWith("/dashboard")) {
      const url = request.nextUrl.clone();
      url.pathname = pathname.replace(/^\/dashboard/, "/inbox-dashboard");
      return NextResponse.rewrite(url);
    }

    if (pathname === "/login") {
      const url = request.nextUrl.clone();
      url.pathname = "/inbox-login";
      return NextResponse.rewrite(url);
    }

    if (pathname === "/register") {
      const url = request.nextUrl.clone();
      url.pathname = "/inbox-register";
      return NextResponse.rewrite(url);
    }
  }

  // Admin Subdomain: admin.qwikmailer.in or admin.localhost
  const isAdminSubdomain =
    host === "admin.qwikmailer.in" ||
    host.startsWith("admin.localhost");

  if (isAdminSubdomain) {
    const { pathname } = request.nextUrl;

    // Root URL -> rewrite to admin overview
    if (pathname === "/" || pathname === "") {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      return NextResponse.rewrite(url);
    }

    // Direct /login -> /admin/login
    if (pathname === "/login") {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      return NextResponse.rewrite(url);
    }

    // Short URLs (/users, /domains, /suppression, /support) -> /admin/*
    const adminShortPaths = ["/users", "/domains", "/suppression", "/support"];
    if (adminShortPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
      const url = request.nextUrl.clone();
      url.pathname = `/admin${pathname}`;
      return NextResponse.rewrite(url);
    }

    return NextResponse.next();
  }

  // Security: Redirect any direct access to /admin on public domains to admin.qwikmailer.in
  if (!isAdminSubdomain && (request.nextUrl.pathname === "/admin" || request.nextUrl.pathname.startsWith("/admin/"))) {
    if (host.includes("qwikmailer.in")) {
      const redirectUrl = new URL(request.nextUrl.pathname, "https://admin.qwikmailer.in");
      redirectUrl.search = request.nextUrl.search;
      return NextResponse.redirect(redirectUrl);
    }
  }

  // Apply subdomain -> routes to the Internship Application form with clean named slug in URL
  const isApplySubdomain =
    host === "apply.septetlabs.in" ||
    host.startsWith("apply.localhost");

  if (isApplySubdomain) {
    const { pathname } = request.nextUrl;
    const formSlug = "septet-labs-remote-internship-application";
    const formId = "ab27b2af-2811-4ad1-8c62-1aaa1523d27c";

    const interviewSlug = "septet-labs-schedule-your-internship-interview";
    const interviewId = "0d4ed8cc-5995-46c7-a2d6-2ce73f97899f";

    // Route interview scheduling URLs
    if (
      pathname === "/interview" ||
      pathname === "/schedule-interview" ||
      pathname.includes(interviewSlug) ||
      pathname.includes(interviewId)
    ) {
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = `/f/${interviewSlug}/${interviewId}`;
      return NextResponse.rewrite(rewriteUrl);
    }

    // 1. If visiting root "/" -> redirect so the browser address bar shows "/septet-labs-remote-internship-application"
    if (pathname === "/" || pathname === "") {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = `/${formSlug}`;
      return NextResponse.redirect(redirectUrl);
    }

    // 2. Rewrite named path or any form path internally to the hosted form page
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = `/f/${formSlug}/${formId}`;
    return NextResponse.rewrite(rewriteUrl);
  }

  // Septet Labs main website -> routes to /septet-labs
  const isSeptetLabs =
    host === "septetlabs.in" ||
    host === "www.septetlabs.in" ||
    host === "septet.qwikmailer.in" ||
    host.startsWith("septet.localhost");

  if (isSeptetLabs) {
    const { pathname } = request.nextUrl;
    const interviewSlug = "septet-labs-schedule-your-internship-interview";
    const interviewId = "0d4ed8cc-5995-46c7-a2d6-2ce73f97899f";

    if (
      pathname === "/interview" ||
      pathname === "/schedule-interview" ||
      pathname.includes(interviewSlug) ||
      pathname.includes(interviewId)
    ) {
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = `/f/${interviewSlug}/${interviewId}`;
      return NextResponse.rewrite(rewriteUrl);
    }

    if (pathname === "/" || pathname === "") {
      const url = request.nextUrl.clone();
      url.pathname = "/septet-labs";
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static  (static files)
     * - _next/image   (image optimisation)
     * - favicon.ico
     * - public folder assets
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
