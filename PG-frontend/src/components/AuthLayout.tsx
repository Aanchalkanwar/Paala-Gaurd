import { BellRing, ShieldCheck, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import fieldImg from "@/assets/auth-field.jpg";
import { DemoBadge } from "@/components/common";
import { Logo } from "@/components/Logo";
import { auth } from "@/services/auth";

const POINTS = [
  { icon: BellRing, text: "Personalised frost warnings for every field" },
  { icon: Sparkles, text: "Clear reasons and crop-specific advice" },
  { icon: ShieldCheck, text: "Learns from each morning's farmer feedback" },
];

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          {auth.isDemo && <DemoBadge label="Demo sign-in" />}
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <p className="eyebrow text-leaf">Predict early. Protect crops. Reduce losses.</p>
          <h1 className="mt-2 text-4xl font-medium text-forest-deep sm:text-5xl">{title}</h1>
          <p className="mt-3 text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
        <p className="text-xs text-muted-foreground">Empowering farmers through intelligent frost protection.</p>
      </div>
      <div className="relative hidden lg:block">
        <img src={fieldImg} alt="Frost on a potato field at dawn" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-cream">
          <p className="font-display text-4xl leading-tight font-medium">Know tonight's frost risk before the sun goes down.</p>
          <ul className="mt-6 space-y-3">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-cream/90">
                <span className="grid size-8 place-items-center rounded-full bg-cream/15"><Icon className="size-4" aria-hidden /></span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
