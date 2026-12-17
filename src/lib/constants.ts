import type { FoodCondition, ClaimStatus, PostStatus } from "./types";

export const CONDITION_LABEL: Record<FoodCondition, string> = {
  baru_dimasak: "Baru dimasak",
  masih_baik: "Masih baik",
  kulkas: "Disimpan di kulkas",
  kemasan: "Kemasan belum dibuka",
};

export const CONDITION_HINT: Record<FoodCondition, string> = {
  baru_dimasak: "Selesai dimasak dalam beberapa jam terakhir",
  masih_baik: "Disimpan di suhu ruang dan masih layak",
  kulkas: "Disimpan dingin, bisa bertahan lebih lama",
  kemasan: "Masih tersegel, belum pernah dibuka",
};

export const POST_STATUS_LABEL: Record<PostStatus, string> = {
  available: "Tersedia",
  reserved: "Dipesan habis",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export const CLAIM_STATUS_LABEL: Record<ClaimStatus, string> = {
  pending: "Menunggu",
  accepted: "Disetujui",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
  completed: "Selesai",
};

export const UNITS = ["porsi", "kotak", "bungkus", "buah", "potong", "pcs", "kg", "liter"];

export const BASE_LOCATION = { lat: -7.2575, lng: 112.7521, label: "Surabaya" };
