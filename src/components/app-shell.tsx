"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "./auth-provider";
import { Logo } from "./logo";
import { Icon } from "./icons";
import { Avatar, Spinner } from "./ui";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/radar", label: "Radar", icon: "radar" },
  { href: "/activity", label: "Aktivitas", icon: "activity" },
  { href: "/food/new", label: "Bagikan", icon: "plus", primary: true },
  { href: "/chat", label: "Chat", icon: "chat" },
  { href: "/profile", label: "Profil", icon: "user" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [avatar, setAvatar] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname || "/radar")}`);
    }
  }, [loading, user, router, pathname]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    const load = async () => {
      const { data } = await supabase()
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("id", user.id)
        .maybeSingle();
      if (!alive) return;
      setAvatar(data?.avatar_url ?? null);
      setName(data?.full_name ?? null);
    };
    load();
    const onChange = () => load();
    window.addEventListener("profile-updated", onChange);
    return () => {
      alive = false;
      window.removeEventListener("profile-updated", onChange);
    };
  }, [user]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  if (loading || !user) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner className="size-7" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <header className="hidden border-b border-[var(--line)] bg-[var(--paper)]/85 backdrop-blur-xl md:block">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-6">
          <Logo href="/radar" />
          <nav className="flex items-center gap-1">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
                  isActive(item.href)
                    ? "bg-[var(--mint)] text-[var(--forest-deep)]"
                    : "text-[var(--muted)] hover:text-[var(--forest)]",
                )}
              >
                <Icon name={item.icon} className="size-4" />
                {item.label}
              </Link>
            ))}
          </nav>
          <Link href="/profile" className="focus-ring grid size-11 place-items-center rounded-full" aria-label="Buka profil">
            <Avatar src={avatar} name={name} size="md" />
          </Link>
        </div>
      </header>

      <header className="flex h-15 items-center justify-between border-b border-[var(--line)] bg-[var(--paper)]/85 px-4 backdrop-blur-xl md:hidden">
        <Logo href="/radar" />
        <Link href="/profile" className="focus-ring grid size-11 place-items-center rounded-full" aria-label="Buka profil">
          <Avatar src={avatar} name={name} size="md" />
        </Link>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-5 md:px-6 md:pb-16 md:pt-8">
        {children}
      </main>

      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-[500] border-t border-[var(--line)] bg-[var(--paper-soft)]/95 pb-safe backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-1">
          {nav.map((item) => {
            const active = isActive(item.href);
            if (item.primary) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label="Bagikan makanan"
                  className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-[var(--forest)]"
                >
                  <span className="btn -mt-6 grid size-13 place-items-center rounded-2xl bg-[var(--forest)] text-[var(--lime)] shadow-[0_10px_24px_-8px_rgba(18,53,36,0.65)]">
                    <Icon name="plus" className="size-6" />
                  </span>
                  {item.label}
                </Link>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors",
                  active ? "text-[var(--forest-deep)]" : "text-[var(--muted)]",
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-11 place-items-center rounded-full transition-colors",
                    active && "bg-[var(--mint)] text-[var(--forest)]",
                  )}
                >
                  <Icon name={item.icon} className="size-[21px]" />
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
