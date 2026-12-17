"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { PhotoPicker } from "@/components/photo-picker";
import { Icon } from "@/components/icons";
import {
  Avatar,
  Button,
  Card,
  ErrorNote,
  Field,
  Input,
  SpinnerPage,
  SuccessNote,
  Textarea,
} from "@/components/ui";
import { uploadImage } from "@/lib/image";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/utils";

type ProfileForm = {
  full_name: string;
  phone: string;
  address: string;
  avatar_url: string;
};

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState<ProfileForm>({
    full_name: "",
    phone: "",
    address: "",
    avatar_url: "",
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [welcome, setWelcome] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("welcome")) {
      setWelcome(true);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    (async () => {
      const [{ data: profile }, { data: priv }] = await Promise.all([
        supabase().from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle(),
        supabase().from("profile_private").select("phone, address").eq("user_id", user.id).maybeSingle(),
      ]);
      if (!alive) return;
      setForm({
        full_name: profile?.full_name ?? "",
        phone: priv?.phone ?? "",
        address: priv?.address ?? "",
        avatar_url: profile?.avatar_url ?? "",
      });
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [user]);

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview(null);
      return;
    }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  async function onAvatarPick(file: File | null) {
    setAvatarFile(file);
    setSaved(false);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!user) return;
    setError("");
    setSaved(false);
    setWelcome(false);

    if (form.full_name.trim().length < 2) {
      setError("Nama minimal 2 karakter.");
      return;
    }
    if (!/^[0-9+\-\s()]{8,20}$/.test(form.phone.trim())) {
      setError("Nomor telepon tidak valid. Gunakan 8–20 angka.");
      return;
    }
    if (form.address.trim().length < 8) {
      setError("Alamat terlalu singkat. Tulis alamat yang bisa ditemukan penerima.");
      return;
    }

    setSaving(true);
    try {
      let avatarUrl = form.avatar_url;
      if (avatarFile) {
        const uploaded = await uploadImage("avatars", avatarFile);
        avatarUrl = uploaded.url ?? avatarUrl;
      }

      const { error: profileError } = await supabase()
        .from("profiles")
        .upsert(
          { id: user.id, full_name: form.full_name.trim(), avatar_url: avatarUrl || null },
          { onConflict: "id" },
        );
      if (profileError) throw profileError;

      const { error: privError } = await supabase()
        .from("profile_private")
        .upsert(
          { user_id: user.id, phone: form.phone.trim(), address: form.address.trim(), updated_at: new Date().toISOString() },
          { onConflict: "user_id" },
        );
      if (privError) throw privError;

      setForm((prev) => ({ ...prev, avatar_url: avatarUrl }));
      setAvatarFile(null);
      setSaved(true);
      window.dispatchEvent(new Event("profile-updated"));
      if (welcome) {
        router.replace("/radar");
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const shownAvatar = avatarPreview ?? (form.avatar_url || null);

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--clay)]">Akun kamu</p>
        <h1 className="hero-title mt-2 text-[clamp(2rem,4.5vw,2.9rem)]">Profil</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[var(--muted)]">
          Empat data ini wajib lengkap sebelum kamu bisa membagikan makanan. Alamat dan telepon
          hanya terbuka untuk penerima yang klaimnya kamu setujui.
        </p>

        {welcome && (
          <div className="mt-5">
            <SuccessNote>
              Akun berhasil dibuat. Lengkapi profil dulu, lalu mulai bagikan makanan pertamamu.
            </SuccessNote>
          </div>
        )}

        {loading ? (
          <SpinnerPage />
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-5">
            <Card className="p-5 md:p-6">
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
                <PhotoPicker
                  preview={shownAvatar}
                  onPick={onAvatarPick}
                  shape="circle"
                  label="Unggah foto"
                  hint=""
                  className="w-28 shrink-0"
                />
                <div>
                  <h2 className="font-display text-xl text-[var(--ink)]">Foto profil</h2>
                  <p className="mt-1 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
                    Foto asli membantu penerima mengenali pemberi. Jangan pakai foto orang lain.
                  </p>
                  {!shownAvatar && (
                    <p className="mt-2 text-xs font-semibold text-[var(--clay)]">Foto belum dipilih.</p>
                  )}
                </div>
              </div>
            </Card>

            <Card className="space-y-5 p-5 md:p-6">
              <div className="flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-xl bg-[var(--mint)] text-[var(--forest)]">
                  <Icon name="user" className="size-5" />
                </span>
                <h2 className="font-display text-xl text-[var(--ink)]">Data pemberi</h2>
              </div>

              {error && <ErrorNote>{error}</ErrorNote>}
              {saved && <SuccessNote>Profil berhasil disimpan.</SuccessNote>}

              <Field label="Nama lengkap atau nama panggilan" htmlFor="full_name" required>
                <Input
                  id="full_name"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Contoh: Bu Sari"
                  autoComplete="name"
                  required
                />
              </Field>
              <Field label="Nomor telepon" htmlFor="phone" hint="Untuk koordinasi setelah klaim disetujui" required>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="08xx-xxxx-xxxx"
                  autoComplete="tel"
                  required
                />
              </Field>
              <Field label="Alamat lengkap" htmlFor="address" hint="Nama jalan, nomor, kelurahan, kota" required>
                <Textarea
                  id="address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Contoh: Jl. Darmo Kali No. 24, Wonokromo, Surabaya"
                  autoComplete="street-address"
                  required
                />
              </Field>
              <Button type="submit" size="lg" className="w-full sm:w-auto" loading={saving}>
                <Icon name="check" className="size-4" />
                Simpan profil
              </Button>
            </Card>
          </form>
        )}

        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-[22px] border border-[var(--line)] bg-[var(--paper-soft)] p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Avatar src={shownAvatar} name={form.full_name || "Profil"} size="sm" />
            <div>
              <p className="text-sm font-bold text-[var(--ink)]">{user?.email}</p>
              <p className="text-xs text-[var(--muted)]">Masuk dengan email</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={signOut} type="button">
            <Icon name="logout" className="size-4" />
            Keluar
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
