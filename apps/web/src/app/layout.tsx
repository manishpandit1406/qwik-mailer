import type { Metadata } from "next";
import "./globals.css";
import { FetchInterceptor } from "../components/FetchInterceptor";
import { CookieBanner } from "../components/CookieBanner";
export const metadata: Metadata = {
  metadataBase: new URL('https://qwikmailer.in'),
  title: {
    default: "Qwik Mailer — Transactional Email API, SMTP Relay & Inbound Routing",
    template: "%s | Qwik Mailer",
  },
  description:
    "Reliable transactional email infrastructure for developers and SaaS applications. Send OTPs, password resets, billing receipts, system alerts, and process inbound emails over authenticated SMTP and REST API.",
  keywords: [
    "transactional email API",
    "SMTP relay",
    "inbound email parsing",
    "OTP email delivery",
    "SPF DKIM DMARC",
    "email webhooks",
    "developer email API"
  ],
  authors: [{ name: "Qwik Mailer Team" }],
  creator: "Qwik Mailer",
  publisher: "Qwik Mailer",
  openGraph: {
    title: "Qwik Mailer — Transactional Email API, SMTP Relay & Inbound Routing",
    description:
      "Developer-first transactional email delivery and inbound routing platform with enforced SPF, DKIM, DMARC, and automated bounce protection.",
    url: 'https://qwikmailer.in',
    siteName: 'Qwik Mailer',
    images: [
      {
        url: '/og-image.png', // Assuming you will add an og-image later
        width: 1200,
        height: 630,
        alt: 'Qwik Mailer Dashboard',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Qwik Mailer — Transactional Email API & SMTP Relay',
    description: 'Reliable outbound transactional email delivery and inbound SMTP/webhook routing for modern applications.',
    images: ['/og-image.png'], // Assuming you will add an og-image later
  },
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/qwikmailer-icon.png', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png' },
    ],
  },
  robots: { 
    index: true, 
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    }
  },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="light">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body className="antialiased">
        <FetchInterceptor />
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
