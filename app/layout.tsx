import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Serif } from "next/font/google";
import { ViewTransitions } from "next-view-transitions";
import Footer from "../components/footer";
import "./globals.css";

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
});

const serif = IBM_Plex_Serif({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-plex-serif",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://dann.my"),
  title: { default: "Dan", template: "%s | Dan" },
  description: "Cyber security student.",
  openGraph: {
    siteName: "Dan",
    locale: "en_GB",
    type: "website",
  },
  twitter: { card: "summary", creator: "@lootings" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransitions>
      <html
        lang="en"
        className={`${sans.variable} ${serif.variable} bg-zinc-50 font-sans text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100`}
      >
        {/* min-height subtracts the body's own mt-10 + mb-24 so the footer sits
            at the bottom of short pages without adding a scrollbar. */}
        <body className="mx-4 mb-24 mt-10 flex min-h-[calc(100dvh-8.5rem)] max-w-2xl flex-col antialiased lg:mx-auto">
          <main className="mt-6 flex min-w-0 flex-auto flex-col px-2 md:px-0">
            {children}
            <Footer />
          </main>
        </body>
      </html>
    </ViewTransitions>
  );
}
