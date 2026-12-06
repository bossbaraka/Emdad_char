"use client";

import { useState } from "react";

export function LoginForm({ errorLabel }: { errorLabel: string }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      if (!res.ok) {
        setError(errorLabel);
        setLoading(false);
        return;
      }
      window.location.href = "/admin";
    } catch {
      setError(errorLabel);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <div>
        <label htmlFor="email" className="mb-1 block text-[11px] font-medium text-brand-100/90">Email</label>
        <input id="email" name="email" type="email" className="w-full border border-white/20 bg-brand-900/40 px-3 py-2 text-[13px] text-white placeholder:text-brand-100/70 focus:border-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-200" required autoComplete="username" dir="ltr" />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-[11px] font-medium text-brand-100/90">Password</label>
        <input id="password" name="password" type="password" className="w-full border border-white/20 bg-brand-900/40 px-3 py-2 text-[13px] text-white placeholder:text-brand-100/70 focus:border-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-200" required autoComplete="current-password" dir="ltr" />
      </div>
      {error && (
        <p className="border-s-2 border-rose-600 bg-rose-50 px-3 py-2 text-[12px] text-rose-900" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        className="w-full bg-white px-4 py-2 text-[12.5px] font-semibold text-brand-900 transition-colors hover:bg-sky-100 disabled:opacity-60"
        disabled={loading}
      >
        {loading ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
