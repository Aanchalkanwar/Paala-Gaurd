import { Link, createFileRoute } from "@tanstack/react-router";

import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Paala Guard" },
      { name: "description", content: "What Paala Guard is and how it protects crops from frost." },
      { property: "og:title", content: "About — Paala Guard" },
      { property: "og:description", content: "What Paala Guard is and how it protects crops from frost." },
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
      <h1 className="mt-10 text-4xl font-medium text-forest-deep">About</h1>
      <p className="mt-4 leading-relaxed text-foreground">Paala Guard is an AI-powered frost warning and crop protection system. Each evening it assesses frost risk for every registered farm, explains the reasons, and sends farmers a crop-specific advisory with a voice alert. Each morning it learns from the farmer's feedback.</p>
      <Link to="/" className="mt-8 inline-block font-semibold text-forest underline-offset-4 hover:underline">Back to Paala Guard</Link>
    </main>
  );
}
