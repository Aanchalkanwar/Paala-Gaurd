// Leaflet touches `window` on import, so it is loaded inside an effect and this component is
// only ever mounted through React.lazy (see FarmMapPanel).
import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, Marker } from "leaflet";
import { useEffect, useRef } from "react";

import { TONE_VAR, riskTone } from "@/lib/risk";
import type { Farm } from "@/types";

interface RiskMapProps {
  /** Farms with real coordinates from the backend (or mock coordinates in demo mode). */
  farms: Farm[];
  selectedId?: string | undefined;
  onSelect: (farmId: string) => void;
}

export default function RiskMap({ farms, selectedId, onSelect }: RiskMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const fittedKey = useRef("");

  useEffect(() => {
    let cancelled = false;

    async function draw() {
      const L = leafletRef.current ?? (await import("leaflet"));
      leafletRef.current = L;
      if (cancelled || !containerRef.current) return;

      if (!mapRef.current) {
        mapRef.current = L.map(containerRef.current, { scrollWheelZoom: false, zoomControl: true }).setView([30.3, 76.2], 7);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 18,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(mapRef.current);
      }
      const map = mapRef.current;

      markersRef.current.forEach((m) => m.remove());
      markersRef.current = farms
        .filter((f) => Number.isFinite(f.lat) && Number.isFinite(f.lng))
        .map((farm) => {
          const color = farm.prediction ? TONE_VAR[riskTone(farm.prediction.riskLevel)] : "var(--muted-foreground)";
          const selected = farm.id === selectedId;
          const size = selected ? 38 : 30;
          const icon = L.divIcon({
            className: "",
            html: `<div class="farm-pin${selected ? " is-selected" : ""}" style="--pin-color:${color}"></div>`,
            iconSize: [size, size],
            iconAnchor: [size / 2, size],
          });
          return L.marker([farm.lat, farm.lng], { icon, title: farm.name, keyboard: true, zIndexOffset: selected ? 500 : 0 })
            .addTo(map)
            .on("click", () => onSelectRef.current(farm.id));
        });

      // Re-fit only when the set of farms changes, not on every selection.
      const key = farms.map((f) => `${f.id}:${f.lat}:${f.lng}`).join("|");
      if (key !== fittedKey.current && markersRef.current.length > 0) {
        fittedKey.current = key;
        const bounds = L.latLngBounds(markersRef.current.map((m) => m.getLatLng()));
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 11 });
      }
    }

    void draw();
    return () => {
      cancelled = true;
    };
  }, [farms, selectedId]);

  useEffect(
    () => () => {
      mapRef.current?.remove();
      mapRef.current = null;
    },
    [],
  );

  return <div ref={containerRef} className="size-full min-h-80" role="application" aria-label="Map of registered farms" />;
}
