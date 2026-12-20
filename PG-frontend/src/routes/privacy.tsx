import { Link, createFileRoute } from "@tanstack/react-router";

import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — Paala Guard" },
      { name: "description", content: "How Paala Guard handles farmer and farm data." },
      { property: "og:title", content: "Privacy — Paala Guard" },
      { property: "og:description", content: "How Paala Guard handles farmer and farm data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <main className="mx-auto min-h-screen max-w-2xl px-5 py-10">
      <Link to="/" aria-label="Paala Guard home"><Logo /></Link>
      <h1 className="mt-10 text-4xl font-medium text-forest-deep">Privacy</h1>
      <p className="mt-4 leading-relaxed text-foreground">In demo mode, everything stays in this browser and nothing is sent to a server. When connected to the live service, farm details and feedback are stored by the team's backend only to produce frost warnings and advisories.</p>
      <Link to="/" className="mt-8 inline-block font-semibold text-forest underline-offset-4 hover:underline">Back to Paala Guard</Link>
    </main>
  );
}
