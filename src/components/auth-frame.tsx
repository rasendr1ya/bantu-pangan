/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Logo } from "./logo";
import { Icon } from "./icons";

export function AuthFrame({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.02fr_0.98fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Logo />
          <Link
            href="/"
            className="focus-ring rounded-full px-3 py-2 text-sm font-semibold text-[var(--muted)] transition-colors hover:text-[var(--forest)]"
          >
            Kembali ke beranda
          </Link>
        </div>
        <div className="flex flex-1 items-center py-10">
          <div className="mx-auto w-full max-w-[420px]">
            <h1 className="hero-title text-[clamp(2.2rem,4.5vw,3rem)]">{title}</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">{subtitle}</p>
            <div className="mt-8">{children}</div>
            <div className="mt-6 text-center text-sm text-[var(--muted)]">{footer}</div>
          </div>
        </div>
        <p className="text-xs text-[var(--muted)]">
          Dengan melanjutkan, kamu setuju membagikan informasi yang benar dan tidak menyalahgunakan
          data pengguna lain.
        </p>
      </div>

      <aside className="relative hidden overflow-hidden bg-[var(--forest-deep)] lg:block">
        <img
          src="https://images.unsplash.com/photo-1593113630400-ea4288922497?w=1400&auto=format&fit=crop&q=80"
          alt=""
          className="absolute inset-0 size-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--forest-deep)] via-[var(--forest-deep)]/55 to-[var(--forest-deep)]/10" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <div className="mb-8 flex items-center gap-2 text-[var(--lime)]">
            <Icon name="leaf" className="size-5" />
            <span className="text-xs font-bold uppercase tracking-[0.16em]">Dari warga untuk warga</span>
          </div>
          <blockquote className="font-display text-[38px] leading-[1.12] tracking-[-0.02em]">
            “Satu kotak nasi yang tersisa bisa jadi makan malam tetangga yang belum sempat memasak.”
          </blockquote>
          <div className="mt-8 flex gap-6 text-sm text-white/70">
            <span className="inline-flex items-center gap-2">
              <Icon name="shield" className="size-4 text-[var(--lime)]" /> Alamat privat
            </span>
            <span className="inline-flex items-center gap-2">
              <Icon name="chat" className="size-4 text-[var(--lime)]" /> Chat realtime
            </span>
            <span className="inline-flex items-center gap-2">
              <Icon name="radar" className="size-4 text-[var(--lime)]" /> Radar terdekat
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
