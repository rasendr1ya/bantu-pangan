"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "./icons";

export function PhotoPicker({
  preview,
  onPick,
  label = "Pilih foto",
  hint = "JPG/PNG, otomatis dikompres di bawah 1 MB",
  shape = "rect",
  className,
}: {
  preview?: string | null;
  onPick: (file: File | null) => void;
  label?: string;
  hint?: string;
  shape?: "rect" | "circle";
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState("");

  function handleFile(file: File | undefined) {
    setLocalError("");
    if (!file) {
      onPick(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setLocalError("Hanya file gambar yang diperbolehkan.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setLocalError("Ukuran gambar terlalu besar (maks 15 MB sebelum kompresi).");
      return;
    }
    onPick(file);
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={cn(
          "focus-ring group relative block w-full overflow-hidden border border-dashed border-[var(--line-strong)] bg-[var(--paper-soft)] transition-colors hover:border-[var(--forest)] hover:bg-[var(--mint)]/40",
          shape === "circle" ? "mx-auto size-28 rounded-full" : "aspect-[4/3] rounded-[22px]",
          preview && "border-solid",
        )}
        aria-label={label}
      >
        {preview ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Pratinjau foto" className="img-cover" />
            <span className="absolute inset-0 grid place-items-center bg-[var(--forest-deep)]/45 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[var(--forest-deep)]">
                <Icon name="camera" className="size-3.5" /> Ganti foto
              </span>
            </span>
          </>
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
            <span className="grid size-11 place-items-center rounded-2xl bg-white text-[var(--forest)] shadow-sm">
              <Icon name={shape === "circle" ? "user" : "camera"} className="size-5" />
            </span>
            <span className="px-4 text-sm font-semibold text-[var(--forest)]">{label}</span>
          </span>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      {hint && shape !== "circle" && <p className="mt-2 text-center text-xs text-[var(--muted)]">{hint}</p>}
      {localError && <p className="mt-2 text-center text-xs font-medium text-[var(--danger)]">{localError}</p>}
    </div>
  );
}
