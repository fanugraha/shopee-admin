"use client";

import { useActionState, useState } from "react";
import { login, signUp, type AuthState } from "@/server/actions/auth";

export function LoginForm() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const action = mode === "login" ? login : signUp;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, {});

  return (
    <div className="card w-full max-w-sm p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ky-yellow text-sm font-extrabold text-ky-brown">
          KY
        </span>
        <div>
          <div className="text-lg font-bold text-ky-brown">Kunyah Yuk! Admin</div>
          <div className="text-xs text-ky-muted">Pesanan, pengiriman, pembukuan</div>
        </div>
      </div>

      <form action={formAction} className="flex flex-col gap-3">
        {mode === "signup" ? (
          <div>
            <label className="label" htmlFor="full_name">Nama lengkap</label>
            <input className="input" id="full_name" name="full_name" placeholder="Nama Anda" required />
          </div>
        ) : null}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" placeholder="nama@email.com" autoComplete="email" required />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input
            className="input"
            id="password"
            name="password"
            type="password"
            placeholder="Minimal 6 karakter"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={6}
            required
          />
        </div>

        {state?.error ? (
          <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {state.error}
          </p>
        ) : null}

        <button type="submit" className="btn-primary mt-1" disabled={pending}>
          {pending ? "Memproses…" : mode === "login" ? "Masuk" : "Daftar akun"}
        </button>
      </form>

      <button
        type="button"
        className="mt-4 w-full text-center text-xs text-ky-muted hover:text-ky-brown"
        onClick={() => setMode(mode === "login" ? "signup" : "login")}
      >
        {mode === "login" ? "Belum punya akun? Daftar (akun pertama jadi pemilik)" : "Sudah punya akun? Masuk"}
      </button>
    </div>
  );
}
