"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { Icon } from "@/components/icons";
import { PhotoPicker } from "@/components/photo-picker";
import {
  Button,
  Card,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  Select,
  SpinnerPage,
  Textarea,
} from "@/components/ui";
import { CONDITION_HINT, CONDITION_LABEL, UNITS } from "@/lib/constants";
import { uploadImage } from "@/lib/image";
import { supabase } from "@/lib/supabase";
import type { FoodCondition } from "@/lib/types";
import { errorMessage, shiftCoords } from "@/lib/utils";

const LocationPicker = dynamic(() => import("@/components/map/location-picker"), {
  ssr: false,
  loading: () => (
    <div className="grid h-64 place-items-center rounded-[22px] border border-[var(--line-strong)] bg-[var(--sand-soft)] text-sm font-medium text-[var(--muted)]">
      Memuat peta...
    </div>
  ),
});

function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

type ProfileCheck = {
  loading: boolean;
  complete: boolean;
  missing: string[];
};

export default function NewFoodPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileCheck>({ loading: true, complete: false, missing: [] });

  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("6");
  const [unit, setUnit] = useState("porsi");
  const [condition, setCondition] = useState<FoodCondition>("baru_dimasak");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [preparedAt, setPreparedAt] = useState("");
  const [pickupUntil, setPickupUntil] = useState("");
  const [description, setDescription] = useState("");
  const [allergens, setAllergens] = useState("");
  const [halal, setHalal] = useState("");
  const [areaLabel, setAreaLabel] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const now = new Date();
    const until = new Date(now.getTime() + 4 * 60 * 60 * 1000);
    setPreparedAt(toLocalInput(now));
    setPickupUntil(toLocalInput(until));
  }, []);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    (async () => {
      const [{ data: p }, { data: priv }] = await Promise.all([
        supabase().from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle(),
        supabase().from("profile_private").select("phone, address").eq("user_id", user.id).maybeSingle(),
      ]);
      if (!alive) return;
      const missing: string[] = [];
      if (!p?.full_name?.trim()) missing.push("nama");
      if (!priv?.phone?.trim()) missing.push("nomor telepon");
      if (!priv?.address?.trim()) missing.push("alamat");
      if (!p?.avatar_url) missing.push("foto profil");
      setProfile({ loading: false, complete: missing.length === 0, missing });
    })();
    return () => {
      alive = false;
    };
  }, [user]);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const derivedArea = useMemo(() => {
    if (areaLabel.trim()) return areaLabel.trim();
    if (address.trim()) {
      const parts = address.split(",").map((s) => s.trim()).filter(Boolean);
      return parts.slice(-2).join(", ") || "Sekitar lokasi";
    }
    return "Sekitar lokasi";
  }, [areaLabel, address]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!user) return;
    setError("");

    if (name.trim().length < 3) return setError("Nama makanan minimal 3 karakter.");
    if (!photo) return setError("Foto makanan wajib diunggah.");
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) return setError("Jumlah harus lebih dari 0.");
    if (!preparedAt || !pickupUntil) return setError("Waktu masak dan batas ambil wajib diisi.");
    const prepared = new Date(preparedAt);
    const until = new Date(pickupUntil);
    if (prepared.getTime() > Date.now() + 10 * 60 * 1000) return setError("Waktu dimasak tidak boleh di masa depan.");
    if (until.getTime() <= Date.now()) return setError("Batas waktu ambil harus setelah waktu sekarang.");
    if (until.getTime() <= prepared.getTime()) return setError("Batas ambil harus setelah waktu dimasak.");
    if (!coords) return setError("Pilih lokasi persis dengan mengetuk peta atau GPS.");
    if (address.trim().length < 8) return setError("Tulis alamat teks yang bisa dipahami penerima.");
    if (!agreed) return setError("Centang pernyataan kelayakan makanan dulu.");

    setSubmitting(true);
    let createdId: string | null = null;
    try {
      const uploaded = await uploadImage("food-photos", photo);
      const approx = shiftCoords(coords.lat, coords.lng, 100 + Math.random() * 200, Math.random() * 360);

      const { data: post, error: postError } = await supabase()
        .from("food_posts")
        .insert({
          giver_id: user.id,
          name: name.trim(),
          photo_url: uploaded.url,
          quantity: qty,
          remaining: qty,
          unit,
          condition,
          prepared_at: prepared.toISOString(),
          pickup_until: until.toISOString(),
          description: description.trim() || null,
          allergens: allergens.trim() || null,
          halal_claim: halal === "" ? null : halal === "true",
          area_label: derivedArea,
          approx_lat: approx.lat,
          approx_lng: approx.lng,
          status: "available",
        })
        .select("id")
        .single();
      if (postError) throw postError;
      createdId = post.id;

      const { error: locError } = await supabase().from("post_locations").insert({
        post_id: post.id,
        exact_lat: coords.lat,
        exact_lng: coords.lng,
        address: address.trim(),
      });
      if (locError) throw locError;

      router.replace(`/food/${post.id}?published=1`);
    } catch (err) {
      if (createdId) {
        await supabase().from("food_posts").delete().eq("id", createdId);
      }
      setError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <Link
          href="/radar"
          className="focus-ring inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-[var(--muted)] hover:text-[var(--forest)]"
        >
          <Icon name="back" className="size-4" /> Kembali ke Radar
        </Link>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--clay)]">Bagikan makanan</p>
            <h1 className="hero-title mt-2 text-[clamp(2rem,4.6vw,3rem)]">Posting makanan</h1>
          </div>
          <span className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-[var(--mint)] px-3 py-1.5 text-xs font-bold text-[var(--forest)]">
            <Icon name="bolt" className="size-3.5" /> ± 1 menit
          </span>
        </div>

        {profile.loading ? (
          <SpinnerPage />
        ) : !profile.complete ? (
          <div className="mt-6">
            <EmptyState
              icon="user"
              title="Lengkapi profil dulu"
              body={`Sebelum membagikan makanan, lengkapi ${profile.missing.join(", ")}. Ini supaya penerima tahu siapa pemberi dan bisa menghubungimu setelah klaim disetujui.`}
              action={
                <Link
                  href="/profile"
                  className="btn inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--forest)] px-4 text-sm font-semibold text-white"
                >
                  Lengkapi profil <Icon name="arrow" className="size-4" />
                </Link>
              }
            />
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-5">
            {error && <ErrorNote>{error}</ErrorNote>}

            <Card className="space-y-5 p-5 md:p-6">
              <h2 className="font-display text-xl text-[var(--ink)]">1. Foto & nama makanan</h2>
              <PhotoPicker
                preview={photoPreview}
                onPick={(file) => {
                  setPhoto(file);
                  if (file && !name) {
                    // biarkan pengguna mengisi nama sendiri
                  }
                }}
                label="Unggah foto makanan"
              />
              <Field label="Nama makanan" htmlFor="name" required>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Nasi kotak sisa acara"
                  maxLength={80}
                  required
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-[0.8fr_1.2fr]">
                <Field label="Jumlah" htmlFor="quantity" required>
                  <Input
                    id="quantity"
                    type="number"
                    inputMode="decimal"
                    min="0.5"
                    step="0.5"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Satuan" htmlFor="unit" required>
                  <Select id="unit" value={unit} onChange={(e) => setUnit(e.target.value)}>
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </Card>

            <Card className="space-y-5 p-5 md:p-6">
              <h2 className="font-display text-xl text-[var(--ink)]">2. Kondisi & waktu</h2>
              <Field label="Kondisi makanan" htmlFor="condition" required>
                <Select
                  id="condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as FoodCondition)}
                >
                  {(Object.keys(CONDITION_LABEL) as FoodCondition[]).map((key) => (
                    <option key={key} value={key}>
                      {CONDITION_LABEL[key]}
                    </option>
                  ))}
                </Select>
              </Field>
              <p className="-mt-2 text-xs leading-relaxed text-[var(--muted)]">{CONDITION_HINT[condition]}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Waktu dimasak / dibeli" htmlFor="prepared_at" required>
                  <Input
                    id="prepared_at"
                    type="datetime-local"
                    value={preparedAt}
                    max={toLocalInput(new Date())}
                    onChange={(e) => setPreparedAt(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Batas waktu ambil" htmlFor="pickup_until" required>
                  <Input
                    id="pickup_until"
                    type="datetime-local"
                    value={pickupUntil}
                    min={toLocalInput(new Date())}
                    onChange={(e) => setPickupUntil(e.target.value)}
                    required
                  />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Kandungan alergen" htmlFor="allergens" hint="Opsional">
                  <Input
                    id="allergens"
                    value={allergens}
                    onChange={(e) => setAllergens(e.target.value)}
                    placeholder="Kacang, susu, telur..."
                    maxLength={120}
                  />
                </Field>
                <Field label="Status halal menurut pemberi" htmlFor="halal" hint="Opsional">
                  <Select id="halal" value={halal} onChange={(e) => setHalal(e.target.value)}>
                    <option value="">Tidak menyebutkan</option>
                    <option value="true">Halal</option>
                    <option value="false">Belum yakin / non-halal</option>
                  </Select>
                </Field>
              </div>
              <Field label="Deskripsi singkat" htmlFor="description" hint="Opsional">
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Isi, cara penyimpanan, atau catatan lain untuk penerima."
                  maxLength={400}
                />
              </Field>
            </Card>

            <Card className="space-y-5 p-5 md:p-6">
              <div>
                <h2 className="font-display text-xl text-[var(--ink)]">3. Lokasi ambil</h2>
                <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                  Tandai titik persis di peta. Penerima hanya melihat area perkiraan 100–300 meter
                  sampai kamu menyetujui klaim.
                </p>
              </div>
              <LocationPicker
                value={coords}
                address={address}
                onChange={(lat, lng) => setCoords({ lat, lng })}
                onAddressSuggest={(suggested) => setAddress((prev) => (prev.trim().length < 4 ? suggested : prev))}
              />
              <Field label="Alamat teks" htmlFor="address" hint="Boleh disunting" required>
                <Textarea
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Nama jalan, nomor rumah, patokan yang mudah dicari"
                  required
                />
              </Field>
              <Field label="Label area" htmlFor="area_label" hint="Tampil di kartu Radar">
                <Input
                  id="area_label"
                  value={areaLabel}
                  onChange={(e) => setAreaLabel(e.target.value)}
                  placeholder={derivedArea !== "Sekitar lokasi" ? derivedArea : "Contoh: Darmo, Wonokromo"}
                  maxLength={60}
                />
              </Field>
            </Card>

            <Card className="p-5 md:p-6">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 size-5 shrink-0 accent-[var(--forest)]"
                />
                <span className="text-sm leading-relaxed text-[var(--ink-soft)]">
                  Saya menyatakan makanan ini <strong>layak konsumsi</strong>, disimpan dengan baik,
                  dan informasi yang saya tulis benar. Saya mengerti Bantu Pangan tidak memverifikasi
                  keamanan makanan.
                </span>
              </label>
            </Card>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Link
                href="/radar"
                className="btn inline-flex h-12 items-center justify-center rounded-xl border border-[var(--line-strong)] bg-white px-5 text-sm font-semibold text-[var(--ink)]"
              >
                Batal
              </Link>
              <Button type="submit" size="lg" loading={submitting} className="sm:min-w-48">
                <Icon name="plus" className="size-4" />
                Posting makanan
              </Button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}
