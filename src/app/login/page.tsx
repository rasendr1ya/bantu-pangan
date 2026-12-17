"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthFrame } from "@/components/auth-frame";
import { Button, ErrorNote, Field, Input } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const { error: signInError } = await supabase().auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setLoading(false);
    if (signInError) {
      setError(errorMessage(signInError));
      return;
    }
    router.replace("/radar");
  }

  return (
    <AuthFrame
      title="Selamat datang kembali."
      subtitle="Masuk untuk melihat makanan terdekat, klaim, dan lanjutkan obrolan."
      footer={
        <>
          Belum punya akun?{" "}
          <Link href="/register" className="font-bold text-[var(--forest)] hover:underline">
            Daftar gratis
          </Link>
          <span className="mx-2 text-[var(--line-strong)]">·</span>
          <Link href="/demo" className="font-bold text-[var(--forest)] hover:underline">
            Coba akun demo
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <ErrorNote>{error}</ErrorNote>}
        <Field label="Email" htmlFor="email" required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="nama@contoh.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
        <Field label="Kata sandi" htmlFor="password" required>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="Minimal 6 karakter"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </Field>
        <Button type="submit" size="lg" className="mt-2 w-full" loading={loading}>
          Masuk
        </Button>
      </form>
    </AuthFrame>
  );
}
