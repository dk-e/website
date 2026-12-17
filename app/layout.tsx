import type { Metadata, Viewport } from "next";
import { ViewTransition } from "react";
import { Schibsted_Grotesk } from "next/font/google";
import Footer from "../components/footer";
import Snowfall from "../components/snowfall";
import "./globals.css";

// One variable font for everything; code uses the system mono.
const sans = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-schibsted",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://dann.my"),
  title: { default: "Dan Keenan", template: "%s | Dan Keenan" },
  description: "Cyber security student.",
  alternates: { types: { "application/rss+xml": [{ url: "/rss.xml", title: "Dan Keenan" }] } },
  openGraph: {
    siteName: "Dan Keenan",
    locale: "en_GB",
    type: "website",
  },
  twitter: { card: "summary", creator: "@lootings" },
};

// Dark only: tints the browser's own toolbars to match.
export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark ${sans.variable} bg-zinc-50 font-sans text-zinc-900 dark:bg-black dark:text-zinc-100`}
    >
      {/* 8.5rem = mt-10 + mb-24 */}
      <body className="mx-4 mb-24 mt-10 flex min-h-[calc(100dvh-8.5rem)] max-w-3xl flex-col antialiased lg:mx-auto">
        <main className="mt-6 flex min-w-0 flex-auto flex-col px-2 md:px-0">
          <ViewTransition>{children}</ViewTransition>
          <Footer />
        </main>
        {/* only on the home page, and only at Christmas: December to Twelfth Night */}
        <Snowfall />
      </body>
    </html>
  );
}
