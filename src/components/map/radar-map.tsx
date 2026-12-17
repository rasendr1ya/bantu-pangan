"use client";

import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { FoodPost } from "@/lib/types";
import { timeLeft } from "@/lib/utils";

type LatLng = { lat: number; lng: number };

const tile = {
  url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
};

function foodIcon(selected: boolean, reserved: boolean) {
  return L.divIcon({
    className: "food-pin",
    html: `<div class="food-pin__dot ${selected ? "is-selected" : ""} ${reserved ? "is-reserved" : ""}"><span style="font-size:18px;line-height:1">🍽</span></div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 42],
    popupAnchor: [0, -40],
  });
}

function Recenter({ center }: { center: LatLng }) {
  const map = useMap();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    map.flyTo([center.lat, center.lng], Math.max(map.getZoom(), 13), { duration: 0.6 });
  }, [center.lat, center.lng, map]);
  return null;
}

export default function RadarMap({
  center,
  posts,
  selectedId,
  onSelect,
  radiusKm,
  userPosition,
}: {
  center: LatLng;
  posts: FoodPost[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  radiusKm: number | null;
  userPosition: LatLng | null;
}) {
  const markers = useMemo(
    () =>
      posts.map((post) => ({
        post,
        icon: foodIcon(selectedId === post.id, post.status === "reserved"),
      })),
    [posts, selectedId],
  );

  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={13}
      scrollWheelZoom
      zoomControl
      className="size-full"
    >
      <TileLayer url={tile.url} attribution={tile.attribution} maxZoom={19} />
      <Recenter center={center} />
      {userPosition && (
        <>
          <Circle
            center={[userPosition.lat, userPosition.lng]}
            radius={90}
            pathOptions={{ color: "#1f4d36", weight: 2, fillColor: "#1f4d36", fillOpacity: 0.18 }}
          />
          {radiusKm !== null && (
            <Circle
              center={[userPosition.lat, userPosition.lng]}
              radius={radiusKm * 1000}
              pathOptions={{
                color: "#4d8f63",
                weight: 1.5,
                dashArray: "5 7",
                fillColor: "#d7ef72",
                fillOpacity: 0.07,
              }}
            />
          )}
        </>
      )}
      {markers.map(({ post, icon }) => (
        <Marker
          key={post.id}
          position={[post.approx_lat, post.approx_lng]}
          icon={icon}
          eventHandlers={{ click: () => onSelect(post.id) }}
          zIndexOffset={selectedId === post.id ? 500 : 0}
        />
      ))}
    </MapContainer>
  );
}

function PickClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export function LocationPickerMap({
  center,
  value,
  onPick,
}: {
  center: LatLng;
  value: LatLng | null;
  onPick: (lat: number, lng: number) => void;
}) {
  const map = useMap();
  const seenCenter = useRef(center);
  useEffect(() => {
    if (seenCenter.current.lat === center.lat && seenCenter.current.lng === center.lng) return;
    seenCenter.current = center;
    map.flyTo([center.lat, center.lng], Math.max(map.getZoom(), 15), { duration: 0.55 });
  }, [center, map]);
  const pickIcon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: `<div style="display:grid;place-items:center;width:38px;height:38px;border-radius:50% 50% 50% 8px;transform:rotate(-45deg);background:#1f4d36;border:3px solid #fff;box-shadow:0 8px 20px rgba(18,53,36,.35)"><span style="transform:rotate(45deg);font-size:17px">📍</span></div>`,
        iconSize: [38, 38],
        iconAnchor: [19, 36],
      }),
    [],
  );

  useEffect(() => {
    const id = window.setTimeout(() => map.invalidateSize(), 120);
    return () => window.clearTimeout(id);
  }, [map]);

  return (
    <>
      <PickClickHandler onPick={onPick} />
      {value && (
        <Marker
          position={[value.lat, value.lng]}
          icon={pickIcon}
          draggable
          eventHandlers={{
            dragend(event) {
              const p = event.target.getLatLng();
              onPick(p.lat, p.lng);
            },
          }}
        />
      )}
    </>
  );
}

export function MiniMap({ lat, lng }: { lat: number; lng: number }) {
  const icon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: `<div style="display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#dd6b47;color:#fff;border:2px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.25);font-size:13px">●</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    [],
  );
  return (
    <MapContainer
      center={[lat, lng]}
      zoom={16}
      className="size-full"
      zoomControl={false}
      attributionControl={false}
      dragging={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
    >
      <TileLayer url={tile.url} maxZoom={19} />
      <Marker position={[lat, lng]} icon={icon} />
      <InvalidateOnMount />
    </MapContainer>
  );
}

function InvalidateOnMount() {
  const map = useMap();
  useEffect(() => {
    const first = window.setTimeout(() => map.invalidateSize(), 80);
    const second = window.setTimeout(() => map.invalidateSize(), 400);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(second);
    };
  }, [map]);
  return null;
}

export function formatRemaining(post: FoodPost) {
  return timeLeft(post.pickup_until).label;
}
