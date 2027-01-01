import data from "../data/menu.json";
import { homeSeo } from "../lib/seo.mjs";
export const metadata = {
  metadataBase: new URL(data.domain),
  title: homeSeo.title,
  description: homeSeo.description,
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  openGraph: {
    type: "website",
    title: homeSeo.title,
    description: homeSeo.description,
    url: "/",
    siteName: "Al Nahda Restaurant",
    images: [
      {
        url: "/assets/hero-source.webp",
        alt: "Al Nahda Restaurant Kerala food",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: homeSeo.title,
    description: homeSeo.description,
    images: ["/assets/hero-source.webp"],
  },
  icons: { icon: "/assets/favicon.svg" },
  verification: {
    google: "Mw7kT6qpsKcCiy6Zmf7FHn1zzfqcTcwEu4zqTeFWyNk",
    other: { "msvalidate.01": "0DD87FC006967BE12571C37AD1A62CBD" },
  },
};
export const viewport = {
  themeColor: "#771e24",
  width: "device-width",
  initialScale: 1,
};
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
