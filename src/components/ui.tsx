"use client";

import type { ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn, initials } from "@/lib/utils";
import { Icon } from "./icons";

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "lime";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cn(
        "btn inline-flex items-center justify-center gap-2 font-semibold tracking-[-0.01em] disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-[var(--forest)] text-white hover:bg-[var(--forest-deep)]",
        variant === "lime" && "bg-[var(--lime)] text-[var(--forest-deep)] hover:brightness-95",
        variant === "secondary" &&
          "border border-[var(--line-strong)] bg-white text-[var(--ink)] hover:bg-[var(--sand-soft)]",
        variant === "ghost" && "text-[var(--forest)] hover:bg-[var(--mint)]",
        variant === "danger" &&
          "border border-[#efc7bd] bg-[#fdf1ed] text-[#9c3a22] hover:bg-[#fbe4dd]",
        size === "sm" && "h-11 rounded-xl px-3.5 text-sm",
        size === "md" && "h-11 rounded-xl px-4 text-[15px]",
        size === "lg" && "h-13 rounded-2xl px-6 text-base",
        size === "icon" && "size-11 rounded-full p-0",
        className,
      )}
    >
      {loading && <Spinner className="size-4" light={variant === "primary"} />}
      {children}
    </button>
  );
}

export function Spinner({ className = "size-5", light = false }: { className?: string; light?: boolean }) {
  return (
    <span
      role="status"
      aria-label="Memuat"
      className={cn(
        "inline-block animate-spin rounded-full border-2 border-current border-t-transparent",
        light ? "text-white" : "text-[var(--forest)]",
        className,
      )}
    />
  );
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  required,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="flex items-baseline justify-between gap-3 text-sm font-semibold text-[var(--ink)]">
        <span>
          {label}
          {required && <span className="ml-0.5 text-[var(--clay)]">*</span>}
        </span>
        {hint && <span className="text-xs font-medium text-[var(--muted)]">{hint}</span>}
      </label>
      {children}
      {error && <p className="text-xs font-medium text-[var(--danger)]">{error}</p>}
    </div>
  );
}

const fieldClass =
  "focus-ring w-full rounded-xl border border-[var(--line-strong)] bg-white px-3.5 text-[15px] text-[var(--ink)] placeholder:text-[#9aa39b] transition-colors hover:border-[#a9b8ab] focus:border-[var(--forest)]";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(fieldClass, "h-12", className)} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(fieldClass, "min-h-24 resize-y py-3 leading-relaxed", className)} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={cn(fieldClass, "h-12 appearance-none bg-[right_0.9rem_center] bg-no-repeat pr-9", className)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%231f4d36' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 6l4 4 4-4'/%3E%3C/svg%3E\")",
      }}
    >
      {children}
    </select>
  );
}

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn("rounded-[22px] border border-[var(--line)] bg-white", className)}
    >
      {children}
    </div>
  );
}

export function Avatar({
  src,
  name,
  size = "md",
  className,
}: {
  src?: string | null;
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--mint)] font-bold text-[var(--forest)]",
        size === "xs" && "size-7 text-[10px]",
        size === "sm" && "size-9 text-xs",
        size === "md" && "size-11 text-sm",
        size === "lg" && "size-14 text-base",
        size === "xl" && "size-24 text-2xl",
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name ? `Foto ${name}` : "Foto profil"} className="size-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}

export function StatusPill({
  tone = "neutral",
  children,
  className,
}: {
  tone?: "green" | "amber" | "red" | "neutral" | "clay" | "blue";
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.05em]",
        tone === "green" && "bg-[var(--mint)] text-[var(--forest)]",
        tone === "amber" && "bg-[#fff2d2] text-[#8a5a05]",
        tone === "red" && "bg-[#fde8e2] text-[#9c3a22]",
        tone === "clay" && "bg-[#fbe9df] text-[#9c4a1f]",
        tone === "blue" && "bg-[#e7eef8] text-[#2c517a]",
        tone === "neutral" && "bg-[#efede6] text-[#5b655e]",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function SpinnerPage({ label = "Memuat..." }: { label?: string }) {
  return (
    <div className="grid min-h-[45vh] place-items-center">
      <div className="flex flex-col items-center gap-3 text-sm font-medium text-[var(--muted)]">
        <Spinner className="size-6" />
        {label}
      </div>
    </div>
  );
}

export function EmptyState({
  icon = "leaf",
  title,
  body,
  action,
}: {
  icon?: string;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-[var(--line-strong)] bg-[var(--paper-soft)] px-6 py-12 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-[var(--mint)] text-[var(--forest)]">
        <Icon name={icon} className="size-6" />
      </span>
      <h3 className="font-display text-xl font-semibold text-[var(--ink)]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[var(--muted)]">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-[#efc7bd] bg-[#fdf1ed] px-3.5 py-3 text-sm font-medium text-[#8f321c]">
      <Icon name="close" className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function SuccessNote({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="flex items-start gap-2 rounded-xl border border-[#b9dfc7] bg-[#eef9f1] px-3.5 py-3 text-sm font-medium text-[#1b5e3a]">
      <Icon name="check" className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
