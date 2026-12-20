import { Link, createFileRoute } from "@tanstack/react-router";

import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Paala Guard" },
      { name: "description", content: "How to reach the Paala Guard team." },
      { property: "og:title", content: "Contact — Paala Guard" },
      { property: "og:description", content: "How to reach the Paala Guard team." },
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
      <h1 className="mt-10 text-4xl font-medium text-forest-deep">Contact</h1>
      <p className="mt-4 leading-relaxed text-foreground">Paala Guard is a hackathon project. To reach the team, write to team@paalaguard.example.</p>
      <Link to="/" className="mt-8 inline-block font-semibold text-forest underline-offset-4 hover:underline">Back to Paala Guard</Link>
    </main>
  );
}
