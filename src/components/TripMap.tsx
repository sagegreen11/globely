"use client";

import { useEffect, useRef } from "react";
import { escapeHtml } from "@/lib/escape";
import { photoUrl } from "@/lib/client";

export type MapPin = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  note?: string;
  photo_id?: string | null;
  color?: string;
  icon?: string;
  route_order?: number | null;
};

const STOP_SLOTS = ["slot-nw", "slot-ne", "slot-sw", "slot-se"] as const;

export function TripMap({
  pins,
  destination,
  locations,
  style,
  onDrop,
  onSelect,
}: {
  pins: MapPin[];
  destination: { name: string; lat: number; lng: number } | null;
  locations?: { lat: number; lng: number; display_name: string }[];
  style: string;
  onDrop?: (lat: number, lng: number) => void;
  onSelect?: (pin: MapPin) => void;
}) {
  const mapNode = useRef<HTMLDivElement>(null);
  const dropRef = useRef(onDrop);
  const selectRef = useRef(onSelect);
  dropRef.current = onDrop;
  selectRef.current = onSelect;

  const stops = [...pins].sort((a, b) => (a.route_order ?? 99) - (b.route_order ?? 99) || a.lng - b.lng);

  useEffect(() => {
    if (!mapNode.current) return;
    let cancelled = false;
    let map: { remove: () => void } | null = null;
    import("leaflet").then((leaflet) => {
      if (cancelled || !mapNode.current) return;
      const L = leaflet.default;
      const center: [number, number] = destination ? [destination.lat, destination.lng] : [20, 0];
      const instance = L.map(mapNode.current, { scrollWheelZoom: false, zoomControl: false }).setView(center, destination ? 11 : 2);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
        className: "atlas-tiles",
      }).addTo(instance);
      instance.createPane("route");
      const routePane = instance.getPane("route");
      if (routePane) routePane.style.zIndex = "450";
      const route = pins.filter((pin) => pin.route_order).sort((a, b) => (a.route_order ?? 0) - (b.route_order ?? 0));
      if (route.length > 1) {
        const path = route.map((pin) => [pin.lat, pin.lng] as [number, number]);
        L.polyline(path, { pane: "route", color: "#fff8ea", weight: 26, opacity: 1, lineCap: "round", lineJoin: "round" }).addTo(instance);
        L.polyline(path, {
          pane: "route",
          color: "#9c2f24",
          weight: 14,
          dashArray: "20 12",
          lineCap: "round",
          lineJoin: "round",
        }).addTo(instance);
      }
      const bounds: [number, number][] = [];
      if (destination) bounds.push([destination.lat, destination.lng]);
      pins.forEach((pin) => {
        bounds.push([pin.lat, pin.lng]);
        const marker = L.marker([pin.lat, pin.lng], {
          icon: L.divIcon({
            className: "map-marker",
            iconSize: [36, 42],
            iconAnchor: [18, 40],
            popupAnchor: [0, -28],
            html: `<div class="map-pin pin-only" style="--pin:${escapeHtml(pin.color || "#1e3a4c")}">
              <div class="map-pin-dot"><span>${pin.route_order ?? "•"}</span></div>
            </div>`,
          }),
        }).addTo(instance);
        marker.on("click", (event) => {
          L.DomEvent.stopPropagation(event);
          selectRef.current?.(pin);
        });
      });
      for (const person of locations ?? []) {
        L.circleMarker([person.lat, person.lng], { radius: 7, color: "#245a78", fillOpacity: 0.8 }).addTo(instance).bindPopup(escapeHtml(person.display_name));
      }
      const fit = () => {
        if (cancelled) return;
        instance.invalidateSize();
        if (bounds.length > 1) instance.fitBounds(bounds, { padding: [56, 56], maxZoom: 12 });
        else if (bounds.length === 1) instance.setView(bounds[0], 13);
      };
      fit();
      if (dropRef.current) {
        instance.on("click", (event: { latlng: { lat: number; lng: number } }) => {
          dropRef.current?.(event.latlng.lat, event.latlng.lng);
        });
      }
      map = instance;
      window.setTimeout(fit, 120);
      window.setTimeout(fit, 480);
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [pins, destination, locations, style]);

  return (
    <div className="atlas-map">
      <div className="atlas-canvas">
        <div className={`map ${style || "paper"}`} ref={mapNode} />
        <span className="atlas-paper" aria-hidden="true" />
        <span className="atlas-corner atlas-corner-nw" aria-hidden="true" />
        <span className="atlas-corner atlas-corner-se" aria-hidden="true" />
      </div>
      <div className="atlas-stops">
        {stops.slice(0, 4).map((pin, index) => {
          const photo = photoUrl(pin.photo_id);
          return (
            <button
              type="button"
              className={`atlas-stop ${STOP_SLOTS[index % STOP_SLOTS.length]}`}
              key={pin.id}
              onClick={() => selectRef.current?.(pin)}
            >
              <span className="tape-bit" />
              <span className="stamp">{pin.route_order ? `stop ${pin.route_order}` : "pin"}</span>
              {photo ? <img src={photo} alt="" /> : <span className="atlas-stop-photo" />}
              <strong className="hand">{pin.label}</strong>
              <em>{pin.note || "No note yet."}</em>
            </button>
          );
        })}
      </div>
    </div>
  );
}
