"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PortalAuth() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(e.currentTarget);
    const payload =
      mode === "login"
        ? { email: data.get("email"), password: data.get("password") }
        : {
            name: data.get("name"),
            email: data.get("email"),
            phone: data.get("phone"),
            password: data.get("password"),
          };
    const res = await fetch(`/api/portal/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const out = await res.json();
    setBusy(false);
    if (out.ok) {
      router.push("/portal/bookings");
      router.refresh();
    } else {
      setError(out.error || "Something went wrong");
    }
  }

  return (
    <div>
      <div className="mb-4 flex gap-1.5">
        <button
          type="button"
          onClick={() => setMode("login")}
          className={`rounded-full px-4 py-1.5 text-[13px] font-bold ${mode === "login" ? "bg-cobalt text-white" : "bg-ink/5 text-ink/60 dark:bg-white/10 dark:text-white/60"}`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => setMode("register")}
          className={`rounded-full px-4 py-1.5 text-[13px] font-bold ${mode === "register" ? "bg-cobalt text-white" : "bg-ink/5 text-ink/60 dark:bg-white/10 dark:text-white/60"}`}
        >
          Create account
        </button>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3" key={mode}>
        {mode === "register" && (
          <>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-bold">Your name</span>
              <input name="name" required className="input" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-bold">Phone (used to match your cleaning history)</span>
              <input name="phone" type="tel" inputMode="tel" required placeholder="07XX XXX XXX" className="input" />
            </label>
          </>
        )}
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-bold">Email</span>
          <input name="email" type="email" required autoComplete="email" className="input" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-bold">Password {mode === "register" && "(8+ characters)"}</span>
          <input name="password" type="password" required autoComplete={mode === "login" ? "current-password" : "new-password"} className="input" />
        </label>
        {error && <p className="rounded-xl bg-red-50 p-2.5 text-[13px] font-semibold text-danger dark:bg-danger/15">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary mt-1 w-full disabled:opacity-60">
          {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create my account"}
        </button>
      </form>
    </div>
  );
}
