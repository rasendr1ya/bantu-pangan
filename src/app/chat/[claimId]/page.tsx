"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { ClaimStatusBadge } from "@/components/claim-status-badge";
import { Icon } from "@/components/icons";
import { Avatar, Button, ErrorNote, Spinner, SpinnerPage } from "@/components/ui";
import { uploadImage, signedUrl } from "@/lib/image";
import { supabase } from "@/lib/supabase";
import type { Message } from "@/lib/types";
import { cn, errorMessage, formatDate, formatTime } from "@/lib/utils";

const MiniMap = dynamic(
  () => import("@/components/map/radar-map").then((mod) => mod.MiniMap),
  {
    ssr: false,
    loading: () => <div className="h-32 w-56 animate-pulse rounded-xl bg-[var(--sand)]" />,
  },
);

type ChatClaim = {
  id: string;
  post_id: string;
  receiver_id: string;
  quantity: number;
  note: string | null;
  status: "pending" | "accepted" | "rejected" | "cancelled" | "completed";
  created_at: string;
  food_posts?: {
    name: string;
    photo_url: string | null;
    giver_id: string;
    unit: string;
    pickup_until: string;
    status: string;
    giver?: { full_name: string | null; avatar_url: string | null } | null;
  } | null;
  receiver?: { full_name: string | null; avatar_url: string | null } | null;
};

export default function ChatRoomPage() {
  return (
    <Suspense fallback={<SpinnerPage label="Membuka percakapan..." />}>
      <ChatRoomContent />
    </Suspense>
  );
}

function ChatRoomContent() {
  const params = useParams<{ claimId: string }>();
  const claimId = params.claimId;
  const { user } = useAuth();

  const [claim, setClaim] = useState<ChatClaim | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [composerError, setComposerError] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const hydrateImage = useCallback(async (msg: Message) => {
    if (msg.type !== "image" || !msg.image_path) return;
    const url = await signedUrl("chat-photos", msg.image_path);
    if (url) setImageUrls((prev) => ({ ...prev, [msg.id]: url }));
  }, []);

  const loadClaim = useCallback(async () => {
    const { data, error } = await supabase()
      .from("claims")
      .select("id, post_id, receiver_id, quantity, note, status, created_at")
      .eq("id", claimId)
      .maybeSingle();
    if (error) {
      setLoadError(errorMessage(error));
      return;
    }
    if (!data) {
      setLoadError("Percakapan tidak ditemukan atau kamu bukan bagian dari klaim ini.");
      return;
    }
    const base = data as {
      id: string;
      post_id: string;
      receiver_id: string;
      quantity: number;
      note: string | null;
      status: ChatClaim["status"];
      created_at: string;
    };
    const { data: post } = await supabase()
      .from("food_posts")
      .select("name, photo_url, giver_id, unit, pickup_until, status")
      .eq("id", base.post_id)
      .maybeSingle();

    const ids = Array.from(new Set([base.receiver_id, ...(post ? [post.giver_id] : [])]));
    const { data: profs } = await supabase()
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", ids);
    const profileMap: Record<string, { full_name: string | null; avatar_url: string | null }> =
      Object.fromEntries(
        ((profs as Array<{ id: string; full_name: string | null; avatar_url: string | null }>) ?? []).map((p) => [p.id, p]),
      );

    setClaim({
      ...base,
      food_posts: post
        ? {
            name: post.name,
            photo_url: post.photo_url,
            giver_id: post.giver_id,
            unit: post.unit,
            pickup_until: post.pickup_until,
            status: post.status,
            giver: profileMap[post.giver_id] ?? null,
          }
        : null,
      receiver: profileMap[base.receiver_id] ?? null,
    });
  }, [claimId]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    (async () => {
      setLoading(true);
      await loadClaim();
      const { data: msgData, error: msgErr } = await supabase()
        .from("messages")
        .select("*")
        .eq("claim_id", claimId)
        .order("created_at", { ascending: true });
      if (!alive) return;
      if (msgErr) setComposerError(errorMessage(msgErr));
      const list = (msgData as Message[]) ?? [];
      setMessages(list);
      setLoading(false);
      list.forEach((msg) => hydrateImage(msg));
    })();
    return () => {
      alive = false;
    };
  }, [user, claimId, loadClaim, hydrateImage]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase()
      .channel(`chat-room-${claimId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `claim_id=eq.${claimId}` },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
          hydrateImage(incoming);
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "claims", filter: `id=eq.${claimId}` },
        () => loadClaim(),
      )
      .subscribe();
    return () => {
      supabase().removeChannel(channel);
    };
  }, [user, claimId, hydrateImage, loadClaim]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: messages.length > 1 ? "smooth" : "auto" });
  }, [messages, imageUrls]);

  const isGiver = claim?.food_posts?.giver_id === user?.id;
  const other = isGiver ? claim?.receiver : claim?.food_posts?.giver;

  async function insertMessage(payload: {
    type: "text" | "image" | "location";
    body?: string;
    image_path?: string;
    lat?: number;
    lng?: number;
  }) {
    if (!user) return null;
    setComposerError("");
    const { data, error } = await supabase()
      .from("messages")
      .insert({ claim_id: claimId, sender_id: user.id, ...payload })
      .select("*")
      .single();
    if (error) {
      setComposerError(errorMessage(error));
      return null;
    }
    const msg = data as Message;
    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    hydrateImage(msg);
    return msg;
  }

  async function sendText(event: React.FormEvent) {
    event.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setText("");
    const sent = await insertMessage({ type: "text", body });
    if (!sent) setText(body);
    setSending(false);
  }

  async function sendImage(file: File | undefined) {
    if (!file) return;
    setComposerError("");
    if (!file.type.startsWith("image/")) {
      setComposerError("Hanya foto yang bisa dikirim di chat.");
      return;
    }
    setUploading(true);
    try {
      const uploaded = await uploadImage("chat-photos", file, claimId);
      await insertMessage({ type: "image", image_path: uploaded.path });
    } catch (err) {
      setComposerError(errorMessage(err));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function shareLocation() {
    setComposerError("");
    if (!navigator.geolocation) {
      setComposerError("Browser tidak mendukung lokasi. Buka lewat HTTPS atau browser lain.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await insertMessage({
          type: "location",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          body: "Lokasi saya",
        });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setComposerError("Izin lokasi ditolak. Aktifkan lokasi untuk membagikan shareloc.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  if (loading) {
    return (
      <AppShell>
        <SpinnerPage label="Membuka percakapan..." />
      </AppShell>
    );
  }

  if (loadError || !claim) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg rounded-[24px] border border-[var(--line)] bg-white p-8 text-center">
          <h1 className="font-display text-2xl text-[var(--ink)]">Chat tidak bisa dibuka</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            {loadError || "Percakapan tidak ditemukan."}
          </p>
          <Link
            href="/chat"
            className="btn mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--forest)] px-4 text-sm font-semibold text-white"
          >
            <Icon name="back" className="size-4" /> Kembali ke daftar chat
          </Link>
        </div>
      </AppShell>
    );
  }

  const accepted = claim.status === "accepted";

  return (
    <AppShell>
      <div className="mx-auto flex h-[calc(100dvh-13rem)] min-h-[440px] max-w-3xl flex-col overflow-hidden rounded-[26px] border border-[var(--line)] bg-[var(--paper-soft)] shadow-[var(--shadow-soft)] md:h-[calc(100dvh-10.5rem)]">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-[var(--line)] bg-white px-3.5 py-3 sm:px-4">
          <Link
            href="/chat"
            aria-label="Kembali ke daftar percakapan"
            className="focus-ring grid size-11 shrink-0 place-items-center rounded-full text-[var(--forest)] transition-colors hover:bg-[var(--mint)]"
          >
            <Icon name="back" className="size-5" />
          </Link>
          <Avatar src={other?.avatar_url} name={other?.full_name ?? "Pengguna"} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[var(--ink)]">
              {other?.full_name ?? (isGiver ? "Penerima" : "Pemberi")}
            </p>
            <Link
              href={`/food/${claim.post_id}`}
              className="mt-0.5 flex items-center gap-1 truncate text-xs text-[var(--muted)] hover:text-[var(--forest)]"
            >
              <Icon name="leaf" className="size-3" />
              <span className="truncate">
                {claim.food_posts?.name} · {Number(claim.quantity)} {claim.food_posts?.unit}
              </span>
            </Link>
          </div>
          <div className="hidden sm:block">
            <ClaimStatusBadge status={claim.status} />
          </div>
        </div>

        {/* Status strip */}
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 text-xs font-medium",
            accepted
              ? "border-[var(--mint-strong)] bg-[var(--mint)] text-[var(--forest-deep)]"
              : "border-[var(--line)] bg-[var(--sand-soft)] text-[var(--muted)]",
          )}
        >
          {accepted ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="shield" className="size-3.5" /> Klaim disetujui. Alamat persis terbuka.
              </span>
              <Link
                href={`/food/${claim.post_id}`}
                className="font-bold text-[var(--forest)] underline-offset-2 hover:underline"
              >
                Lihat alamat & kontak
              </Link>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="clock" className="size-3.5" />
                {claim.status === "pending"
                  ? "Klaim masih menunggu persetujuan pemberi."
                  : claim.status === "rejected"
                    ? "Klaim ditolak."
                    : claim.status === "completed"
                      ? "Klaim selesai. Terima kasih sudah berbagi."
                      : "Klaim dibatalkan."}
              </span>
              <span>Batas ambil {formatDate(claim.food_posts?.pickup_until ?? claim.created_at)}</span>
            </>
          )}
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="chat-scroll flex-1 space-y-3 overflow-y-auto px-3.5 py-4 sm:px-5">
          <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-[11px] text-[var(--muted)]">
            <Icon name="shield" className="size-3.5" />
            Jangan bagikan alamat atau kontak ke orang lain di luar chat ini.
          </div>

          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-[var(--mint)] text-[var(--forest)]">
                <Icon name="chat" className="size-5" />
              </span>
              <p className="mt-3 text-sm font-bold text-[var(--ink)]">Mulai obrolan</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[var(--muted)]">
                {accepted
                  ? "Sepakati waktu dan patokan yang mudah ditemukan. Kamu juga bisa kirim shareloc."
                  : "Tanyakan detail makanan atau kapan kamu bisa datang mengambil."}
              </p>
            </div>
          )}

          {messages.map((msg) => {
            const mine = msg.sender_id === user?.id;
            const imgUrl = imageUrls[msg.id];
            return (
              <div key={msg.id} className={cn("fade-in flex", mine ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[82%] text-[15px] leading-relaxed sm:max-w-[72%]",
                    msg.type === "image" ? "p-1.5" : "px-3.5 py-2.5",
                    mine ? "bubble-me" : "bubble-them",
                    msg.type === "image" && "overflow-hidden",
                  )}
                >
                  {msg.type === "text" && <p className="whitespace-pre-wrap break-words">{msg.body}</p>}

                  {msg.type === "image" &&
                    (imgUrl ? (
                      <a href={imgUrl} target="_blank" rel="noreferrer" className="block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgUrl}
                          alt="Foto yang dikirim di chat"
                          className="max-h-72 w-full min-w-44 rounded-[14px] object-cover"
                        />
                      </a>
                    ) : (
                      <div className="flex h-44 w-56 items-center justify-center rounded-[14px] bg-black/10">
                        <Spinner className="size-5" light={mine} />
                      </div>
                    ))}

                  {msg.type === "location" && msg.lat !== null && msg.lng !== null && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold">{msg.body || "Lokasi dibagikan"}</p>
                      <div className="h-32 w-56 overflow-hidden rounded-xl bg-[var(--sand)]">
                        <MiniMap lat={msg.lat} lng={msg.lng} />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${msg.lat},${msg.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className={cn(
                            "inline-flex items-center gap-1.5 text-xs font-bold underline-offset-2 hover:underline",
                            mine ? "text-[var(--lime)]" : "text-[var(--forest)]",
                          )}
                        >
                          <Icon name="pin" className="size-3.5" /> Google Maps
                        </a>
                        <a
                          href="https://www.openstreetmap.org/copyright"
                          target="_blank"
                          rel="noreferrer"
                          className={cn(
                            "text-[10px] underline-offset-2 hover:underline",
                            mine ? "text-white/60" : "text-[var(--muted)]",
                          )}
                        >
                          © OpenStreetMap
                        </a>
                      </div>
                    </div>
                  )}

                  <p
                    className={cn(
                      "mt-1 text-right text-[10px] tabular-nums",
                      msg.type === "image" ? "px-1.5 pb-1" : "",
                      mine ? "text-white/55" : "text-[var(--muted)]",
                    )}
                  >
                    {formatTime(msg.created_at)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Composer */}
        <div className="border-t border-[var(--line)] bg-white p-2.5 sm:p-3">
          {composerError && (
            <div className="mb-2">
              <ErrorNote>{composerError}</ErrorNote>
            </div>
          )}
          {!accepted && (
            <div className="mb-2 flex items-center gap-2 rounded-xl bg-[var(--sand-soft)] px-3 py-2 text-[11px] text-[var(--muted)]">
              <Icon name="clock" className="size-3.5 shrink-0" />
              {claim.status === "pending"
                ? "Kamu tetap bisa chat selama klaim menunggu persetujuan."
                : "Klaim ini sudah tidak aktif. Chat tersimpan sebagai riwayat."}
            </div>
          )}
          <form onSubmit={sendText} className="flex items-end gap-1.5">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => sendImage(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              aria-label="Kirim foto"
              className="btn grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--line-strong)] bg-white text-[var(--forest)] disabled:opacity-50"
            >
              {uploading ? <Spinner className="size-4" /> : <Icon name="camera" className="size-5" />}
            </button>
            <button
              type="button"
              onClick={shareLocation}
              disabled={locating}
              aria-label="Bagikan lokasi"
              className="btn grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--line-strong)] bg-white text-[var(--forest)] disabled:opacity-50"
            >
              {locating ? <Spinner className="size-4" /> : <Icon name="pin" className="size-5" />}
            </button>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tulis pesan..."
              aria-label="Tulis pesan"
              maxLength={1000}
              className="focus-ring h-11 min-w-0 flex-1 rounded-xl border border-[var(--line-strong)] bg-[var(--paper-soft)] px-3.5 text-[15px] text-[var(--ink)] placeholder:text-[var(--muted)]"
            />
            <Button
              type="submit"
              variant="primary"
              size="icon"
              aria-label="Kirim pesan"
              loading={sending}
              disabled={!text.trim() || sending}
              className="shrink-0 rounded-xl"
            >
              {!sending && <Icon name="send" className="size-5" />}
            </Button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
