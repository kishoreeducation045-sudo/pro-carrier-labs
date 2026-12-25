import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0f1e" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.procareerlab.in"),
  title: "ProCareerLabs | AI-Powered Education Platform",
  description:
    "Learn AI, LinkedIn Growth, and Career Skills with Neeraj Kumar. Join 12,000+ professionals who have transformed their careers with ProCareerLabs.",
  keywords: ["AI Masterclass", "LinkedIn growth", "career coaching", "Neeraj Kumar", "ProCareerLabs"],
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [{ url: "/favicon.jpg", type: "image/jpeg" }],
    shortcut: "/favicon.jpg",
    apple: "/favicon.jpg",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "ProCareerLabs | AI-Powered Education Platform",
    description: "Learn AI, LinkedIn Growth, and Career Skills with Neeraj Kumar.",
    url: "https://www.procareerlab.in",
    siteName: "ProCareerLabs",
    type: "website",
    images: [
      {
        url: "/logo.jpeg",
        width: 512,
        height: 512,
        alt: "ProCareerLabs Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ProCareerLabs | AI-Powered Education Platform",
    description: "Learn AI, LinkedIn Growth, and Career Skills with Neeraj Kumar.",
    images: ["/logo.jpeg"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "ProCareerLabs",
      url: "https://www.procareerlab.in",
      logo: "https://www.procareerlab.in/logo.jpeg",
      email: "procareerlab@gmail.com",
      description:
        "AI-powered education platform helping working professionals in India master AI tools, LinkedIn growth, and career skills.",
    },
    {
      "@type": "WebSite",
      name: "ProCareerLabs",
      url: "https://www.procareerlab.in",
    },
  ],
};

const themeInitScript = `
(function(){
  try {
    var saved = localStorage.getItem('pcl-theme');
    var theme = (saved === 'light' || saved === 'dark') ? saved : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className={plusJakarta.className}>
        <ThemeProvider>{children}</ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
