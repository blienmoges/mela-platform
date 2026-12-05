"use client";

import { useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as LeafletMap, Marker, TileLayer } from "leaflet";
import type { Institution } from "@/lib/institutions";

type LeafletApi = typeof import("leaflet");

export type MapLocation = {
  city: string;
  coordinates: [number, number];
  institutions: Institution[];
};

function markerIcon(L: LeafletApi, count: number, selected: boolean) {
  return L.divIcon({
    className: selected ? "mela-map-marker mela-map-marker-selected" : "mela-map-marker",
    html: String(count),
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

export function LeafletSupportMap({
  locations,
  selectedSlug,
  onSelect,
}: {
  locations: MapLocation[];
  selectedSlug: string | null;
  onSelect: (slug: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const leafletRef = useRef<LeafletApi | null>(null);
  const tileLayerRef = useRef<TileLayer | null>(null);
  const markerLayerRef = useRef<LayerGroup | null>(null);
  const markersRef = useRef(new Map<string, Marker>());
  const [mapReady, setMapReady] = useState(false);
  const [tileError, setTileError] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const selected = locations.flatMap((location) => location.institutions).find((institution) => institution.slug === selectedSlug);

  useEffect(() => {
    let disposed = false;
    let map: LeafletMap | null = null;
    let tiles: TileLayer | null = null;
    const markers = markersRef.current;

    import("leaflet")
      .then(({ default: L }) => {
        if (disposed || !containerRef.current) return;
        leafletRef.current = L;
        map = L.map(containerRef.current, { scrollWheelZoom: false }).setView([9.145, 40.489], 6);
        mapRef.current = map;

        tiles = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        });
        tiles.on("tileerror", () => {
          if (!disposed) setTileError(true);
        });
        tiles.addTo(map);
        tileLayerRef.current = tiles;
        setMapReady(true);
      })
      .catch((error: unknown) => {
        if (disposed) return;
        console.error("Could not initialize the support map.", error);
        setLoadError(true);
      });

    return () => {
      disposed = true;
      markerLayerRef.current?.remove();
      tileLayerRef.current?.remove();
      map?.remove();
      markers.clear();
      markerLayerRef.current = null;
      tileLayerRef.current = null;
      mapRef.current = null;
      leafletRef.current = null;
    };
  }, []);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map) return;

    markerLayerRef.current?.remove();
    const markers = markersRef.current;
    markers.clear();
    const markerLayer = L.layerGroup().addTo(map);
    markerLayerRef.current = markerLayer;

    for (const location of locations) {
      const marker = L.marker(location.coordinates, {
        icon: markerIcon(L, location.institutions.length, false),
        title: `${location.city}: ${location.institutions.length} listed organizations`,
        alt: `Support organizations in ${location.city}`,
        keyboard: true,
      }).addTo(markerLayer);

      const popup = document.createElement("div");
      const city = document.createElement("strong");
      city.textContent = location.city;
      const count = document.createElement("p");
      count.textContent = `${location.institutions.length} listed ${location.institutions.length === 1 ? "organization" : "organizations"} · approximate city location`;
      const list = document.createElement("ul");
      list.className = "mt-2 space-y-1";
      for (const institution of location.institutions) {
        const item = document.createElement("li");
        const select = document.createElement("button");
        select.type = "button";
        select.textContent = institution.name;
        select.className = "text-left text-xs font-medium text-plum-800 hover:underline";
        select.addEventListener("click", () => onSelect(institution.slug));
        item.append(select);
        list.append(item);
      }
      popup.append(city, count, list);
      L.DomEvent.disableClickPropagation(popup);
      marker.bindPopup(popup);
      marker.on("click", () => onSelect(location.institutions[0].slug));
      markers.set(location.city, marker);
    }

    return () => {
      markerLayer.remove();
      markers.clear();
    };
  }, [locations, mapReady, onSelect]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map) return;

    const selectedLocation = locations.find((location) =>
      location.institutions.some((institution) => institution.slug === selectedSlug),
    );
    for (const location of locations) {
      markersRef.current.get(location.city)?.setIcon(
        markerIcon(L, location.institutions.length, location.city === selectedLocation?.city),
      );
    }

    if (locations.length === 0) {
      map.setView([9.145, 40.489], 6);
      return;
    }

    if (!selectedLocation) {
      map.fitBounds(L.latLngBounds(locations.map((location) => location.coordinates)), {
        padding: [28, 28],
        maxZoom: 7,
      });
      return;
    }

    map.flyTo(selectedLocation.coordinates, Math.max(11, Math.min(map.getZoom(), 12)), { duration: 0.5 });
    markersRef.current.get(selectedLocation.city)?.openPopup();
  }, [locations, mapReady, selectedSlug]);

  return (
    <div className="relative">
      <div
        ref={containerRef}
        role="application"
        aria-label="Interactive OpenStreetMap of support organization cities"
        className="h-[360px] w-full bg-lilac-100 sm:h-[440px]"
      />
      {!mapReady && !loadError && (
        <p role="status" className="absolute left-3 top-3 rounded-lg bg-white/95 px-3 py-2 text-[12px] text-muted shadow-sm">
          Loading interactive map…
        </p>
      )}
      {(tileError || loadError) && (
        <div role="alert" className="absolute left-3 right-3 top-3 rounded-lg border border-amber-300 bg-amber-50/95 px-3 py-2 text-[11px] leading-relaxed text-amber-950 shadow-sm">
          {loadError ? "The interactive map could not be initialized." : "Map tiles could not be loaded. Check your connection."}
          {selected && cityCoordinates[selected.city] && (
            <>
              {" "}
              <a
                href={`https://www.openstreetmap.org/?mlat=${cityCoordinates[selected.city][0]}&mlon=${cityCoordinates[selected.city][1]}#map=12/${cityCoordinates[selected.city][0]}/${cityCoordinates[selected.city][1]}`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold underline"
              >
                Open {selected.city} in OpenStreetMap
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export const cityCoordinates: Record<string, [number, number]> = {
  "Addis Ababa": [9.03, 38.75],
  Adama: [8.54, 39.27],
  Asosa: [10.07, 34.55],
  Axum: [14.12, 38.72],
  "Bahir Dar": [11.59, 37.39],
  Bonga: [7.27, 36.23],
  Dessie: [11.13, 39.63],
  Dilla: [6.4, 38.3],
  "Dire Dawa": [9.6, 41.86],
  Dubti: [11.7, 40.7],
  Gambella: [8.25, 34.59],
  Harar: [9.31, 42.14],
  Hawassa: [7.05, 38.48],
  Hosaena: [7.55, 37.85],
  Jijiga: [9.35, 42.8],
  Jimma: [7.67, 36.83],
  Kombolcha: [11.08, 39.74],
  Mekelle: [13.5, 39.47],
  Semera: [11.8, 40],
  Shashamane: [7.2, 38.6],
  "Wolaita Sodo": [6.85, 37.76],
};
