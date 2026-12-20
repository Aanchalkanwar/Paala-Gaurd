import { Link, createFileRoute } from "@tanstack/react-router";

import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help — Paala Guard" },
      { name: "description", content: "How to read frost risk levels and use Paala Guard." },
      { property: "og:title", content: "Help — Paala Guard" },
      { property: "og:description", content: "How to read frost risk levels and use Paala Guard." },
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
      <h1 className="mt-10 text-4xl font-medium text-forest-deep">Help</h1>
      <p className="mt-4 leading-relaxed text-foreground">Red means high or severe frost risk, orange means moderate and green means low. Open Overview for tonight's risk, AI Advisories for what to do, and Demo Control to run a simulated evening. A Demo badge means the values are samples, not real forecasts.</p>
      <Link to="/" className="mt-8 inline-block font-semibold text-forest underline-offset-4 hover:underline">Back to Paala Guard</Link>
    </main>
  );
}
