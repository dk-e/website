import type { Metadata } from "next";
import BackLink from "../components/back-link";

export const metadata: Metadata = { title: "Page Not Found" };

export default function NotFound() {
  return (
    <section className="space-y-4">
      <BackLink href="/" />
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">404</h1>
      <p className="text-zinc-600 dark:text-zinc-400">This page does not exist.</p>
    </section>
  );
}
