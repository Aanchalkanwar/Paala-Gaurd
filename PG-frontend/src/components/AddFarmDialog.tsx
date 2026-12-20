import { Loader2, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOnboardFarm } from "@/hooks/useFarmData";
import { FIELD_TYPES, parseFarmForm, type FarmFormValues } from "@/lib/farmInput";
import { api } from "@/services/api";

const EMPTY: FarmFormValues = { name: "", crop: "", growthStage: "", fieldType: FIELD_TYPES[0], village: "", lat: "", lng: "" };
const inputClass = "h-11 rounded-xl bg-card text-base";

/** Registers a farm through POST /agent/onboard (or the demo dataset in demo mode). */
export function AddFarmDialog({ onAdded }: { onAdded?: (farmId: string) => void }) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<FarmFormValues>(EMPTY);
  const [error, setError] = useState<string>();
  const onboard = useOnboardFarm();

  const set = (key: keyof FarmFormValues) => (e: { target: { value: string } }) =>
    setValues((prev) => ({ ...prev, [key]: e.target.value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = parseFarmForm(values);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(undefined);
    try {
      const farm = await onboard.mutateAsync(parsed.input);
      toast.success(`${farm.name} was added.`);
      onAdded?.(farm.id);
      setValues(EMPTY);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The farm could not be added.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="h-11 rounded-full px-5">
          <Plus /> Add farm
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-medium text-forest-deep">Add a farm</DialogTitle>
          <DialogDescription>
            {api.isDemo
              ? "Demo mode: the farm is kept in this browser only. Its first frost prediction appears after the next evening run."
              : "The farm's first frost prediction appears after the next evening run."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="farm-name">Farm name</Label>
            <Input id="farm-name" maxLength={80} value={values.name} onChange={set("name")} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="farm-crop">Crop</Label>
            <Input id="farm-crop" maxLength={80} placeholder="e.g. Mustard" value={values.crop} onChange={set("crop")} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="farm-stage">Growth stage</Label>
            <Input id="farm-stage" maxLength={80} placeholder="e.g. Flowering" value={values.growthStage} onChange={set("growthStage")} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="farm-field">Field type</Label>
            <select id="farm-field" value={values.fieldType} onChange={set("fieldType")} className="h-11 w-full rounded-xl border border-input bg-card px-3 text-base focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden">
              {FIELD_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="farm-village">Village</Label>
            <Input id="farm-village" maxLength={80} placeholder="e.g. Karnal, Haryana" value={values.village} onChange={set("village")} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="farm-lat">Latitude</Label>
            <Input id="farm-lat" inputMode="decimal" placeholder="e.g. 29.69" value={values.lat} onChange={set("lat")} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="farm-lng">Longitude</Label>
            <Input id="farm-lng" inputMode="decimal" placeholder="e.g. 76.99" value={values.lng} onChange={set("lng")} className={inputClass} />
          </div>
          {error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger-ink sm:col-span-2">{error}</p>}
          <DialogFooter className="gap-2 sm:col-span-2">
            <Button type="button" variant="outline" className="h-11 rounded-full" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={onboard.isPending} className="h-11 rounded-full px-6">
              {onboard.isPending && <Loader2 className="animate-spin" />} Save farm
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
