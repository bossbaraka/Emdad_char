"use client";

import { useState } from "react";

export function SignOutButton() {
  const [loading, setLoading] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        setLoading(true);
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.href = "/admin/login";
      }}
      className="rounded-sm border border-[#DDE0DA] px-2.5 py-1.5 text-[11px] font-medium text-ink-soft transition-colors hover:border-brand-400 hover:text-brand-700"
      disabled={loading}
    >
      {loading ? "Signing out…" : "Sign out"}
    </button>
  );
}
