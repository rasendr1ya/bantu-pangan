import { supabase } from "./supabase";

const MAX_BYTES = 1_000_000;
const MAX_DIM = 1600;

export async function compressImage(file: File, maxBytes = MAX_BYTES): Promise<Blob> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File harus berupa gambar.");
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIM / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung kompresi gambar.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  let quality = 0.86;
  let blob = await toBlob(canvas, quality);
  while (blob.size > maxBytes && quality > 0.4) {
    quality -= 0.08;
    blob = await toBlob(canvas, quality);
  }
  return blob;
}

function toBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Gagal mengompres gambar."))),
      "image/jpeg",
      quality,
    );
  });
}

export type UploadResult = { path: string; url: string | null };

export async function uploadImage(
  bucket: "avatars" | "food-photos" | "chat-photos",
  file: File,
  pathPrefix?: string,
): Promise<UploadResult> {
  const {
    data: { user },
  } = await supabase().auth.getUser();
  if (!user) throw new Error("Sesi berakhir. Masuk lagi.");

  const blob = await compressImage(file);
  const path = `${pathPrefix ?? user.id}/${crypto.randomUUID()}.jpg`;

  const { error } = await supabase()
    .storage.from(bucket)
    .upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;

  if (bucket === "chat-photos") return { path, url: null };

  const { data } = supabase().storage.from(bucket).getPublicUrl(path);
  return { path, url: data.publicUrl };
}

export async function signedUrl(bucket: string, path: string) {
  const { data, error } = await supabase().storage.from(bucket).createSignedUrl(path, 60 * 60);
  if (error) return null;
  return data.signedUrl;
}
