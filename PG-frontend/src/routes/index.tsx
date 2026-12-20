import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { AuthLayout } from "@/components/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { auth } from "@/services/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in — Paala Guard" },
      { name: "description", content: "Sign in to Paala Guard to see tonight's frost risk for your farms and the actions to take." },
      { property: "og:title", content: "Sign in — Paala Guard" },
      { property: "og:description", content: "AI-powered frost warnings and crop protection advice for farmers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { user, loading, signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  // Already signed in: go straight to the dashboard.
  useEffect(() => {
    if (!loading && user) void navigate({ to: "/dashboard", replace: true });
  }, [loading, user, navigate]);

  async function submit(e: FormEvent, credentials = { email, password }) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await signIn(credentials.email.trim(), credentials.password);
      await navigate({ to: "/dashboard" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed. Please try again.");
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to see tonight's frost risk for your farms.">
      <form onSubmit={submit} className="space-y-5" noValidate={false}>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-12 rounded-xl bg-card text-base" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" autoComplete="current-password" required minLength={auth.isDemo ? 1 : 8} value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-xl bg-card text-base" />
        </div>
        {error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger-ink">{error}</p>}
        <Button type="submit" disabled={busy} className="h-12 w-full rounded-full text-base">
          {busy && <Loader2 className="animate-spin" />} Sign in
        </Button>
        {auth.isDemo && (
          <>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              className="h-12 w-full rounded-full text-base"
              onClick={(e) => submit(e, { email: "farmer@paalaguard.demo", password: "demo" })}
            >
              Continue as demo farmer
            </Button>
            <p className="text-xs text-muted-foreground">
              Demo sign-in: any email and password work, and nothing is sent anywhere. Real accounts switch on once the Cognito user pool is connected.
            </p>
          </>
        )}
      </form>
      <p className="mt-8 text-sm text-muted-foreground">
        New to Paala Guard?{" "}
        <Link to="/signup" className="font-semibold text-forest underline-offset-4 hover:underline">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
