"use client";

import { useEffect, useRef } from "react";
import { escapeHtml } from "@/lib/escape";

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

  useEffect(() => {
    if (!mapNode.current) return;
    let cancelled = false;
    let map: { remove: () => void } | null = null;
    import("leaflet").then((leaflet) => {
      if (cancelled || !mapNode.current) return;
      const L = leaflet.default;
      const center: [number, number] = destination ? [destination.lat, destination.lng] : [20, 0];
      const instance = L.map(mapNode.current, { scrollWheelZoom: false, zoomControl: false }).setView(center, destination ? 11 : 2);
      L.tileLayer("https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors, tiles © OpenStreetMap France",
        subdomains: "abc",
        className: "atlas-tiles",
      }).addTo(instance);
      instance.createPane("route");
      const routePane = instance.getPane("route");
      if (routePane) routePane.style.zIndex = "450";
      const route = pins.filter((pin) => pin.route_order).sort((a, b) => (a.route_order ?? 0) - (b.route_order ?? 0));
      if (route.length > 1) {
        const path = route.map((pin) => [pin.lat, pin.lng] as [number, number]);
        L.polyline(path, { pane: "route", color: "#d5e6ef", weight: 26, opacity: 1, lineCap: "round", lineJoin: "round" }).addTo(instance);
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
      const markers: { getLatLng: () => { lat: number; lng: number }; getElement: () => HTMLElement | undefined }[] = [];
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
        markers.push(marker);
      });
      for (const person of locations ?? []) {
        L.circleMarker([person.lat, person.lng], { radius: 7, color: "#245a78", fillOpacity: 0.8 }).addTo(instance).bindPopup(escapeHtml(person.display_name));
      }
      const separate = () => {
        if (cancelled || !mapNode.current) return;
        const narrow = mapNode.current.clientWidth < 520;
        const minSep = narrow ? 42 : 34;
        const placed: { x: number; y: number }[] = [];
        markers.forEach((marker, index) => {
          const point = instance.latLngToContainerPoint(marker.getLatLng());
          let ox = 0;
          let oy = 0;
          for (let guard = 0; guard < 8; guard += 1) {
            const hit = placed.some((other) => Math.hypot(point.x + ox - other.x, point.y + oy - other.y) < minSep);
            if (!hit) break;
            oy -= minSep;
            ox += guard % 2 === 0 ? (narrow ? 14 : 10) : -(narrow ? 14 : 10);
          }
          placed.push({ x: point.x + ox, y: point.y + oy });
          const pinNode = marker.getElement()?.querySelector(".map-pin") as HTMLElement | null;
          if (!pinNode) return;
          pinNode.style.transform = ox || oy ? `translate(${ox}px, ${oy}px)` : "";
          pinNode.style.zIndex = String(4 + index);
        });
      };
      const fit = () => {
        if (cancelled || !mapNode.current) return;
        instance.invalidateSize();
        const pad = mapNode.current.clientWidth < 520 ? 52 : 48;
        if (bounds.length > 1) instance.fitBounds(bounds, { padding: [pad, pad], maxZoom: 13 });
        else if (bounds.length === 1) instance.setView(bounds[0], 13);
        separate();
      };
      fit();
      instance.on("zoomend", separate);
      instance.on("moveend", separate);
      if (dropRef.current) {
        instance.on("click", (event: { latlng: { lat: number; lng: number } }) => {
          dropRef.current?.(event.latlng.lat, event.latlng.lng);
        });
      }
      map = instance;
      let frame = 0;
      const observer = new ResizeObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(fit);
      });
      if (mapNode.current) observer.observe(mapNode.current);
      window.setTimeout(fit, 120);
      window.setTimeout(fit, 480);
      window.setTimeout(fit, 1100);
      (instance as { __fitObserver?: ResizeObserver }).__fitObserver = observer;
    });
    return () => {
      cancelled = true;
      const current = map as { remove: () => void; __fitObserver?: ResizeObserver } | null;
      current?.__fitObserver?.disconnect();
      current?.remove();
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
    </div>
  );
}
