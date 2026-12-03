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
      className="rounded-lg border border-line px-2.5 py-1.5 text-[11px] font-medium text-ink-soft hover:bg-[#f6f4ef]"
      disabled={loading}
    >
      {loading ? "…" : "Sign out"}
    </button>
  );
}
