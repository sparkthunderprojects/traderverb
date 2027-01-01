import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const description = "Find local tradespeople, read moderated reviews and request quotes for plumbing, electrics, building, roofing and more.";
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Traderverb | Find local tradespeople", template: "%s | Traderverb" },
  description,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_GB", images: ["/og.png"] },
  twitter: { card: "summary_large_image" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const bare = (await headers()).get("x-bare") === "1";
  if (bare) return <html lang="en-GB"><body><main id="main">{children}</main></body></html>;
  return (
    <html lang="en-GB">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:p-2">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
