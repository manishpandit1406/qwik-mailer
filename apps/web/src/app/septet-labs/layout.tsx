import type { Metadata } from "next";
import { headers } from "next/headers";
import { SeptetShell } from "@/components/septet/SeptetShell";

export const metadata: Metadata = {
  title: {
    default: "Septet Labs — Architecting the Unseen",
    template: "%s — Septet Labs",
  },
  description:
    "An elite 7-member deep-tech squad building autonomous systems, AI-driven solutions, and zero-to-one startups through relentless execution.",
  icons: {
    icon: [
      { url: "/septet-logo.png", sizes: "32x32", type: "image/png" },
      { url: "/septet-logo.png", sizes: "192x192", type: "image/png" },
      { url: "/septet-logo.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/septet-logo.png",
    apple: "/septet-logo.png",
  },
  keywords: [
    "Septet Labs",
    "Deep Tech",
    "AI Research",
    "Autonomous Systems",
    "Zero-to-One",
    "AI Startup Lab",
    "High Performance Compute",
  ],
  openGraph: {
    title: "Septet Labs — Architecting the Unseen",
    description:
      "An elite 7-member deep-tech squad building autonomous systems, AI-driven solutions, and zero-to-one startups through relentless execution.",
    images: ["/septet-logo.png"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Septet Labs — Architecting the Unseen",
    description:
      "An elite 7-member deep-tech squad building autonomous systems, AI-driven solutions, and zero-to-one startups.",
    images: ["/septet-logo.png"],
  },
};

export default async function SeptetLabsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const hdrs = await headers();
  const host = (hdrs.get("x-forwarded-host") || hdrs.get("host") || "").split(":")[0].toLowerCase();
  const isSeptetHost =
    host === "septetlabs.in" ||
    host === "www.septetlabs.in" ||
    host === "septet.qwikmailer.in" ||
    host.startsWith("septet.localhost");

  const basePath = isSeptetHost ? "" : "/septet-labs";

  return <SeptetShell basePath={basePath}>{children}</SeptetShell>;
}
