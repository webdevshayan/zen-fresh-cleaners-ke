"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const data = new FormData(e.currentTarget);
        const res = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: data.get("username"), password: data.get("password") }),
        });
        const out = await res.json();
        setBusy(false);
        if (out.ok) {
          router.push("/admin");
          router.refresh();
        } else {
          setError(out.error || "Sign in failed");
        }
      }}
      className="flex flex-col gap-3"
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold">Username</span>
        <input name="username" required autoComplete="username" className="input" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold">Password</span>
        <input name="password" type="password" required autoComplete="current-password" className="input" />
      </label>
      {error && <p className="rounded-xl bg-red-50 p-2.5 text-[13px] font-semibold text-danger dark:bg-danger/15">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary mt-1 w-full disabled:opacity-60">
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
