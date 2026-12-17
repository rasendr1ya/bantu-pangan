import Link from "next/link";
import { cn } from "@/lib/utils";

export function BowlMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <path
        d="M7 19.5h26c0 8.2-5.4 13.5-13 13.5S7 27.7 7 19.5Z"
        fill="currentColor"
        opacity="0.16"
      />
      <path
        d="M7 19.5h26c0 8.2-5.4 13.5-13 13.5S7 27.7 7 19.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M12 15.5c1.4-2.2 3.4-3.2 6-3.2M22 15.5c1.4-2.2 3.4-3.2 6-3.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M14 33h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({
  href = "/",
  compact = false,
  light = false,
}: {
  href?: string;
  compact?: boolean;
  light?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex min-h-11 items-center gap-2.5 font-semibold tracking-[-0.02em]",
        light ? "text-white" : "text-[var(--forest)]",
      )}
      aria-label="Bantu Pangan"
    >
      <span
        className={cn(
          "grid size-9 place-items-center rounded-[13px] transition-transform duration-200 group-active:scale-95",
          light ? "bg-white/12 text-[var(--lime)]" : "bg-[var(--forest)] text-[var(--lime)]",
        )}
      >
        <BowlMark className="size-6" />
      </span>
      {!compact && <span className="text-[17px]">Bantu Pangan</span>}
    </Link>
  );
}
