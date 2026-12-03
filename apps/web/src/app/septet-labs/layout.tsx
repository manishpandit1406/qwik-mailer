import type { Metadata } from "next";
import { headers } from "next/headers";
import { SeptetShell } from "@/components/septet/SeptetShell";

export const metadata: Metadata = {
  title: {
    default: "Septet Labs — Architecting the Unseen",
    template: "%s — Septet Labs",
  },
  description:
    "Septet Labs is a deep-tech research and zero-to-one venture lab building autonomous systems, applied AI solutions, and developer-first startups.",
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
    "Zero-to-One Startups",
    "Venture Lab",
    "Qwik Mailer",
    "QwikForms",
  ],
  openGraph: {
    title: "Septet Labs — Architecting the Unseen",
    description:
      "A deep-tech research and zero-to-one venture lab building autonomous systems, applied AI solutions, and software startups.",
    url: "https://septetlabs.in",
    siteName: "Septet Labs",
    images: ["/septet-logo.png"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Septet Labs — Architecting the Unseen",
    description:
      "A deep-tech research and zero-to-one venture lab building autonomous systems, applied AI solutions, and software startups.",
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
