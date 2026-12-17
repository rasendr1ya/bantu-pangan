"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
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
import { ClaimStatusBadge } from "@/components/claim-status-badge";
import { CONDITION_LABEL, POST_STATUS_LABEL } from "@/lib/constants";
import { supabase } from "@/lib/supabase";
import type { Claim, FoodPost } from "@/lib/types";
import { cn, errorMessage, formatDate, qty, timeLeft } from "@/lib/utils";

type ClaimRow = Claim & {
  food_posts?: (FoodPost & { profiles?: { full_name: string | null; avatar_url: string | null } | null }) | null;
};

export default function ActivityPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"posts" | "claims">("posts");
  const [posts, setPosts] = useState<FoodPost[]>([]);
  const [claims, setClaims] = useState<ClaimRow[]>([]);
  const [incoming, setIncoming] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!user) return;
      if (!silent) setLoading(true);
      const [{ data: postData, error: postErr }, { data: claimData, error: claimErr }] =
        await Promise.all([
          supabase()
            .from("food_posts")
            .select("*")
            .eq("giver_id", user.id)
            .order("created_at", { ascending: false }),
          supabase()
            .from("claims")
            .select("*")
            .eq("receiver_id", user.id)
            .order("created_at", { ascending: false }),
        ]);

      if (postErr || claimErr) {
        setError(errorMessage(postErr ?? claimErr));
        setLoading(false);
        return;
      }
      const myPosts = (postData as FoodPost[]) ?? [];
      const myClaims = (claimData as Claim[]) ?? [];
      setPosts(myPosts);

      const claimedPostIds = Array.from(new Set(myClaims.map((c) => c.post_id)));
      let claimedPosts: FoodPost[] = [];
      if (claimedPostIds.length > 0) {
        const { data: cp } = await supabase().from("food_posts").select("*").in("id", claimedPostIds);
        claimedPosts = (cp as FoodPost[]) ?? [];
      }
      const giverIds = Array.from(new Set(claimedPosts.map((p) => p.giver_id)));
      let profileMap: Record<string, { id: string; full_name: string | null; avatar_url: string | null }> = {};
      if (giverIds.length > 0) {
        const { data: profs } = await supabase()
          .from("profiles")
          .select("id, full_name, avatar_url")
          .in("id", giverIds);
        profileMap = Object.fromEntries(
          ((profs as Array<{ id: string; full_name: string | null; avatar_url: string | null }>) ?? []).map((p) => [
            p.id,
            p,
          ]),
        );
      }
      const postMap = Object.fromEntries(claimedPosts.map((p) => [p.id, p]));
      setClaims(
        myClaims.map((claim) => {
          const post = postMap[claim.post_id];
          return {
            ...claim,
            food_posts: post ? { ...post, profiles: profileMap[post.giver_id] ?? null } : null,
          };
        }),
      );

      const postIds = myPosts.map((p) => p.id);
      if (postIds.length > 0) {
        const { data: incomingData } = await supabase()
          .from("claims")
          .select("*")
          .in("post_id", postIds)
          .in("status", ["pending", "accepted"]);
        setIncoming((incomingData as Claim[]) ?? []);
      } else {
        setIncoming([]);
      }
      setError("");
      setLoading(false);
    },
    [user],
  );

  useEffect(() => {
    if (!user) return;
    load();
    const channel = supabase()
      .channel("activity-stream")
      .on("postgres_changes", { event: "*", schema: "public", table: "claims" }, () => load(true))
      .on("postgres_changes", { event: "*", schema: "public", table: "food_posts" }, () => load(true))
      .subscribe();
    return () => {
      supabase().removeChannel(channel);
    };
  }, [user, load]);

  const pendingByPost = useMemo(() => {
    const map: Record<string, { pending: number; accepted: number }> = {};
    for (const claim of incoming) {
      map[claim.post_id] ??= { pending: 0, accepted: 0 };
      if (claim.status === "pending") map[claim.post_id].pending += 1;
      if (claim.status === "accepted") map[claim.post_id].accepted += 1;
    }
    return map;
  }, [incoming]);

  const pendingTotal = incoming.filter((c) => c.status === "pending").length;
  const acceptedClaims = claims.filter((c) => c.status === "accepted");

  async function cancelClaim(claimId: string) {
    setError("");
    setBusy(claimId);
    const { error: rpcError } = await supabase().rpc("respond_claim", {
      p_claim_id: claimId,
      p_action: "cancel",
    });
    setBusy(null);
    if (rpcError) {
      setError(errorMessage(rpcError));
      return;
    }
    await load(true);
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--clay)]">Ringkasan</p>
            <h1 className="hero-title mt-2 text-[clamp(2rem,4.5vw,3rem)]">Aktivitas</h1>
            <p className="mt-2 text-[15px] text-[var(--muted)]">
              Postingan yang kamu bagikan dan klaim yang kamu ajukan.
            </p>
          </div>
          <Link
            href="/food/new"
            className="btn inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--forest)] px-4 text-sm font-semibold text-white"
          >
            <Icon name="plus" className="size-4" /> Bagikan makanan
          </Link>
        </div>

        {acceptedClaims.length > 0 && (
          <div className="mt-5 flex flex-col gap-2 rounded-[20px] border border-[var(--mint-strong)] bg-[var(--mint)]/70 p-4 sm:flex-row sm:items-center">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-[var(--forest)]">
              <Icon name="check" className="size-4.5" />
            </span>
            <p className="flex-1 text-sm font-medium text-[var(--forest-deep)]">
              {acceptedClaims.length} klaim sudah disetujui. Buka detail untuk melihat alamat persis
              dan lanjutkan chat.
            </p>
            <Button variant="secondary" size="sm" onClick={() => setTab("claims")} type="button">
              Lihat klaim
            </Button>
          </div>
        )}

        {error && <div className="mt-5"><ErrorNote>{error}</ErrorNote></div>}

        <div className="mt-6 inline-flex rounded-full border border-[var(--line)] bg-white p-1">
          <button
            type="button"
            onClick={() => setTab("posts")}
            className={cn(
              "pill-tab relative inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-bold",
              tab === "posts" ? "bg-[var(--forest)] text-white" : "text-[var(--muted)]",
            )}
          >
            Postingan saya
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px]",
                tab === "posts" ? "bg-white/18 text-white" : "bg-[var(--sand-soft)] text-[var(--muted)]",
              )}
            >
              {posts.length}
            </span>
            {pendingTotal > 0 && tab !== "posts" && (
              <span className="size-2 rounded-full bg-[var(--clay)]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab("claims")}
            className={cn(
              "pill-tab inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-bold",
              tab === "claims" ? "bg-[var(--forest)] text-white" : "text-[var(--muted)]",
            )}
          >
            Klaim saya
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px]",
                tab === "claims" ? "bg-white/18 text-white" : "bg-[var(--sand-soft)] text-[var(--muted)]",
              )}
            >
              {claims.length}
            </span>
          </button>
        </div>

        {loading ? (
          <div className="mt-6 flex items-center justify-center gap-2 rounded-[24px] border border-[var(--line)] bg-white py-16 text-sm text-[var(--muted)]">
            <Spinner className="size-4" /> Memuat aktivitas...
          </div>
        ) : tab === "posts" ? (
          <div className="mt-5 space-y-4">
            {posts.length === 0 ? (
              <EmptyState
                icon="heart"
                title="Belum ada postingan"
                body="Punya makanan layak yang bisa diselamatkan hari ini? Bagikan dan biarkan tetangga terdekat menemukannya di Radar."
                action={
                  <Link
                    href="/food/new"
                    className="btn inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--forest)] px-4 text-sm font-semibold text-white"
                  >
                    <Icon name="plus" className="size-4" /> Posting makanan pertama
                  </Link>
                }
              />
            ) : (
              posts.map((post) => {
                const counts = pendingByPost[post.id] ?? { pending: 0, accepted: 0 };
                const left = timeLeft(post.pickup_until);
                const expired = left.expired && (post.status === "available" || post.status === "reserved");
                return (
                  <Card key={post.id} className="overflow-hidden">
                    <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                      <Link
                        href={`/food/${post.id}`}
                        className="block aspect-[4/3] w-full shrink-0 overflow-hidden rounded-2xl bg-[var(--sand)] sm:size-28 sm:aspect-auto"
                      >
                        {post.photo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={post.photo_url} alt={post.name} className="img-cover" />
                        ) : null}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusPill
                            tone={
                              expired || post.status === "cancelled"
                                ? "neutral"
                                : post.status === "completed"
                                  ? "blue"
                                  : post.status === "reserved"
                                    ? "amber"
                                    : "green"
                            }
                          >
                            {expired ? "Lewat batas" : POST_STATUS_LABEL[post.status]}
                          </StatusPill>
                          {counts.pending > 0 && (
                            <StatusPill tone="clay">
                              {counts.pending} klaim menunggu
                            </StatusPill>
                          )}
                          {counts.accepted > 0 && (
                            <StatusPill tone="green">{counts.accepted} disetujui</StatusPill>
                          )}
                        </div>
                        <Link href={`/food/${post.id}`} className="focus-ring block">
                          <h2 className="mt-2 line-clamp-1 font-display text-xl text-[var(--ink)]">
                            {post.name}
                          </h2>
                        </Link>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                          Sisa{" "}
                          <strong className="text-[var(--ink)]">
                            {qty(Number(post.remaining))} {post.unit}
                          </strong>{" "}
                          dari {qty(Number(post.quantity))} · {CONDITION_LABEL[post.condition]}
                        </p>
                        <p className="mt-1 text-xs text-[var(--muted)]">
                          Batas ambil {formatDate(post.pickup_until)}
                          {!left.expired && ` · ${left.label}`}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2 sm:flex-col">
                        <Link
                          href={`/food/${post.id}`}
                          className="btn inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--forest)] px-3.5 text-sm font-semibold text-white sm:flex-none"
                        >
                          Kelola <Icon name="arrow" className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {claims.length === 0 ? (
              <EmptyState
                icon="radar"
                title="Belum ada klaim"
                body="Buka Radar, temukan makanan layak di sekitarmu, lalu ajukan klaim. Klaim yang disetujui muncul di sini beserta alamat persis."
                action={
                  <Link
                    href="/radar"
                    className="btn inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--forest)] px-4 text-sm font-semibold text-white"
                  >
                    <Icon name="radar" className="size-4" /> Buka Radar
                  </Link>
                }
              />
            ) : (
              claims.map((claim) => {
                const post = claim.food_posts;
                return (
                  <Card key={claim.id} className="overflow-hidden">
                    <div className="flex flex-col gap-4 p-4 sm:flex-row">
                      <Link
                        href={`/food/${claim.post_id}`}
                        className="block aspect-[4/3] w-full shrink-0 overflow-hidden rounded-2xl bg-[var(--sand)] sm:size-28 sm:aspect-auto"
                      >
                        {post?.photo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={post.photo_url} alt={post.name} className="img-cover" />
                        ) : null}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <ClaimStatusBadge status={claim.status} />
                          <span className="text-xs text-[var(--muted)]">{formatDate(claim.created_at)}</span>
                        </div>
                        <Link href={`/food/${claim.post_id}`} className="focus-ring block">
                          <h2 className="mt-2 line-clamp-1 font-display text-xl text-[var(--ink)]">
                            {post?.name ?? "Postingan"}
                          </h2>
                        </Link>
                        <div className="mt-1.5 flex items-center gap-2 text-sm text-[var(--muted)]">
                          <Avatar
                            src={post?.profiles?.avatar_url}
                            name={post?.profiles?.full_name}
                            size="xs"
                          />
                          <span className="truncate">{post?.profiles?.full_name ?? "Pemberi"}</span>
                          <span>·</span>
                          <span className="shrink-0 font-semibold text-[var(--ink)]">
                            {qty(Number(claim.quantity))} {post?.unit ?? "porsi"}
                          </span>
                        </div>
                        {claim.status === "accepted" && post?.pickup_until && (
                          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--mint)] px-2.5 py-1 text-xs font-bold text-[var(--forest)]">
                            <Icon name="pin" className="size-3.5" /> Alamat persis terbuka di detail
                          </p>
                        )}
                        {claim.status === "pending" && (
                          <p className="mt-2 text-xs text-[var(--muted)]">
                            Menunggu pemberi menyetujui permintaanmu.
                          </p>
                        )}
                        {claim.status === "rejected" && (
                          <p className="mt-2 text-xs text-[var(--muted)]">
                            Pemberi menolak klaim ini. Coba makanan lain di Radar.
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                        {(claim.status === "accepted" || claim.status === "pending") && (
                          <Link
                            href={`/chat/${claim.id}`}
                            className="btn inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--forest)] px-3.5 text-sm font-semibold text-white"
                          >
                            <Icon name="chat" className="size-4" /> Chat
                          </Link>
                        )}
                        <Link
                          href={`/food/${claim.post_id}`}
                          className="btn inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-white px-3.5 text-sm font-semibold text-[var(--ink)]"
                        >
                          Detail
                        </Link>
                        {(claim.status === "pending" || claim.status === "accepted") && (
                          <Button
                            variant="danger"
                            size="sm"
                            type="button"
                            loading={busy === claim.id}
                            onClick={() => cancelClaim(claim.id)}
                          >
                            Batalkan
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
