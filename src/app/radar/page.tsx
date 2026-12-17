"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { Icon } from "@/components/icons";
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  ErrorNote,
  Spinner,
  StatusPill,
} from "@/components/ui";
import { BASE_LOCATION } from "@/lib/constants";
import { supabase } from "@/lib/supabase";
import type { FoodPost } from "@/lib/types";
import {
  cn,
  errorMessage,
  formatDistance,
  formatTime,
  haversineKm,
  timeLeft,
} from "@/lib/utils";

const RadarMap = dynamic(() => import("@/components/map/radar-map"), {
  ssr: false,
  loading: () => (
    <div className="grid size-full place-items-center bg-[#e8ece4] text-sm font-medium text-[var(--muted)]">
      <div className="flex items-center gap-2">
        <Spinner className="size-4" /> Memuat peta...
      </div>
    </div>
  ),
});

type Position = { lat: number; lng: number; source: "gps" | "default" };

const RADIUS_OPTIONS: Array<{ label: string; value: number | null }> = [
  { label: "Semua", value: null },
  { label: "1 km", value: 1 },
  { label: "3 km", value: 3 },
  { label: "5 km", value: 5 },
  { label: "10 km", value: 10 },
];

export default function RadarPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<FoodPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [position, setPosition] = useState<Position>({
    lat: BASE_LOCATION.lat,
    lng: BASE_LOCATION.lng,
    source: "default",
  });
  const [locating, setLocating] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [radius, setRadius] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [, setTick] = useState(0);
  const geoAsked = useRef(false);

  const fetchPosts = useCallback(async (silent = false) => {
    if (!silent) setError("");
    const { data, error: fetchError } = await supabase()
      .from("food_posts")
      .select("*")
      .in("status", ["available", "reserved"])
      .gt("pickup_until", new Date().toISOString())
      .order("pickup_until", { ascending: true });
    if (fetchError) {
      setError(errorMessage(fetchError));
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const rows = (data as FoodPost[]) ?? [];
    const giverIds = Array.from(new Set(rows.map((p) => p.giver_id)));
    let profileMap: Record<string, { id: string; full_name: string | null; avatar_url: string | null }> = {};
    if (giverIds.length > 0) {
      const { data: profilesData } = await supabase()
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", giverIds);
      profileMap = Object.fromEntries(((profilesData as Array<{ id: string; full_name: string | null; avatar_url: string | null }>) ?? []).map((p) => [p.id, p]));
    }
    setPosts(rows.map((post) => ({ ...post, profiles: profileMap[post.giver_id] ?? null })));
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchPosts();
    const channel = supabase()
      .channel("radar-posts")
      .on("postgres_changes", { event: "*", schema: "public", table: "food_posts" }, () => {
        fetchPosts(true);
      })
      .subscribe();
    return () => {
      supabase().removeChannel(channel);
    };
  }, [user, fetchPosts]);

  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setPosition({ lat: BASE_LOCATION.lat, lng: BASE_LOCATION.lng, source: "default" });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude, source: "gps" });
        setLocating(false);
      },
      () => {
        setPosition({ lat: BASE_LOCATION.lat, lng: BASE_LOCATION.lng, source: "default" });
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 },
    );
  }, []);

  useEffect(() => {
    if (geoAsked.current) return;
    geoAsked.current = true;
    if (typeof navigator !== "undefined" && navigator.permissions) {
      navigator.permissions
        .query({ name: "geolocation" as PermissionName })
        .then((status) => {
          if (status.state === "granted") locate();
          else if (status.state === "prompt") locate();
        })
        .catch(() => locate());
    } else {
      locate();
    }
  }, [locate]);

  const withDistance = useMemo(() => {
    const origin = { lat: position.lat, lng: position.lng };
    return posts
      .map((post) => ({
        ...post,
        distanceKm: haversineKm(origin, { lat: post.approx_lat, lng: post.approx_lng }),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [posts, position]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return withDistance.filter((post) => {
      if (radius !== null && post.distanceKm > radius) return false;
      if (q && !`${post.name} ${post.area_label ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [withDistance, radius, query]);

  const selected = visible.find((p) => p.id === selectedId) ?? null;

  return (
    <AppShell>
      <div className="space-y-4 md:space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--forest)]">
              Radar makanan
            </p>
            <h1 className="hero-title mt-1.5 text-[clamp(2rem,4.4vw,2.8rem)]">Di sekitar kamu</h1>
            <p className="mt-1.5 text-sm text-[var(--muted)]">
              {loading
                ? "Mencari makanan terdekat..."
                : visible.length > 0
                  ? `${visible.length} makanan layak masih bisa diambil`
                  : "Belum ada makanan di filter ini"}
              {position.source === "default" && !loading && " · pusat Surabaya"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={locate}
              loading={locating}
              type="button"
            >
              <Icon name="pin" className="size-4" /> Lokasi saya
            </Button>
            <Button
              variant="secondary"
              size="icon"
              aria-label="Muat ulang"
              onClick={() => {
                setRefreshing(true);
                fetchPosts(true);
              }}
              type="button"
            >
              <Icon name={refreshing ? "clock" : "bolt"} className="size-4" />
            </Button>
          </div>
        </div>

        {error && <ErrorNote>{error}</ErrorNote>}

        <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Map */}
          <div className="relative lg:sticky lg:top-4 lg:h-[calc(100dvh-7.5rem)]">
            <div className="relative h-[52dvh] min-h-[360px] overflow-hidden rounded-[26px] border border-[var(--line)] shadow-[var(--shadow-soft)] lg:h-full">
              <RadarMap
                center={{ lat: position.lat, lng: position.lng }}
                posts={visible}
                selectedId={selectedId}
                onSelect={setSelectedId}
                radiusKm={radius}
                userPosition={position.source === "gps" ? position : null}
              />

              {selected && (
                <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[410] lg:hidden">
                  <div className="card-pop pointer-events-auto rounded-[22px] border border-[var(--line)] bg-white/96 p-3.5 shadow-[var(--shadow-lift)] backdrop-blur">
                    <SelectedCard post={selected} compact />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="flex flex-col gap-4">
            <Card className="p-4">
              <div className="relative">
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--muted)]"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari nama makanan atau area"
                  aria-label="Cari makanan"
                  className="focus-ring h-11 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--paper-soft)] pl-10 pr-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"
                />
              </div>
              <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto">
                {RADIUS_OPTIONS.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => setRadius(option.value)}
                    className={cn(
                      "pill-tab shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold",
                      radius === option.value
                        ? "border-[var(--forest)] bg-[var(--forest)] text-white"
                        : "border-[var(--line)] bg-white text-[var(--muted)] hover:border-[var(--line-strong)]",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </Card>

            {selected && (
              <div className="hidden lg:block">
                <SelectedCard post={selected} />
              </div>
            )}

            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold text-[var(--ink)]">Terdekat dulu</h2>
              <span className="text-xs font-medium text-[var(--muted)]">
                {position.source === "gps" ? "dari lokasimu" : "dari pusat Surabaya"}
              </span>
            </div>

            <div className="space-y-3 lg:max-h-[calc(100dvh-22rem)] lg:overflow-y-auto lg:pr-1">
              {loading ? (
                <div className="flex items-center justify-center gap-2 rounded-[22px] border border-[var(--line)] bg-white py-12 text-sm text-[var(--muted)]">
                  <Spinner className="size-4" /> Memuat makanan...
                </div>
              ) : visible.length === 0 ? (
                <EmptyState
                  icon="radar"
                  title="Belum ada di sekitar sini"
                  body={
                    query || radius !== null
                      ? "Coba perluas radius atau hapus pencarian. Atau jadi yang pertama membagikan makanan."
                      : "Jadilah yang pertama berbagi makanan di sekitarmu hari ini."
                  }
                  action={
                    <Link
                      href="/food/new"
                      className="btn inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--forest)] px-4 text-sm font-semibold text-white"
                    >
                      <Icon name="plus" className="size-4" /> Bagikan makanan
                    </Link>
                  }
                />
              ) : (
                visible.map((post, index) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => setSelectedId(post.id)}
                    className={cn(
                      "focus-ring rise group flex w-full gap-3 rounded-[20px] border bg-white p-3 text-left transition-[border-color,box-shadow,transform] duration-200",
                      selectedId === post.id
                        ? "border-[var(--forest)] shadow-[0_10px_28px_-18px_rgba(18,53,36,0.55)]"
                        : "border-[var(--line)] hover:border-[var(--line-strong)]",
                    )}
                    style={{ "--delay": `${Math.min(index * 45, 270)}ms` } as React.CSSProperties}
                  >
                    <div className="size-[84px] shrink-0 overflow-hidden rounded-2xl bg-[var(--sand)]">
                      {post.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={post.photo_url}
                          alt=""
                          className="img-cover transition-transform duration-300 group-hover:scale-[1.04]"
                          loading="lazy"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1 py-0.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-1 text-[15px] font-bold text-[var(--ink)]">
                          {post.name}
                        </h3>
                        <span className="shrink-0 text-xs font-bold text-[var(--forest)]">
                          {formatDistance(post.distanceKm)}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[var(--muted)]">
                        {post.area_label ?? "Sekitar lokasi"} · {post.unit === "porsi" ? "porsi" : post.unit}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <StatusPill tone={timeLeft(post.pickup_until).urgent ? "clay" : "green"}>
                          <Icon name="clock" className="size-3" />
                          {timeLeft(post.pickup_until).label}
                        </StatusPill>
                        <span className="text-xs font-semibold text-[var(--muted)]">
                          sisa {Number(post.remaining)} {post.unit}
                        </span>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

type PostWithDistance = FoodPost & { distanceKm?: number };

function SelectedCard({ post, compact = false }: { post: PostWithDistance; compact?: boolean }) {
  const left = timeLeft(post.pickup_until);
  return (
    <Card className={cn("overflow-hidden", !compact && "shadow-[var(--shadow-soft)]")}>
      <div className={cn("relative overflow-hidden", compact ? "h-28 rounded-2xl" : "h-44")}>
        {post.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.photo_url} alt={post.name} className="img-cover" />
        ) : (
          <div className="grid size-full place-items-center bg-[var(--mint)] text-[var(--forest)]">
            <Icon name="leaf" className="size-10" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-2">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[var(--forest-deep)] backdrop-blur">
            {formatDistance(post.distanceKm ?? 0)}
          </span>
          {post.status === "reserved" && (
            <StatusPill tone="amber">Sisa habis dipesan</StatusPill>
          )}
        </div>
        <span
          className={cn(
            "absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur",
            left.urgent ? "bg-[var(--clay)] text-white" : "bg-[var(--forest-deep)]/90 text-white",
          )}
        >
          {left.label}
        </span>
      </div>
      <div className={compact ? "mt-3 flex items-center gap-3" : "p-4"}>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 font-display text-[21px] leading-tight text-[var(--ink)]">
            {post.name}
          </h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {post.area_label ?? "Sekitar lokasi"} · sisa {Number(post.remaining)} {post.unit}
          </p>
        </div>
        <div className={cn(compact ? "" : "mt-3 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-3")}>
          {!compact && (
            <div className="flex min-w-0 items-center gap-2">
              <Avatar
                src={post.profiles?.avatar_url}
                name={post.profiles?.full_name ?? "Pemberi"}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--ink)]">
                  {post.profiles?.full_name ?? "Pemberi"}
                </p>
                <p className="text-[11px] text-[var(--muted)]">
                  {post.profiles?.full_name ? "Pemberi" : ""}
                </p>
              </div>
            </div>
          )}
          <Link
            href={`/food/${post.id}`}
            className={cn(
              "btn inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--forest)] px-3.5 text-sm font-semibold text-white",
            )}
          >
            Lihat detail <Icon name="arrow" className="size-3.5" />
          </Link>
        </div>
        {compact && (
          <div className="mt-1 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Pemberi</p>
            <p className="truncate text-xs font-bold text-[var(--ink)]">
              {post.profiles?.full_name ?? "Warga"}
            </p>
          </div>
        )}
      </div>
      {!compact && post.prepared_at && (
        <div className="flex items-center gap-1.5 border-t border-[var(--line)] px-4 py-2.5 text-[11px] text-[var(--muted)]">
          <Icon name="clock" className="size-3.5" /> Dimasak {formatTime(post.prepared_at)} · ambil
          sebelum {formatTime(post.pickup_until)}
        </div>
      )}
    </Card>
  );
}
