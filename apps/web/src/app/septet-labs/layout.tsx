import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    absolute: "Septet Labs — Cloud Developer Infrastructure & Applied AI Studio",
  },
  description:
    "Septet Labs is a technology startup building production cloud developer infrastructure (Qwik Mailer, QwikForms), transactional messaging APIs, and applied AI systems on AWS.",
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
    "Qwik Mailer",
    "QwikForms",
    "Cloud Infrastructure",
    "Transactional Email API",
    "Applied AI",
    "Developer Tools",
    "SaaS Startup",
  ],
  openGraph: {
    title: "Septet Labs — Cloud Developer Infrastructure & Applied AI Studio",
    description:
      "Building production cloud developer infrastructure, transactional messaging platforms, and applied AI systems.",
    url: "https://septetlabs.in",
    siteName: "Septet Labs",
    images: ["/septet-logo.png"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Septet Labs — Cloud Developer Infrastructure & Applied AI Studio",
    description:
      "Building production cloud developer infrastructure, transactional messaging platforms, and applied AI systems.",
    images: ["/septet-logo.png"],
  },
};

export default function SeptetLabsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
