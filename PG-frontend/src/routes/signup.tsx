import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AuthLayout } from "@/components/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LANGUAGES, useAuth } from "@/hooks/useAuth";
import { auth } from "@/services/auth";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create an account — Paala Guard" },
      { name: "description", content: "Create a Paala Guard account to receive personalised frost warnings and crop protection advice." },
      { property: "og:title", content: "Create an account — Paala Guard" },
      { property: "og:description", content: "Register your farms and get frost warnings in your preferred language." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SignupPage,
});

function SignupPage() {
  const { signUp, confirmSignUp, language, setLanguage } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"details" | "confirm">("details");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      if (step === "details") {
        const outcome = await signUp(name.trim(), email.trim(), password);
        if (outcome.status === "confirm") {
          setStep("confirm");
          setBusy(false);
          return;
        }
      } else {
        await confirmSignUp(email.trim(), code.trim(), password);
      }
      await navigate({ to: "/dashboard" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-up failed. Please try again.");
      setBusy(false);
    }
  }

  const inputClass = "h-12 rounded-xl bg-card text-base";

  return (
    <AuthLayout
      title={step === "details" ? "Create your account" : "Check your email"}
      subtitle={step === "details" ? "Register to monitor your farms for frost risk." : `Enter the confirmation code we sent to ${email}.`}
    >
      <form onSubmit={submit} className="space-y-5">
        {step === "details" ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" autoComplete="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
              <p className="text-xs text-muted-foreground">At least 8 characters.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="language">Preferred language for alerts</Label>
              <select id="language" value={language} onChange={(e) => setLanguage(e.target.value)} className="h-12 w-full rounded-xl border border-input bg-card px-3 text-base focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none">
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="code">Confirmation code</Label>
            <Input id="code" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} className={inputClass} />
          </div>
        )}
        {error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger-ink">{error}</p>}
        <Button type="submit" disabled={busy} className="h-12 w-full rounded-full text-base">
          {busy && <Loader2 className="animate-spin" />} {step === "details" ? "Create account" : "Confirm and continue"}
        </Button>
        {auth.isDemo && (
          <p className="text-xs text-muted-foreground">Demo sign-up: the account exists only in this browser.</p>
        )}
      </form>
      <p className="mt-8 text-sm text-muted-foreground">
        Already registered?{" "}
        <Link to="/" className="font-semibold text-forest underline-offset-4 hover:underline">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
