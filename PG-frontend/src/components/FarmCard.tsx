import type { KeyboardEvent } from "react";
import { Layers, MapPin, Sprout, ThermometerSnowflake } from "lucide-react";

import potatoImg from "@/assets/crop-potato.jpg";
import wheatImg from "@/assets/crop-wheat.jpg";
import bannerImg from "@/assets/farm-banner.jpg";
import { RiskBadge, StatusPill } from "@/components/common";
import { cn } from "@/lib/utils";
import type { Farm } from "@/types";

export function cropImage(crop: string) {
  if (/potato/i.test(crop)) return potatoImg;
  if (/wheat/i.test(crop)) return wheatImg;
  return bannerImg;
}

export function FarmCard({ farm, selected, onSelect }: { farm: Farm; selected?: boolean; onSelect?: () => void }) {
  const p = farm.prediction;
  return (
    <article
      className={cn(
        "surface surface-hover flex flex-col overflow-hidden",
        selected && "ring-2 ring-leaf",
        onSelect && "cursor-pointer",
      )}
      {...(onSelect
        ? {
            onClick: onSelect,
            role: "button",
            tabIndex: 0,
            onKeyDown: (e: KeyboardEvent) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect();
              }
            },
          }
        : {})}
    >
      <div className="relative aspect-[16/9] overflow-hidden">
        <img src={cropImage(farm.crop)} alt={`${farm.crop} crop at ${farm.name}`} loading="lazy" className="size-full object-cover" />
        <div className="absolute top-3 left-3">
          {p ? <RiskBadge level={p.riskLevel} className="shadow-soft" /> : <StatusPill tone="warning">Awaiting first run</StatusPill>}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <h3 className="text-xl font-medium text-forest-deep">{farm.name}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden /> <span className="truncate">{farm.village}</span>
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-2 text-sm text-foreground sm:grid-cols-2">
          <li className="flex items-center gap-2"><Sprout className="size-4 text-leaf" aria-hidden /> {farm.crop} · {farm.growthStage}</li>
          <li className="flex items-center gap-2"><Layers className="size-4 text-leaf" aria-hidden /> {farm.fieldType}</li>
        </ul>
        {p && (
          <p className="mt-auto flex items-center gap-2 rounded-2xl bg-muted px-3 py-2 text-sm text-forest-deep">
            <ThermometerSnowflake className="size-4 text-frost-ink" aria-hidden />
            Min {p.minTempC}°C tonight · {p.frostProbabilityPct}% frost probability
          </p>
        )}
      </div>
    </article>
  );
}
