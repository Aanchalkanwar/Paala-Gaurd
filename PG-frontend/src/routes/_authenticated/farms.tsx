import { createFileRoute } from "@tanstack/react-router";
import { Sprout } from "lucide-react";

import { AddFarmDialog } from "@/components/AddFarmDialog";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common";
import { FarmCard } from "@/components/FarmCard";
import { FarmMapPanel } from "@/components/FarmMapPanel";
import { useFarms, useSelectedFarm } from "@/hooks/useFarmData";

export const Route = createFileRoute("/_authenticated/farms")({
  head: () => ({
    meta: [
      { title: "My Farms — Paala Guard" },
      { name: "description", content: "Your registered farms, their crops and current frost risk on a map." },
      { property: "og:title", content: "My Farms — Paala Guard" },
      { property: "og:description", content: "Your registered farms, their crops and current frost risk on a map." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FarmsPage,
});

function FarmsPage() {
  const { data: farms, isLoading, error, refetch } = useFarms();
  const { farm, select } = useSelectedFarm();
  if (isLoading) return <LoadingState />;
  if (error || !farms) return <ErrorState error={error} onRetry={() => void refetch()} />;
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="My Farms" title="Registered farms" description="Each farm is assessed every evening for frost risk." actions={<AddFarmDialog onAdded={select} />} />
      {farms.length === 0 ? (
        <EmptyState icon={Sprout} title="No farms registered yet" description="Add your first farm to start frost monitoring." action={<AddFarmDialog onAdded={select} />} />
      ) : (
        <>
          <FarmMapPanel farms={farms} selectedId={farm?.id} onSelect={select} />
          <div className="grid gap-5 md:grid-cols-2">
            {farms.map((f) => (
              <FarmCard key={f.id} farm={f} selected={f.id === farm?.id} onSelect={() => select(f.id)} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
