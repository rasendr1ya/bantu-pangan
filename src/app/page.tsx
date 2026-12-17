/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Logo } from "@/components/logo";
import { Icon } from "@/components/icons";

const steps = [
  {
    n: "01",
    title: "Bagikan dalam 1 menit",
    body: "Foto makanan, tulis jumlah dan batas ambil. Tentukan titik lewat peta. Selesai.",
    icon: "camera",
  },
  {
    n: "02",
    title: "Tetangga menemukan di Radar",
    body: "Pin makanan muncul di peta dengan lokasi perkiraan. Penerima baca detail dan ajukan klaim.",
    icon: "radar",
  },
  {
    n: "03",
    title: "Setujui, chat, lalu diambil",
    body: "Setelah disetujui, alamat persis terbuka di chat. Koordinasi lewat pesan, foto, atau shareloc.",
    icon: "chat",
  },
];

const occasions = [
  { label: "Sisa acara", emoji: "🎉", note: "Nasi kotak, kue, buah" },
  { label: "Stok warung", emoji: "🍽️", note: "Belum terjual hari ini" },
  { label: "Masak kebanyakan", emoji: "🍲", note: "Masih hangat dan layak" },
];

export default function LandingPage() {
  return (
    <div className="paper-noise overflow-hidden">
      <header className="relative z-20">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-5 md:px-8">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm font-semibold text-[var(--ink-soft)] md:flex">
            <a href="#cara-kerja" className="transition-colors hover:text-[var(--forest)]">
              Cara kerja
            </a>
            <a href="#privasi" className="transition-colors hover:text-[var(--forest)]">
              Privasi
            </a>
            <a href="#untuk-siapa" className="transition-colors hover:text-[var(--forest)]">
              Untuk siapa
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="focus-ring rounded-full px-4 py-2 text-sm font-semibold text-[var(--forest)] transition-colors hover:bg-[var(--mint)]"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="btn hidden h-11 items-center rounded-full bg-[var(--forest)] px-4 text-sm font-semibold text-white sm:inline-flex"
            >
              Mulai berbagi
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-8 md:grid-cols-[1.03fr_0.97fr] md:gap-8 md:px-8 md:pb-24 md:pt-14">
          <div>
            <p className="rise inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--paper-soft)] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[var(--forest)]">
              <span className="pulse-dot size-1.5 rounded-full bg-[var(--clay)]" />
              Berbagi pangan dari warga untuk warga
            </p>
            <h1 className="hero-title rise mt-6 text-[clamp(2.85rem,7.2vw,5.3rem)] text-[var(--ink)]" style={{ "--delay": "70ms" } as React.CSSProperties}>
              Makanan berlebih hari ini,{" "}
              <span className="underline-squiggle">
                <span>makan malam</span>
              </span>{" "}
              tetangga besok.
            </h1>
            <p className="rise mt-6 max-w-lg text-[17px] leading-relaxed text-[var(--muted)]" style={{ "--delay": "140ms" } as React.CSSProperties}>
              Bantu Pangan menghubungkan sisa makanan yang masih layak konsumsi dengan orang
              terdekat. Tanpa syarat, tanpa biaya, tanpa ribet.
            </p>
            <div className="rise mt-8 flex flex-col gap-3 sm:flex-row" style={{ "--delay": "200ms" } as React.CSSProperties}>
              <Link
                href="/register"
                className="btn inline-flex h-13 items-center justify-center gap-2 rounded-2xl bg-[var(--forest)] px-6 text-base font-semibold text-white shadow-[0_16px_30px_-14px_rgba(18,53,36,0.8)]"
              >
                Mulai berbagi
                <Icon name="arrow" className="size-4" />
              </Link>
              <a
                href="#cara-kerja"
                className="btn inline-flex h-13 items-center justify-center gap-2 rounded-2xl border border-[var(--line-strong)] bg-white/70 px-6 text-base font-semibold text-[var(--ink)]"
              >
                Lihat cara kerja
              </a>
            </div>
            <div className="rise mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-[var(--muted)]" style={{ "--delay": "260ms" } as React.CSSProperties}>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" className="size-4 text-[var(--forest)]" /> Gratis
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" className="size-4 text-[var(--forest)]" /> Langsung di browser
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" className="size-4 text-[var(--forest)]" /> Alamat tetap privat
              </span>
            </div>
          </div>

          {/* Visual composition */}
          <div className="relative mx-auto w-full max-w-[480px] md:max-w-none">
            <div className="absolute -right-10 -top-8 hidden size-64 rounded-full bg-[var(--lime)]/70 blur-[2px] md:block" />
            <div className="absolute -left-6 bottom-10 hidden h-40 w-40 rounded-[32px] border border-[var(--line-strong)] bg-[var(--paper-soft)] md:block" />

            <div className="rise relative ml-auto w-[88%] rotate-[1.5deg] overflow-hidden rounded-[30px] border border-[var(--line)] bg-white shadow-[var(--shadow-lift)]" style={{ "--delay": "160ms" } as React.CSSProperties}>
              <div className="relative aspect-[4/3.4] overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=1000&auto=format&fit=crop&q=80"
                  alt="Nasi kotak sisa acara yang masih layak dimakan"
                  className="img-cover"
                />
                <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[var(--forest-deep)] shadow-sm backdrop-blur">
                  <span className="pulse-dot size-2 rounded-full bg-[var(--clay)]" />
                  Tersedia · 2,4 km
                </div>
                <div className="absolute bottom-4 right-4 rounded-2xl bg-[var(--forest-deep)]/92 px-3.5 py-2 text-right text-white backdrop-blur">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--lime)]">
                    Sisa waktu
                  </p>
                  <p className="text-sm font-bold">4 jam 12 mnt</p>
                </div>
              </div>
              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-[22px] leading-tight text-[var(--ink)]">
                      Nasi kotak sisa acara
                    </h3>
                    <p className="mt-1 text-sm text-[var(--muted)]">Darmo, Wonokromo · Baru dimasak</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[var(--mint)] px-2.5 py-1 text-xs font-bold text-[var(--forest)]">
                    8 / 10
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-2.5 border-t border-[var(--line)] pt-3.5">
                  <img
                    src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80"
                    alt=""
                    className="size-8 rounded-full object-cover"
                  />
                  <span className="text-sm font-semibold text-[var(--ink)]">Bu Sari</span>
                  <span className="text-sm text-[var(--muted)]">· pemberi</span>
                  <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[var(--forest)]">
                    Lihat detail <Icon name="arrow" className="size-3.5" />
                  </span>
                </div>
              </div>
            </div>

            <div className="rise absolute -bottom-8 left-0 w-[52%] -rotate-[3deg] rounded-[22px] border border-[var(--line)] bg-white p-3.5 shadow-[var(--shadow-lift)]" style={{ "--delay": "300ms" } as React.CSSProperties}>
              <div className="flex items-center gap-3">
                <img
                  src="https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300&auto=format&fit=crop&q=80"
                  alt=""
                  className="size-14 rounded-2xl object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--ink)]">Roti sobek aneka isi</p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">6 bungkus · 1,1 km</p>
                  <p className="mt-1 text-xs font-bold text-[var(--clay)]">Sisa 6 jam</p>
                </div>
              </div>
            </div>

            <div className="rise absolute -right-3 bottom-16 hidden rounded-2xl border border-[var(--line)] bg-white px-3.5 py-3 shadow-[var(--shadow-lift)] sm:block md:-right-7" style={{ "--delay": "380ms" } as React.CSSProperties}>
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-[var(--mint)] text-[var(--forest)]">
                  <Icon name="shield" className="size-5" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[var(--ink)]">Alamat persis</p>
                  <p className="text-[11px] text-[var(--muted)]">Terbuka setelah disetujui</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ticker */}
      <div className="relative z-10 overflow-hidden border-y border-[var(--forest-deep)]/20 bg-[var(--forest)] py-3.5 text-[var(--lime)]">
        <div className="ticker-track">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
              {[
                "Nasi kotak sisa acara",
                "Roti fresh",
                "Buah potong",
                "Sup ayam",
                "Kue hajatan",
                "Salad sayur",
                "Sate ayam",
                "Masakan warung",
              ].map((item) => (
                <span key={item} className="mx-5 inline-flex items-center gap-5 text-sm font-bold uppercase tracking-[0.1em]">
                  {item}
                  <span className="text-[var(--clay)]">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Problem */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <div className="grid gap-10 md:grid-cols-[0.9fr_1.1fr] md:gap-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--clay)]">
              Kenapa Bantu Pangan
            </p>
            <h2 className="hero-title mt-4 text-[clamp(2.2rem,4.6vw,3.6rem)]">
              Sayang, kan, kalau <em className="font-normal italic text-[var(--forest)]">dibuang?</em>
            </h2>
          </div>
          <div className="space-y-6">
            <p className="text-[19px] leading-relaxed text-[var(--ink-soft)]">
              Makanan layak sering tersisa setelah acara, warung tutup, atau masak kebanyakan.
              Di sisi lain, banyak tetangga sedang mencari makan malam.
            </p>
            <p className="text-base leading-relaxed text-[var(--muted)]">
              Bantu Pangan membuat penyaluran jadi singkat: satu postingan, satu peta, satu chat.
              Pemberi tetap pegang kendali siapa yang datang mengambil.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {occasions.map((item) => (
                <div key={item.label} className="rounded-2xl border border-[var(--line)] bg-white/70 p-4">
                  <span className="text-2xl" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <p className="mt-3 font-bold text-[var(--ink)]">{item.label}</p>
                  <p className="mt-1 text-sm leading-snug text-[var(--muted)]">{item.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="cara-kerja" className="relative z-10 scroll-mt-6 bg-[var(--paper-soft)] py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--forest)]">
                Tiga langkah
              </p>
              <h2 className="hero-title mt-4 max-w-xl text-[clamp(2.2rem,4.6vw,3.6rem)]">
                Dari sisa acara ke piring tetangga.
              </h2>
            </div>
            <p className="max-w-sm text-base leading-relaxed text-[var(--muted)]">
              Satu akun bisa jadi pemberi sekaligus penerima. Tidak perlu memilih peran.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {steps.map((step) => (
              <article key={step.n} className="group relative overflow-hidden rounded-[26px] border border-[var(--line)] bg-white p-6 md:p-7">
                <div className="flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-2xl bg-[var(--mint)] text-[var(--forest)] transition-transform duration-200 group-hover:-rotate-6">
                    <Icon name={step.icon} className="size-6" />
                  </span>
                  <span className="font-display text-4xl text-[var(--line-strong)]">{step.n}</span>
                </div>
                <h3 className="mt-8 font-display text-[25px] leading-tight text-[var(--ink)]">
                  {step.title}
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">{step.body}</p>
              </article>
            ))}
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="relative overflow-hidden rounded-[26px] bg-[var(--forest)] p-7 text-white md:p-9">
              <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-[var(--lime)]">
                Untuk pemberi
              </span>
              <h3 className="mt-5 font-display text-3xl leading-tight">
                Kamu yang menentukan siapa yang mengambil.
              </h3>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/72">
                Terima atau tolak permintaan klaim. Alamat persis dan nomor telepon baru terlihat
                setelah kamu setujui.
              </p>
              <Icon name="shield" className="absolute -bottom-6 -right-4 size-40 text-white/[0.06]" />
            </div>
            <div id="untuk-siapa" className="scroll-mt-24 rounded-[26px] border border-[var(--line)] bg-white p-7 md:p-9">
              <span className="inline-flex rounded-full bg-[var(--clay-soft)] px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-[#9c4a1f]">
                Untuk penerima
              </span>
              <h3 className="mt-5 font-display text-3xl leading-tight text-[var(--ink)]">
                Siapa pun boleh. Tanpa syarat ekonomi.
              </h3>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[var(--muted)]">
                Buka Radar, lihat makanan terdekat yang masih layak, ajukan klaim dengan jumlah yang
                kamu butuhkan. Tidak perlu menjelaskan alasan.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy */}
      <section id="privasi" className="relative z-10 scroll-mt-6 py-20 md:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 md:grid-cols-2 md:gap-16 md:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--forest)]">
              Privasi sejak awal
            </p>
            <h2 className="hero-title mt-4 text-[clamp(2.2rem,4.6vw,3.5rem)]">
              Lokasi perkiraan di peta. Alamat persis setelah disetujui.
            </h2>
            <p className="mt-5 text-[17px] leading-relaxed text-[var(--muted)]">
              Pin di Radar hanya menunjukkan area sekitar 100–300 meter dari titik asli. Penerima
              melihat alamat lengkap dan nomor telepon hanya setelah klaim disetujui pemberi.
            </p>
            <ul className="mt-7 space-y-3.5">
              {[
                "Nama dan foto pemberi terlihat untuk akuntabilitas.",
                "Alamat dan telepon disimpan terpisah, akses dibatasi RLS.",
                "Penerima juga bisa membagikan lokasi lewat chat setelah klaim.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-[15px] text-[var(--ink-soft)]">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[var(--mint)] text-[var(--forest)]">
                    <Icon name="check" className="size-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-[460px]">
            <div className="relative aspect-square overflow-hidden rounded-[32px] border border-[var(--line)] bg-[#e8ece4] shadow-[var(--shadow-soft)]">
              <svg viewBox="0 0 400 400" className="absolute inset-0 size-full" aria-hidden="true">
                <defs>
                  <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
                    <path d="M32 0H0V32" fill="none" stroke="#d4dbd0" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="400" height="400" fill="url(#grid)" />
                <path d="M-20 300 C80 250 120 320 220 270 S330 310 430 240" fill="none" stroke="#c6d2c3" strokeWidth="26" />
                <path d="M90 -20 C120 80 70 140 130 220 S180 330 150 430" fill="none" stroke="#d6ded2" strokeWidth="14" />
                <circle cx="205" cy="195" r="104" fill="var(--lime)" opacity="0.28" stroke="var(--forest)" strokeWidth="1.5" strokeDasharray="6 8" />
                <circle cx="205" cy="195" r="58" fill="var(--lime)" opacity="0.4" />
              </svg>
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <span className="relative grid size-16 place-items-center rounded-full border-[3px] border-white bg-[var(--forest)] text-[var(--lime)] shadow-[0_10px_28px_-6px_rgba(18,53,36,0.6)]">
                  <Icon name="leaf" className="size-7" />
                  <span className="absolute -inset-3 -z-10 rounded-full border border-[var(--forest)]/30" />
                </span>
              </div>
              <div className="absolute left-5 top-5 rounded-2xl border border-[var(--line)] bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
                  Yang terlihat publik
                </p>
                <p className="mt-0.5 text-sm font-bold text-[var(--ink)]">Area perkiraan ±150 m</p>
              </div>
              <div className="absolute bottom-5 right-5 flex items-center gap-2 rounded-2xl bg-[var(--forest-deep)] px-4 py-3 text-white shadow-lg">
                <Icon name="shield" className="size-4 text-[var(--lime)]" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-white/60">
                    Setelah disetujui
                  </p>
                  <p className="text-sm font-bold">Alamat persis terbuka</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-20 md:px-8 md:pb-28">
        <div className="relative overflow-hidden rounded-[32px] bg-[var(--lime)] px-6 py-12 md:px-14 md:py-16">
          <div className="absolute -right-16 -top-20 size-72 rounded-full border-[30px] border-[var(--forest)]/10" />
          <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--forest)]">
                Mulai dari dapurmu
              </p>
              <h2 className="hero-title mt-3 max-w-2xl text-[clamp(2.2rem,5vw,4rem)] text-[var(--forest-deep)]">
                Masih ada makanan layak? Jangan dibuang.
              </h2>
            </div>
            <Link
              href="/register"
              className="btn inline-flex h-13 shrink-0 items-center gap-2 rounded-2xl bg-[var(--forest-deep)] px-6 text-base font-semibold text-white"
            >
              Buat akun gratis
              <Icon name="arrow" className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-[var(--line)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-9 md:flex-row md:items-center md:justify-between md:px-8">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
              Prototype berbagi makanan berlebih untuk warga sekitar. Foto dan data demo bersifat
              fiktif.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-[var(--muted)]">
            <a href="#cara-kerja" className="hover:text-[var(--forest)]">
              Cara kerja
            </a>
            <a href="#privasi" className="hover:text-[var(--forest)]">
              Privasi
            </a>
            <Link href="/login" className="hover:text-[var(--forest)]">
              Masuk
            </Link>
            <Link href="/demo" className="rounded-full border border-[var(--line-strong)] px-3 py-1.5 font-semibold text-[var(--forest)]">
              Coba akun demo
            </Link>
          </div>
        </div>
        <div className="border-t border-[var(--line)] py-5 text-center text-xs text-[var(--muted)]">
          Bantu Pangan · Prototype ATTD · Peta © OpenStreetMap contributors
        </div>
      </footer>
    </div>
  );
}
