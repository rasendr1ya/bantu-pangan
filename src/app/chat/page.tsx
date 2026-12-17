"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { ClaimStatusBadge } from "@/components/claim-status-badge";
import { Icon } from "@/components/icons";
import { Avatar, EmptyState, ErrorNote, Spinner } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import type { Message } from "@/lib/types";
import { errorMessage, formatTime } from "@/lib/utils";

type ChatRow = {
  id: string;
  post_id: string;
  receiver_id: string;
  quantity: number;
  status: "pending" | "accepted" | "rejected" | "cancelled" | "completed";
  created_at: string;
  food_posts?: {
    name: string;
    photo_url: string | null;
    giver_id: string;
    unit: string;
    giver?: { full_name: string | null; avatar_url: string | null } | null;
  } | null;
  receiver?: { full_name: string | null; avatar_url: string | null } | null;
};

export default function ChatListPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<ChatRow[]>([]);
  const [lastMessages, setLastMessages] = useState<Record<string, Message>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    let alive = true;
    (async () => {
      const { data, error: fetchError } = await supabase()
        .from("claims")
        .select("id, post_id, receiver_id, quantity, status, created_at")
        .order("created_at", { ascending: false });
      if (!alive) return;
      if (fetchError) {
        setError(errorMessage(fetchError));
        setLoading(false);
        return;
      }
      const baseClaims = (data as Array<Omit<ChatRow, "food_posts" | "receiver">>) ?? [];
      const postIds = Array.from(new Set(baseClaims.map((c) => c.post_id)));
      let posts: Array<{ id: string; name: string; photo_url: string | null; giver_id: string; unit: string }> = [];
      if (postIds.length > 0) {
        const { data: postData } = await supabase()
          .from("food_posts")
          .select("id, name, photo_url, giver_id, unit")
          .in("id", postIds);
        posts = (postData as typeof posts) ?? [];
      }
      const userIds = Array.from(
        new Set([...baseClaims.map((c) => c.receiver_id), ...posts.map((p) => p.giver_id)]),
      );
      let profileMap: Record<string, { full_name: string | null; avatar_url: string | null }> = {};
      if (userIds.length > 0) {
        const { data: profs } = await supabase()
          .from("profiles")
          .select("id, full_name, avatar_url")
          .in("id", userIds);
        profileMap = Object.fromEntries(
          ((profs as Array<{ id: string; full_name: string | null; avatar_url: string | null }>) ?? []).map((p) => [p.id, p]),
        );
      }
      const postMap = Object.fromEntries(posts.map((p) => [p.id, p]));
      const list: ChatRow[] = baseClaims.map((claim) => {
        const post = postMap[claim.post_id];
        return {
          ...claim,
          food_posts: post
            ? { ...post, giver: profileMap[post.giver_id] ?? null }
            : null,
          receiver: profileMap[claim.receiver_id] ?? null,
        };
      });
      if (!alive) return;
      setRows(list);

      if (list.length > 0) {
        const { data: msgs } = await supabase()
          .from("messages")
          .select("*")
          .in(
            "claim_id",
            list.map((r) => r.id),
          )
          .order("created_at", { ascending: false })
          .limit(200);
        if (!alive) return;
        const latest: Record<string, Message> = {};
        for (const msg of (msgs as Message[]) ?? []) {
          if (!latest[msg.claim_id]) latest[msg.claim_id] = msg;
        }
        setLastMessages(latest);
      }
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [user]);

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      const aTime = lastMessages[a.id]?.created_at ?? a.created_at;
      const bTime = lastMessages[b.id]?.created_at ?? b.created_at;
      return new Date(bTime).getTime() - new Date(aTime).getTime();
    });
  }, [rows, lastMessages]);

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--forest)]">
          Koordinasi pengambilan
        </p>
        <h1 className="hero-title mt-2 text-[clamp(2rem,4.5vw,3rem)]">Percakapan</h1>
        <p className="mt-2 text-[15px] text-[var(--muted)]">
          Satu ruang chat per klaim. Terbuka sejak klaim diajukan, hanya untuk pemberi dan penerima.
        </p>

        {error && <div className="mt-5"><ErrorNote>{error}</ErrorNote></div>}

        <div className="mt-6 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-[22px] border border-[var(--line)] bg-white py-14 text-sm text-[var(--muted)]">
              <Spinner className="size-4" /> Memuat percakapan...
            </div>
          ) : sorted.length === 0 ? (
            <EmptyState
              icon="chat"
              title="Belum ada percakapan"
              body="Chat muncul otomatis saat kamu mengajukan klaim atau menerima klaim di postinganmu."
              action={
                <Link
                  href="/radar"
                  className="btn inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--forest)] px-4 text-sm font-semibold text-white"
                >
                  <Icon name="radar" className="size-4" /> Cari makanan di Radar
                </Link>
              }
            />
          ) : (
            sorted.map((row) => {
              const isGiver = row.food_posts?.giver_id === user?.id;
              const other = isGiver ? row.receiver : row.food_posts?.giver;
              const last = lastMessages[row.id];
              const preview = last
                ? last.type === "image"
                  ? "Mengirim foto"
                  : last.type === "location"
                    ? "Membagikan lokasi"
                    : last.body ?? ""
                : "Belum ada pesan. Mulai obrolan.";
              return (
                <Link
                  key={row.id}
                  href={`/chat/${row.id}`}
                  className="focus-ring group flex items-center gap-3.5 rounded-[22px] border border-[var(--line)] bg-white p-3.5 transition-[border-color,box-shadow] duration-200 hover:border-[var(--line-strong)] hover:shadow-[var(--shadow-soft)] sm:p-4"
                >
                  <div className="relative shrink-0">
                    <div className="size-14 overflow-hidden rounded-2xl bg-[var(--sand)]">
                      {row.food_posts?.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={row.food_posts.photo_url} alt="" className="img-cover" />
                      ) : null}
                    </div>
                    <span className="absolute -bottom-2 -right-2 rounded-full border-2 border-white bg-white">
                      <Avatar src={other?.avatar_url} name={other?.full_name} size="xs" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="truncate text-[15px] font-bold text-[var(--ink)]">
                        {other?.full_name ?? (isGiver ? "Penerima" : "Pemberi")}
                      </h2>
                      <span className="shrink-0 text-[11px] font-medium text-[var(--muted)]">
                        {formatTime(last?.created_at ?? row.created_at)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                      {row.food_posts?.name ?? "Postingan"} · {Number(row.quantity)} {row.food_posts?.unit ?? "porsi"}
                    </p>
                    <p className="mt-1.5 flex items-center gap-2 text-sm">
                      <span className="truncate text-[var(--muted)]">{preview}</span>
                    </p>
                  </div>
                  <div className="hidden shrink-0 sm:block">
                    <ClaimStatusBadge status={row.status} />
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </AppShell>
  );
}
