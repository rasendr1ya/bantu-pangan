"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthFrame } from "@/components/auth-frame";
import { Icon } from "@/components/icons";
import { Button, ErrorNote } from "@/components/ui";
import { DEMO_ACCOUNTS, signInDemo } from "@/lib/demo";
import { errorMessage } from "@/lib/utils";

export default function DemoPage() {
  const router = useRouter();
  const [busy, setBusy] = useState<"sari" | "andi" | null>(null);
  const [error, setError] = useState("");

  async function enter(key: "sari" | "andi") {
    setError("");
    setBusy(key);
    try {
      if (key === "andi") {
        await signInDemo("sari");
      }
      await signInDemo(key);
      router.replace("/radar");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  }

  return (
    <AuthFrame
      title="Coba akun demo."
      subtitle="Dua akun fiktif untuk menjalankan skenario presentasi. Data 8–10 postingan contoh di sekitar Surabaya akan dibuat otomatis."
      footer={
        <>
          Sudah punya akun sendiri?{" "}
          <Link href="/login" className="font-bold text-[var(--forest)] hover:underline">
            Masuk
          </Link>
        </>
      }
    >
      <div className="space-y-3">
        {error && <ErrorNote>{error}</ErrorNote>}

        <button
          type="button"
          onClick={() => enter("sari")}
          disabled={busy !== null}
          className="focus-ring group flex w-full items-center gap-4 rounded-[22px] border border-[var(--line)] bg-white p-4 text-left transition-[border-color,box-shadow,transform] duration-200 hover:border-[var(--forest)] hover:shadow-[var(--shadow-soft)] active:scale-[0.99] disabled:opacity-60"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={DEMO_ACCOUNTS.sari.avatar}
            alt=""
            className="size-14 rounded-2xl object-cover"
          />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="font-display text-xl text-[var(--ink)]">Bu Sari</span>
              <span className="rounded-full bg-[var(--lime)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--forest-deep)]">
                Pemberi
              </span>
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-[var(--muted)]">
              {DEMO_ACCOUNTS.sari.email} · sudah punya 8 postingan contoh
            </span>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[var(--forest)]">
              {busy === "sari" ? "Menyiapkan akun..." : "Masuk sebagai Bu Sari"}
              <Icon name="arrow" className="size-3.5" />
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => enter("andi")}
          disabled={busy !== null}
          className="focus-ring group flex w-full items-center gap-4 rounded-[22px] border border-[var(--line)] bg-white p-4 text-left transition-[border-color,box-shadow,transform] duration-200 hover:border-[var(--forest)] hover:shadow-[var(--shadow-soft)] active:scale-[0.99] disabled:opacity-60"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={DEMO_ACCOUNTS.andi.avatar}
            alt=""
            className="size-14 rounded-2xl object-cover"
          />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="font-display text-xl text-[var(--ink)]">Andi Pratama</span>
              <span className="rounded-full bg-[var(--clay-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#9c4a1f]">
                Penerima
              </span>
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-[var(--muted)]">
              {DEMO_ACCOUNTS.andi.email} · untuk mencoba Radar dan klaim
            </span>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[var(--forest)]">
              {busy === "andi" ? "Menyiapkan akun..." : "Masuk sebagai Andi"}
              <Icon name="arrow" className="size-3.5" />
            </span>
          </span>
        </button>

        <div className="rounded-[18px] bg-[var(--paper-soft)] p-4 text-xs leading-relaxed text-[var(--muted)]">
          <p className="font-bold text-[var(--ink-soft)]">Tips presentasi 2 perangkat</p>
          <p className="mt-1">
            Masuk sebagai Bu Sari di laptop, lalu Andi di HP (atau jendela incognito). Untuk
            mengulang demo dari awal, buat klaim baru di postingan lain atau hubungi admin demo.
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          type="button"
          onClick={() => router.push("/register")}
          className="w-full"
        >
          Atau daftar akun baru sendiri
        </Button>
      </div>
    </AuthFrame>
  );
}
