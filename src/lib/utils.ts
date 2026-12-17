export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

export function timeLeft(until: string) {
  const ms = new Date(until).getTime() - Date.now();
  if (ms <= 0) return { label: "Lewat batas", expired: true, urgent: true };
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return { label: `${mins} mnt lagi`, expired: false, urgent: mins < 45 };
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    const rest = mins % 60;
    return {
      label: rest > 0 ? `${hours} jam ${rest} mnt lagi` : `${hours} jam lagi`,
      expired: false,
      urgent: hours < 2,
    };
  }
  return { label: `${Math.floor(hours / 24)} hari lagi`, expired: false, urgent: false };
}

export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatTime(value: string | Date) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function initials(name?: string | null) {
  if (!name) return "BP";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function qty(value: number) {
  return Number.isInteger(Number(value)) ? String(Number(value)) : String(value).replace(".", ",");
}

export function shiftCoords(lat: number, lng: number, meters: number, heading: number) {
  const rad = (heading * Math.PI) / 180;
  const dLat = (meters * Math.cos(rad)) / 111320;
  const dLng = (meters * Math.sin(rad)) / (111320 * Math.cos((lat * Math.PI) / 180));
  return { lat: lat + dLat, lng: lng + dLng };
}

export function errorMessage(error: unknown) {
  const raw = error as { message?: string } | null;
  const message = raw?.message ?? "Terjadi kesalahan. Coba lagi.";
  const map: Record<string, string> = {
    invalid_credentials: "Email atau kata sandi salah.",
    email_not_confirmed: "Email belum dikonfirmasi. Matikan konfirmasi email di Supabase.",
    user_already_exists: "Email sudah terdaftar. Masuk saja.",
    active_claim_exists: "Kamu sudah punya klaim aktif di postingan ini.",
    invalid_quantity: "Jumlah klaim tidak valid atau melebihi sisa.",
    post_expired: "Batas waktu ambil sudah lewat.",
    post_not_available: "Makanan ini sudah tidak tersedia.",
    cannot_claim_own_post: "Kamu tidak bisa mengklaim postingan sendiri.",
    not_enough_remaining: "Sisa makanan tidak cukup untuk klaim ini.",
    claim_not_pending: "Klaim ini sudah diproses.",
    claim_not_accepted: "Klaim belum disetujui.",
    not_giver: "Hanya pemberi yang bisa melakukan ini.",
    not_receiver: "Hanya penerima yang bisa melakukan ini.",
  };
  const key = Object.keys(map).find((k) => message.includes(k));
  return key ? map[key] : message;
}
