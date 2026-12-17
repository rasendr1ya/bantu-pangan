"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { Icon } from "@/components/icons";
import {
  Avatar,
  Button,
  Card,
  ErrorNote,
  Field,
  Input,
  SpinnerPage,
  StatusPill,
  SuccessNote,
  Textarea,
} from "@/components/ui";
import { ClaimStatusBadge } from "@/components/claim-status-badge";
import { CONDITION_LABEL, POST_STATUS_LABEL } from "@/lib/constants";
import { supabase } from "@/lib/supabase";
import type { Claim, FoodPost, PostLocation, Profile } from "@/lib/types";
import { errorMessage, formatDate, formatTime, qty, timeLeft } from "@/lib/utils";

type ClaimWithProfile = Claim & { profiles?: Profile | null };

export default function FoodDetailPage() {
  return (
    <Suspense fallback={<SpinnerPage />}>
      <FoodDetailContent />
    </Suspense>
  );
}

function FoodDetailContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user } = useAuth();

  const [post, setPost] = useState<FoodPost | null>(null);
  const [claims, setClaims] = useState<ClaimWithProfile[]>([]);
  const [location, setLocation] = useState<PostLocation | null>(null);
  const [privateInfo, setPrivateInfo] = useState<{ phone: string | null; address: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [published, setPublished] = useState(false);

  const [claimQty, setClaimQty] = useState("1");
  const [claimNote, setClaimNote] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [, setTick] = useState(0);

  const load = useCallback(
    async (silent = false) => {
      if (!user) return;
      if (!silent) setLoading(true);
      const { data: postData, error: postError } = await supabase()
        .from("food_posts")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (postError) {
        setError(errorMessage(postError));
        setLoading(false);
        return;
      }
      if (!postData) {
        setError("Postingan tidak ditemukan.");
        setLoading(false);
        return;
      }

      const [{ data: giverData }, { data: claimData }] = await Promise.all([
        supabase()
          .from("profiles")
          .select("id, full_name, avatar_url")
          .eq("id", postData.giver_id)
          .maybeSingle(),
        supabase()
          .from("claims")
          .select("*")
          .eq("post_id", id)
          .order("created_at", { ascending: false }),
      ]);

      const rawClaims = (claimData as ClaimWithProfile[]) ?? [];
      const receiverIds = Array.from(new Set(rawClaims.map((c) => c.receiver_id)));
      let receiverMap: Record<string, Profile> = {};
      if (receiverIds.length > 0) {
        const { data: receiverData } = await supabase()
          .from("profiles")
          .select("id, full_name, avatar_url")
          .in("id", receiverIds);
        receiverMap = Object.fromEntries(((receiverData as Profile[]) ?? []).map((p) => [p.id, p]));
      }
      const enrichedClaims = rawClaims.map((claim) => ({
        ...claim,
        profiles: receiverMap[claim.receiver_id] ?? null,
      }));

      setPost({ ...(postData as FoodPost), profiles: (giverData as Profile | null) ?? null });
      setClaims(enrichedClaims);
      setError("");

      const isGiver = postData.giver_id === user.id;
      const hasAccepted = enrichedClaims.some(
        (c) => c.receiver_id === user.id && c.status === "accepted",
      );

      if (isGiver || hasAccepted) {
        const [{ data: loc }, { data: priv }] = await Promise.all([
          supabase().from("post_locations").select("*").eq("post_id", id).maybeSingle(),
          supabase()
            .from("profile_private")
            .select("phone, address")
            .eq("user_id", postData.giver_id)
            .maybeSingle(),
        ]);
        setLocation(loc as PostLocation | null);
        setPrivateInfo(priv ?? null);
      } else {
        setLocation(null);
        setPrivateInfo(null);
      }
      setLoading(false);
    },
    [id, user],
  );

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("published")) {
      setPublished(true);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    load();
    const channel = supabase()
      .channel(`food-detail-${id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "claims", filter: `post_id=eq.${id}` },
        () => load(true),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "food_posts", filter: `id=eq.${id}` },
        () => load(true),
      )
      .subscribe();
    return () => {
      supabase().removeChannel(channel);
    };
  }, [user, id, load]);

  useEffect(() => {
    const timer = window.setInterval(() => setTick((n) => n + 1), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const isGiver = !!post && post.giver_id === user?.id;
  const mine = useMemo(() => claims.filter((c) => c.receiver_id === user?.id), [claims, user]);
  const activeMine = mine.find((c) => c.status === "pending" || c.status === "accepted") ?? null;
  const acceptedMine = mine.find((c) => c.status === "accepted") ?? null;
  const left = post ? timeLeft(post.pickup_until) : null;
  const closed = post ? post.status === "completed" || post.status === "cancelled" : false;
  const expired = left?.expired ?? false;

  useEffect(() => {
    if (!activeMine) setClaimQty((prev) => (Number(prev) > Number(post?.remaining ?? 0) ? "1" : prev));
  }, [activeMine, post?.remaining]);

  async function submitClaim(event: React.FormEvent) {
    event.preventDefault();
    if (!post) return;
    setActionError("");
    const numeric = Number(claimQty);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setActionError("Jumlah klaim harus lebih dari 0.");
      return;
    }
    if (numeric > Number(post.remaining)) {
      setActionError(`Sisa makanan tinggal ${qty(Number(post.remaining))} ${post.unit}.`);
      return;
    }
    setClaiming(true);
    const { error: rpcError } = await supabase().rpc("submit_claim", {
      p_post_id: post.id,
      p_quantity: numeric,
      p_note: claimNote.trim(),
    });
    setClaiming(false);
    if (rpcError) {
      setActionError(errorMessage(rpcError));
      return;
    }
    setClaimNote("");
    await load(true);
  }

  async function respond(claimId: string, action: "accept" | "reject" | "complete" | "cancel") {
    setActionError("");
    setActionBusy(`${claimId}-${action}`);
    const { error: rpcError } = await supabase().rpc("respond_claim", {
      p_claim_id: claimId,
      p_action: action,
    });
    setActionBusy(null);
    if (rpcError) {
      setActionError(errorMessage(rpcError));
      return;
    }
    await load(true);
  }

  async function closePost() {
    if (!post) return;
    setActionError("");
    setActionBusy("close-post");
    const { error: rpcError } = await supabase().rpc("close_post", { p_post_id: post.id });
    setActionBusy(null);
    if (rpcError) {
      setActionError(errorMessage(rpcError));
      return;
    }
    await load(true);
  }

  if (loading) {
    return (
      <AppShell>
        <SpinnerPage label="Memuat detail makanan..." />
      </AppShell>
    );
  }

  if (error || !post) {
    return (
      <AppShell>
        <div className="mx-auto max-w-xl rounded-[24px] border border-[var(--line)] bg-white p-8 text-center">
          <h1 className="font-display text-2xl text-[var(--ink)]">Postingan tidak bisa dibuka</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">{error || "Data tidak ditemukan."}</p>
          <Link
            href="/radar"
            className="btn mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--forest)] px-4 text-sm font-semibold text-white"
          >
            <Icon name="back" className="size-4" /> Kembali ke Radar
          </Link>
        </div>
      </AppShell>
    );
  }

  const giver = post.profiles;
  const waPhone = privateInfo?.phone?.replace(/[^0-9]/g, "").replace(/^0/, "62");

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl">
        <Link
          href="/radar"
          className="focus-ring inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-[var(--muted)] hover:text-[var(--forest)]"
        >
          <Icon name="back" className="size-4" /> Kembali ke Radar
        </Link>

        {published && (
          <div className="mt-4">
            <SuccessNote>Postingan tayang di Radar. Penerima terdekat bisa melihatnya sekarang.</SuccessNote>
          </div>
        )}

        <div className="mt-4 grid gap-5 lg:grid-cols-[1.08fr_0.92fr]">
          {/* Left: food */}
          <div className="space-y-5">
            <Card className="overflow-hidden">
              <div className="relative h-60 overflow-hidden sm:h-80">
                {post.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.photo_url} alt={post.name} className="img-cover" />
                ) : (
                  <div className="grid size-full place-items-center bg-[var(--mint)] text-[var(--forest)]">
                    <Icon name="leaf" className="size-12" />
                  </div>
                )}
                <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                  <StatusPill tone={post.status === "available" ? "green" : post.status === "reserved" ? "amber" : "neutral"}>
                    {POST_STATUS_LABEL[post.status]}
                  </StatusPill>
                  {expired && <StatusPill tone="red">Lewat batas ambil</StatusPill>}
                </div>
                <span
                  className={`absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-white backdrop-blur ${
                    left?.urgent || expired ? "bg-[var(--clay)]" : "bg-[var(--forest-deep)]/90"
                  }`}
                >
                  <Icon name="clock" className="size-3.5" /> {left?.label}
                </span>
              </div>
              <div className="p-5 md:p-6">
                <h1 className="hero-title text-[clamp(1.9rem,4vw,2.7rem)]">{post.name}</h1>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="pin" className="size-4 text-[var(--forest)]" />
                    {post.area_label ?? "Sekitar lokasi"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="clock" className="size-4 text-[var(--forest)]" />
                    Ambil sebelum {formatDate(post.pickup_until)}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  <Stat label="Jumlah awal" value={`${qty(Number(post.quantity))} ${post.unit}`} />
                  <Stat label="Sisa tersedia" value={`${qty(Number(post.remaining))} ${post.unit}`} />
                  <Stat label="Kondisi" value={CONDITION_LABEL[post.condition]} small />
                </div>

                {post.description && (
                  <p className="mt-5 text-[15px] leading-relaxed text-[var(--ink-soft)]">
                    {post.description}
                  </p>
                )}

                <dl className="mt-5 grid gap-3 rounded-2xl bg-[var(--paper-soft)] p-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      Waktu dimasak / dibeli
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[var(--ink)]">{formatDate(post.prepared_at)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      Batas waktu ambil
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[var(--ink)]">{formatDate(post.pickup_until)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      Alergen
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[var(--ink)]">
                      {post.allergens || "Tidak disebutkan"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      Status halal menurut pemberi
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[var(--ink)]">
                      {post.halal_claim === null
                        ? "Tidak disebutkan"
                        : post.halal_claim
                          ? "Halal"
                          : "Belum yakin / non-halal"}
                    </dd>
                  </div>
                </dl>

                <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[var(--muted)]">
                  <Icon name="shield" className="mt-0.5 size-3.5 shrink-0" />
                  Bantu Pangan tidak memverifikasi keamanan makanan. Periksa kondisi dan waktu
                  penyimpanan sebelum mengonsumsi.
                </p>
              </div>
            </Card>

            {/* Giver card */}
            <Card className="flex items-center gap-4 p-5">
              <Avatar src={giver?.avatar_url} name={giver?.full_name} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
                  Pemberi
                </p>
                <p className="mt-0.5 truncate font-display text-xl text-[var(--ink)]">
                  {giver?.full_name ?? "Warga"}
                </p>
              </div>
              <span className="hidden rounded-full bg-[var(--mint)] px-3 py-1.5 text-xs font-bold text-[var(--forest)] sm:inline-flex">
                Terverifikasi lewat akun
              </span>
            </Card>

            {/* Contact access */}
            {(isGiver || acceptedMine) && location ? (
              <Card className="border-[var(--mint-strong)] bg-[var(--mint)]/55 p-5 md:p-6">
                <div className="flex items-center gap-2 text-[var(--forest)]">
                  <Icon name="shield" className="size-5" />
                  <h2 className="font-bold">
                    {isGiver ? "Lokasi persis & kontak kamu" : "Alamat persis & kontak pemberi"}
                  </h2>
                </div>
                <dl className="mt-4 space-y-3 text-sm">
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">Alamat</dt>
                    <dd className="mt-0.5 font-semibold leading-relaxed text-[var(--ink)]">
                      {location.address || privateInfo?.address || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">Telepon</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--ink)]">{privateInfo?.phone || "-"}</dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${location.exact_lat},${location.exact_lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-white px-3.5 text-sm font-semibold text-[var(--ink)]"
                  >
                    <Icon name="pin" className="size-4" /> Buka di Google Maps
                  </a>
                  {!isGiver && waPhone && (
                    <a
                      href={`https://wa.me/${waPhone}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--forest)] px-3.5 text-sm font-semibold text-white"
                    >
                      <Icon name="chat" className="size-4" /> Hubungi pemberi
                    </a>
                  )}
                </div>
                {isGiver && post.status !== "completed" && post.status !== "cancelled" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-4"
                    type="button"
                    loading={actionBusy === "close-post"}
                    onClick={closePost}
                  >
                    Tutup postingan ini
                  </Button>
                )}
              </Card>
            ) : !isGiver ? (
              <Card className="flex items-start gap-3 border-dashed p-5 text-sm text-[var(--muted)]">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--sand-soft)] text-[var(--forest)]">
                  <Icon name="shield" className="size-4.5" />
                </span>
                <div>
                  <p className="font-bold text-[var(--ink)]">Alamat persis masih tersembunyi</p>
                  <p className="mt-1 leading-relaxed">
                    Alamat lengkap dan nomor telepon pemberi terbuka setelah klaim kamu disetujui.
                    Sampai saat itu, pin di Radar hanya menunjukkan lokasi perkiraan.
                  </p>
                </div>
              </Card>
            ) : null}
          </div>

          {/* Right: claim / manage */}
          <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
            {actionError && <ErrorNote>{actionError}</ErrorNote>}

            {isGiver ? (
              <Card className="overflow-hidden">
                <div className="border-b border-[var(--line)] p-5">
                  <h2 className="font-display text-2xl text-[var(--ink)]">Permintaan klaim</h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {claims.length === 0
                      ? "Belum ada yang mengklaim. Postingan tetap tampil di Radar."
                      : `${claims.filter((c) => c.status === "pending").length} menunggu keputusanmu.`}
                  </p>
                </div>
                <div className="divide-y divide-[var(--line)]">
                  {claims.length === 0 ? (
                    <div className="flex flex-col items-center px-5 py-9 text-center">
                      <span className="grid size-12 place-items-center rounded-2xl bg-[var(--mint)] text-[var(--forest)]">
                        <Icon name="activity" className="size-5" />
                      </span>
                      <p className="mt-3 text-sm font-semibold text-[var(--ink)]">Sabar sebentar</p>
                      <p className="mt-1 max-w-xs text-xs leading-relaxed text-[var(--muted)]">
                        Penerima terdekat sedang melihat Radar. Kamu akan melihat klaim masuk di sini
                        secara otomatis.
                      </p>
                    </div>
                  ) : (
                    claims.map((claim) => (
                      <div key={claim.id} className="p-4">
                        <div className="flex items-start gap-3">
                          <Avatar
                            src={claim.profiles?.avatar_url}
                            name={claim.profiles?.full_name ?? "Penerima"}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-sm font-bold text-[var(--ink)]">
                                {claim.profiles?.full_name ?? "Penerima"}
                              </p>
                              <ClaimStatusBadge status={claim.status} />
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--muted)]">
                              Minta {qty(Number(claim.quantity))} {post.unit} · {formatTime(claim.created_at)}
                            </p>
                            {claim.note && (
                              <p className="mt-2 rounded-xl bg-[var(--paper-soft)] px-3 py-2 text-sm leading-relaxed text-[var(--ink-soft)]">
                                “{claim.note}”
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2 pl-12">
                          {claim.status === "pending" && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => respond(claim.id, "accept")}
                                loading={actionBusy === `${claim.id}-accept`}
                                disabled={actionBusy !== null}
                              >
                                <Icon name="check" className="size-4" /> Setujui
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => respond(claim.id, "reject")}
                                loading={actionBusy === `${claim.id}-reject`}
                                disabled={actionBusy !== null}
                              >
                                Tolak
                              </Button>
                            </>
                          )}
                          {claim.status === "accepted" && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => respond(claim.id, "complete")}
                                loading={actionBusy === `${claim.id}-complete`}
                                disabled={actionBusy !== null}
                              >
                                <Icon name="check" className="size-4" /> Tandai selesai
                              </Button>
                              <Link
                                href={`/chat/${claim.id}`}
                                className="btn inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-white px-3.5 text-sm font-semibold text-[var(--ink)]"
                              >
                                <Icon name="chat" className="size-4" /> Chat
                              </Link>
                            </>
                          )}
                          {(claim.status === "pending" || claim.status === "rejected" || claim.status === "completed" || claim.status === "cancelled") && (
                            <Link
                              href={`/chat/${claim.id}`}
                              className="btn inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-white px-3.5 text-sm font-semibold text-[var(--ink)]"
                            >
                              <Icon name="chat" className="size-4" /> Chat
                            </Link>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            ) : activeMine ? (
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl text-[var(--ink)]">Klaim kamu</h2>
                  <ClaimStatusBadge status={activeMine.status} />
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  {activeMine.status === "pending"
                    ? `Kamu mengajukan ${qty(Number(activeMine.quantity))} ${post.unit}. Tunggu pemberi menyetujui. Alamat persis akan terbuka setelahnya.`
                    : `Disetujui untuk ${qty(Number(activeMine.quantity))} ${post.unit}. Ambil sebelum batas waktu dan koordinasi lewat chat.`}
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <Link
                    href={`/chat/${activeMine.id}`}
                    className="btn inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--forest)] px-4 text-sm font-semibold text-white"
                  >
                    <Icon name="chat" className="size-4" /> Buka chat dengan pemberi
                  </Link>
                  {(activeMine.status === "pending" || activeMine.status === "accepted") && (
                    <Button
                      variant="secondary"
                      size="md"
                      type="button"
                      loading={actionBusy === `${activeMine.id}-cancel`}
                      onClick={() => respond(activeMine.id, "cancel")}
                    >
                      Batalkan klaim
                    </Button>
                  )}
                </div>
              </Card>
            ) : closed || expired || post.status === "reserved" || Number(post.remaining) <= 0 ? (
              <Card className="p-5">
                <div className="flex items-center gap-2 text-[var(--muted)]">
                  <span className="grid size-9 place-items-center rounded-xl bg-[var(--sand-soft)]">
                    <Icon name="clock" className="size-4.5" />
                  </span>
                  <h2 className="font-display text-xl text-[var(--ink)]">Tidak tersedia untuk klaim</h2>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  {closed
                    ? "Postingan ini sudah ditutup pemberi."
                    : expired
                      ? "Batas waktu ambil sudah lewat."
                      : post.status === "reserved" || Number(post.remaining) <= 0
                        ? "Semua sisa makanan sudah dipesan penerima lain."
                        : "Belum ada sisa yang bisa diklaim."}
                </p>
                {mine.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {mine.slice(0, 2).map((c) => (
                      <Link
                        key={c.id}
                        href={`/chat/${c.id}`}
                        className="btn flex h-11 items-center justify-between rounded-xl border border-[var(--line-strong)] bg-white px-3.5 text-sm font-semibold text-[var(--ink)]"
                      >
                        <span>Klaim {qty(Number(c.quantity))} {post.unit}</span>
                        <ClaimStatusBadge status={c.status} />
                      </Link>
                    ))}
                  </div>
                )}
              </Card>
            ) : (
              <Card className="p-5">
                <h2 className="font-display text-2xl text-[var(--ink)]">Ajukan klaim</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
                  Ambil sesuai kebutuhan. Pemberi akan menyetujui atau menolak permintaanmu.
                </p>
                <form onSubmit={submitClaim} className="mt-5 space-y-4">
                  <Field
                    label={`Jumlah (${post.unit})`}
                    htmlFor="claim_qty"
                    hint={`Maks ${qty(Number(post.remaining))}`}
                    required
                  >
                    <Input
                      id="claim_qty"
                      type="number"
                      inputMode="decimal"
                      min="0.5"
                      max={Number(post.remaining)}
                      step="0.5"
                      value={claimQty}
                      onChange={(e) => setClaimQty(e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Pesan singkat untuk pemberi" htmlFor="claim_note" hint="Opsional">
                    <Textarea
                      id="claim_note"
                      value={claimNote}
                      onChange={(e) => setClaimNote(e.target.value)}
                      placeholder="Contoh: Saya bisa ambil jam 5 sore."
                      maxLength={200}
                    />
                  </Field>
                  <Button type="submit" size="lg" className="w-full" loading={claiming}>
                    Kirim permintaan klaim
                  </Button>
                  <p className="text-center text-xs leading-relaxed text-[var(--muted)]">
                    Satu klaim aktif per postingan. Batalkan klaim untuk mengubah jumlah.
                  </p>
                </form>
              </Card>
            )}

            {!isGiver && mine.length > 0 && activeMine && (
              <Card className="p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                  Riwayat klaimmu di sini
                </h3>
                <div className="mt-2 space-y-1.5">
                  {mine.map((c) => (
                    <div key={c.id} className="flex items-center justify-between text-sm">
                      <span className="text-[var(--ink-soft)]">
                        {qty(Number(c.quantity))} {post.unit} · {formatTime(c.created_at)}
                      </span>
                      <ClaimStatusBadge status={c.status} />
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {!isGiver && (
              <p className="px-1 text-xs leading-relaxed text-[var(--muted)]">
                Dengan mengklaim, kamu setuju mengambil sesuai waktu yang disepakati dan tidak
                membagikan alamat pemberi ke orang lain.
              </p>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Stat({ label, value, small = false }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-2xl bg-[var(--paper-soft)] p-3.5">
      <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--muted)]">{label}</p>
      <p className={`mt-1 font-bold leading-snug text-[var(--ink)] ${small ? "text-sm" : "text-lg"}`}>
        {value}
      </p>
    </div>
  );
}
