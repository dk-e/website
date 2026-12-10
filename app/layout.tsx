import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Serif } from "next/font/google";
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

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://dann.my"),
  title: { default: "Dan Keenan", template: "%s | Dan Keenan" },
  description: "Cyber security student.",
  openGraph: {
    siteName: "Dan Keenan",
    locale: "en_GB",
    type: "website",
  },
  twitter: { card: "summary", creator: "@lootings" },
};

// Dark only: tints the browser's own toolbars to match.
export const viewport: Viewport = { themeColor: "#09090b", colorScheme: "dark" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ViewTransitions>
      <html
        lang="en"
        className={`dark ${sans.variable} ${serif.variable} ${mono.variable} bg-zinc-50 font-sans text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100`}
      >
        {/* 8.5rem = mt-10 + mb-24 */}
        <body className="mx-4 mb-24 mt-10 flex min-h-[calc(100dvh-8.5rem)] max-w-3xl flex-col antialiased lg:mx-auto">
          <main className="mt-6 flex min-w-0 flex-auto flex-col px-2 md:px-0">
            {children}
            <Footer />
          </main>
        </body>
      </html>
    </ViewTransitions>
  );
}
