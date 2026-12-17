"use client";

import { useState } from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import { BASE_LOCATION } from "@/lib/constants";
import { Icon } from "@/components/icons";
import { LocationPickerMap } from "./radar-map";

type LatLng = { lat: number; lng: number };

const tileUrl = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const attribution =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      { headers: { "Accept-Language": "id" }, signal: controller.signal },
    );
    clearTimeout(timeout);
    if (!res.ok) return "";
    const data = await res.json();
    const a = data.address ?? {};
    const parts = [
      [a.road, a.house_number].filter(Boolean).join(" "),
      a.village ?? a.suburb ?? a.neighbourhood,
      a.city_district ?? a.district ?? a.city ?? a.town ?? a.municipality,
      a.city ?? a.state,
    ].filter(Boolean);
    const unique = Array.from(new Set(parts));
    return unique.join(", ") || data.display_name || "";
  } catch {
    return "";
  }
}

export default function LocationPicker({
  value,
  address,
  onChange,
  onAddressSuggest,
}: {
  value: LatLng | null;
  address: string;
  onChange: (lat: number, lng: number) => void;
  onAddressSuggest: (address: string) => void;
}) {
  const [center, setCenter] = useState<LatLng>({ lat: BASE_LOCATION.lat, lng: BASE_LOCATION.lng });
  const [locating, setLocating] = useState(false);
  const [geoNote, setGeoNote] = useState("");

  function pick(lat: number, lng: number) {
    onChange(lat, lng);
    reverseGeocode(lat, lng).then((found) => {
      if (found && (!address || address.trim().length < 4)) onAddressSuggest(found);
    });
  }

  function locate() {
    setGeoNote("");
    if (!navigator.geolocation) {
      setGeoNote("Browser tidak mendukung GPS. Ketuk peta untuk memilih titik.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCenter(next);
        setLocating(false);
        pick(next.lat, next.lng);
      },
      () => {
        setLocating(false);
        setGeoNote("Izin lokasi ditolak. Ketuk peta untuk memilih titik manual.");
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 30000 },
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative h-64 overflow-hidden rounded-[22px] border border-[var(--line-strong)] bg-[#e8ece4]">
        <MapContainer
          center={[BASE_LOCATION.lat, BASE_LOCATION.lng]}
          zoom={12}
          className="size-full"
          scrollWheelZoom
        >
          <TileLayer url={tileUrl} attribution={attribution} maxZoom={19} />
          <LocationPickerMap center={center} value={value} onPick={pick} />
        </MapContainer>
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          className="btn absolute right-3 top-3 z-[400] inline-flex h-11 items-center gap-2 rounded-full border border-[var(--line)] bg-white px-3.5 text-xs font-bold text-[var(--forest)] shadow-lg disabled:opacity-60"
        >
          <Icon name="pin" className="size-4" />
          {locating ? "Mencari..." : "Pakai lokasi saya"}
        </button>
        {!value && (
          <div className="pointer-events-none absolute inset-x-0 bottom-8 z-[400] flex justify-center">
            <span className="rounded-full bg-[var(--forest-deep)]/88 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur">
              Ketuk peta untuk menaruh pin lokasi persis
            </span>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
        <span>
          {value
            ? `Pin dipilih: ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
            : "Belum ada pin. Ketuk peta atau pakai GPS."}
        </span>
        <span>Lokasi persis hanya terbuka setelah klaim disetujui.</span>
      </div>
      {geoNote && <p className="text-xs font-medium text-[var(--clay)]">{geoNote}</p>}
    </div>
  );
}
