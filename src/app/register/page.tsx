"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthFrame } from "@/components/auth-frame";
import { Button, ErrorNote, Field, Input } from "@/components/ui";
import { CONFIRM_EMAIL_MESSAGE } from "@/lib/messages";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/utils";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (fullName.trim().length < 2) {
      setError("Nama minimal 2 karakter.");
      return;
    }
    if (password.length < 6) {
      setError("Kata sandi minimal 6 karakter.");
      return;
    }
    setLoading(true);
    const { data, error: signUpError } = await supabase().auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    setLoading(false);
    if (signUpError) {
      setError(errorMessage(signUpError));
      return;
    }
    if (!data.session) {
      setError(CONFIRM_EMAIL_MESSAGE);
      return;
    }
    router.replace("/profile?welcome=1");
  }

  return (
    <AuthFrame
      title="Mulai berbagi hari ini."
      subtitle="Buat akun gratis. Satu akun bisa dipakai untuk memberi maupun menerima."
      footer={
        <>
          Sudah punya akun?{" "}
          <Link href="/login" className="font-bold text-[var(--forest)] hover:underline">
            Masuk
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <ErrorNote>{error}</ErrorNote>}
        <Field label="Nama lengkap" htmlFor="fullName" required>
          <Input
            id="fullName"
            autoComplete="name"
            placeholder="Contoh: Bu Sari"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </Field>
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
        <Field label="Kata sandi" htmlFor="password" hint="Minimal 6 karakter" required>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="Buat kata sandi"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </Field>
        <Button type="submit" size="lg" className="mt-2 w-full" loading={loading}>
          Buat akun
        </Button>
      </form>
    </AuthFrame>
  );
}
