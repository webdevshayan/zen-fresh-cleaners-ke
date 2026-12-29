"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { kes, prettyDate, statusChipClass, WEEKDAYS } from "@/lib/format";

export type ClientProfileRow = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  address: string;
  notes: string;
  whatsapp_opt_in: number;
  default_area_id: number | null;
  created_at: string;
  booking_count: number;
  recurring_count: number;
};

type Opt = { id: number; name: string };
type Area = { id: number; name: string; zone_id: number };

type Profile = {
  client: ClientProfileRow & { default_area_name: string | null };
  bookings: {
    id: number; date: string; window_start: string; window_end: string; status: string;
    price_kes: number | null; address: string; notes: string; service_name: string; crew_name: string | null;
  }[];
  payments: { id: number; booking_id: number; amount_kes: number; kind: string; method: string; mpesa_ref: string; paid_at: string }[];
  recurring: {
    id: number; service_id: number; address: string; area_id: number | null; cadence: string; weekdays: string;
    window_start: string; window_end: string; price_kes: number | null; next_date: string | null;
    crew_id: number | null; active: number; service_name: string; crew_name: string | null; area_name: string | null;
  }[];
  portalEmails: string[];
} | null;

export default function ClientBoard({
  q,
  clients,
  services,
  crews,
  areas,
  profile,
}: {
  q: string;
  clients: ClientProfileRow[];
  services: Opt[];
  crews: Opt[];
  areas: Area[];
  profile: Profile;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [recOpen, setRecOpen] = useState(false);
  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  const [newClient, setNewClient] = useState({ name: "", phone: "", address: "", area_id: "", notes: "" });
  const [recForm, setRecForm] = useState({
    service_id: String(services[0]?.id ?? ""),
    address: "",
    area_id: "",
    cadence: "weekly",
    weekdays: [] as number[],
    window_start: "09:00",
    window_end: "12:00",
    crew_id: "",
    price_kes: "",
    start_date: "",
  });

  function toggleWeekday(d: number) {
    setRecForm((f) => ({
      ...f,
      weekdays: f.weekdays.includes(d) ? f.weekdays.filter((x) => x !== d) : [...f.weekdays, d],
    }));
  }

  async function post(url: string, body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const out = await res.json();
    setBusy(false);
    if (!out.ok) setError(out.error || "Failed");
    else router.refresh();
    return out;
  }

  async function saveNotes() {
    if (!profile) return;
    await fetch(`/api/admin/clients/${profile.client.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: notesDraft }),
    });
    setNotesDraft(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="microlabel text-cobalt dark:text-skyblue">{clients.length} shown</p>
          <h1 className="font-display text-[26px] font-semibold md:text-[30px]">Clients</h1>
        </div>
        <div className="flex items-center gap-2">
          <form onSubmit={(e) => e.preventDefault()} className="flex gap-2">
            <input
              name="q"
              defaultValue={q}
              placeholder="Search name / phone / estate"
              className="input !w-56"
              onKeyDown={(e) => {
                if (e.key === "Enter") router.push(`/admin/clients?q=${encodeURIComponent((e.target as HTMLInputElement).value)}`);
              }}
            />
          </form>
          <button type="button" onClick={() => setNewOpen(!newOpen)} className="btn-secondary !py-2 !text-[13px]">
            New client
          </button>
        </div>
      </div>

      {newOpen && (
        <div className="floating-card space-y-3 p-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input placeholder="Name" className="input" value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} />
            <input placeholder="Phone 07XX…" className="input" value={newClient.phone} onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })} />
            <select className="input" value={newClient.area_id} onChange={(e) => setNewClient({ ...newClient, area_id: e.target.value })}>
              <option value="">Zone / area</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <input placeholder="Address" className="input sm:col-span-2" value={newClient.address} onChange={(e) => setNewClient({ ...newClient, address: e.target.value })} />
            <input placeholder="Notes (gate code…)" className="input" value={newClient.notes} onChange={(e) => setNewClient({ ...newClient, notes: e.target.value })} />
          </div>
          <button type="button" disabled={busy} onClick={() => post("/api/admin/clients", newClient)} className="btn-primary !py-2 !text-[13px] disabled:opacity-50">
            Save client
          </button>
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-2.5 text-[13px] font-semibold text-danger dark:bg-danger/15">{error}</p>}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* List */}
        <div className="floating-card overflow-hidden lg:col-span-5">
          <ul className="divide-y divide-ink/8 dark:divide-line-dark">
            {clients.map((c) => (
              <li key={c.id}>
                <a
                  href={`/admin/clients?q=${encodeURIComponent(q)}&c=${c.id}`}
                  className={`block px-4 py-3 ${profile?.client.id === c.id ? "bg-cobalt/5 dark:bg-skyblue/10" : "hover:bg-ink/[0.03] dark:hover:bg-white/5"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-extrabold">{c.name}</span>
                    {c.recurring_count > 0 && (
                      <span className="rounded-full bg-citron/25 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 dark:text-citron">
                        recurring ×{c.recurring_count}
                      </span>
                    )}
                  </div>
                  <p className="microlabel text-ink/50 dark:text-white/50">
                    {c.phone} · {c.address || "no address"} · {c.booking_count} jobs
                  </p>
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Profile */}
        <div className="space-y-4 lg:col-span-7">
          {profile ? (
            <>
              <div className="floating-card space-y-3 p-4">
                <div>
                  <h2 className="font-display text-[22px] font-semibold">{profile.client.name}</h2>
                  <p className="microlabel text-ink/50 dark:text-white/50">
                    {profile.client.phone} · {profile.client.default_area_name ?? "no zone"} · customer since {profile.client.created_at.slice(0, 10)}
                  </p>
                  <p className="mt-1 text-[13.5px]">{profile.client.address || "No address on file"}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`https://wa.me/${profile.client.phone.replace("+", "")}?text=Hi ${encodeURIComponent(profile.client.name)}!`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-[12.5px] font-bold text-white"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden>
                      chat
                    </span>
                    WhatsApp
                  </a>
                  <a href={`tel:${profile.client.phone}`} className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-3.5 py-1.5 text-[12.5px] font-bold dark:border-line-dark">
                    <span className="material-symbols-outlined text-[15px]" aria-hidden>
                      call
                    </span>
                    Call
                  </a>
                  <button type="button" onClick={() => setRecOpen(!recOpen)} className="btn-secondary !py-1.5 !text-[12.5px]">
                    Set recurring job
                  </button>
                  {profile.portalEmails.length > 0 && (
                    <span className="rounded-full bg-cobalt/10 px-3 py-1.5 text-[12px] font-bold text-cobalt dark:bg-skyblue/15 dark:text-skyblue">
                      portal: {profile.portalEmails[0]}
                    </span>
                  )}
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-bold">Notes (gate codes, preferences)</span>
                  {notesDraft !== null ? (
                    <div className="flex gap-2">
                      <input className="input" value={notesDraft} onChange={(e) => setNotesDraft(e.target.value)} />
                      <button type="button" onClick={saveNotes} className="btn-primary shrink-0 !px-4 !text-[13px]">
                        Save
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setNotesDraft(profile.client.notes)}
                      className="rounded-xl border border-dashed border-ink/20 px-3 py-2 text-left text-[13px] text-ink/70 dark:border-line-dark dark:text-white/70"
                    >
                      {profile.client.notes || "Tap to add notes…"}
                    </button>
                  )}
                </label>

                {recOpen && (
                  <div className="space-y-2.5 rounded-2xl border border-cobalt/30 p-3.5 dark:border-skyblue/40">
                    <p className="text-[13px] font-extrabold">Recurring job — visits appear on the calendar automatically</p>
                    <div className="grid grid-cols-2 gap-2">
                      <select className="input" value={recForm.service_id} onChange={(e) => setRecForm({ ...recForm, service_id: e.target.value })}>
                        {services.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      <select className="input" value={recForm.cadence} onChange={(e) => setRecForm({ ...recForm, cadence: e.target.value })}>
                        <option value="weekly">Weekly</option>
                        <option value="biweekly">Every 2 weeks</option>
                        <option value="monthly">Every 4 weeks</option>
                      </select>
                      <input placeholder="Address" className="input" value={recForm.address} onChange={(e) => setRecForm({ ...recForm, address: e.target.value })} />
                      <select className="input" value={recForm.crew_id} onChange={(e) => setRecForm({ ...recForm, crew_id: e.target.value })}>
                        <option value="">Default crew</option>
                        {crews.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <input type="time" className="input" value={recForm.window_start} onChange={(e) => setRecForm({ ...recForm, window_start: e.target.value })} />
                      <input type="time" className="input" value={recForm.window_end} onChange={(e) => setRecForm({ ...recForm, window_end: e.target.value })} />
                      <input placeholder="Price KES (optional)" type="number" className="input" value={recForm.price_kes} onChange={(e) => setRecForm({ ...recForm, price_kes: e.target.value })} />
                      <input type="date" className="input" value={recForm.start_date} onChange={(e) => setRecForm({ ...recForm, start_date: e.target.value })} />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAYS.map((w, i) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => toggleWeekday(i)}
                          className={`rounded-full px-3 py-1.5 text-[12px] font-bold ${
                            recForm.weekdays.includes(i) ? "bg-cobalt text-white" : "bg-ink/5 text-ink/60 dark:bg-white/10 dark:text-white/60"
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={busy || !recForm.weekdays.length}
                      onClick={async () => {
                        const out = await post("/api/admin/recurring", {
                          ...recForm,
                          client_id: profile.client.id,
                          crew_id: recForm.crew_id || null,
                          price_kes: recForm.price_kes || null,
                          area_id: profile.client.default_area_id,
                        });
                        if (out.ok) {
                          setRecOpen(false);
                          if (out.bookings_generated) alert(`${out.bookings_generated} upcoming visit(s) auto-created.`);
                        }
                      }}
                      className="btn-primary w-full !py-2 !text-[13px] disabled:opacity-50"
                    >
                      Create recurring job
                    </button>
                  </div>
                )}
              </div>

              {/* Recurring rules */}
              {profile.recurring.length > 0 && (
                <div className="floating-card overflow-hidden">
                  <p className="border-b border-ink/10 px-4 py-2.5 text-[13.5px] font-extrabold dark:border-line-dark">Recurring schedules</p>
                  <ul className="divide-y divide-ink/8 dark:divide-line-dark">
                    {profile.recurring.map((r) => {
                      let wds: number[] = [];
                      try {
                        wds = JSON.parse(r.weekdays);
                      } catch {}
                      return (
                        <li key={r.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[13px]">
                          <span className="font-extrabold">{r.service_name}</span>
                          <span className="microlabel text-ink/50 dark:text-white/50">
                            {r.cadence} · {wds.map((d) => WEEKDAYS[d]).join(", ")} · {r.window_start}–{r.window_end} · {r.crew_name ?? "no crew"}
                          </span>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              await fetch(`/api/admin/recurring/${r.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ active: !r.active }),
                              });
                              router.refresh();
                            }}
                            className={`ml-auto rounded-full px-3 py-1 text-[11.5px] font-bold ${r.active ? "bg-emerald-600 text-white" : "bg-stone-300 text-stone-700 dark:bg-white/10 dark:text-stone-300"}`}
                          >
                            {r.active ? "Active" : "Paused"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Job history */}
              <div className="floating-card overflow-hidden">
                <p className="border-b border-ink/10 px-4 py-2.5 text-[13.5px] font-extrabold dark:border-line-dark">Job history</p>
                <ul className="divide-y divide-ink/8 dark:divide-line-dark">
                  {profile.bookings.map((b) => (
                    <li key={b.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[13px]">
                      <span className="font-mono text-[12px] tabular-nums">{b.date}</span>
                      <span className="font-bold">{b.service_name}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusChipClass(b.status)}`}>{b.status.replace("_", " ")}</span>
                      <span className="text-ink/55 dark:text-white/55">{b.crew_name ?? "—"}</span>
                      <span className="ml-auto font-semibold">{b.price_kes ? kes(b.price_kes) : "—"}</span>
                    </li>
                  ))}
                  {profile.bookings.length === 0 && <li className="px-4 py-3 text-[13px] text-ink/50 dark:text-white/50">No jobs yet.</li>}
                </ul>
              </div>

              {/* Payments */}
              <div className="floating-card overflow-hidden">
                <p className="border-b border-ink/10 px-4 py-2.5 text-[13.5px] font-extrabold dark:border-line-dark">Payments</p>
                <ul className="divide-y divide-ink/8 dark:divide-line-dark">
                  {profile.payments.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center gap-x-3 px-4 py-2.5 text-[13px]">
                      <span className="font-mono text-[12px]">{p.mpesa_ref || p.method}</span>
                      <span className="text-ink/55 dark:text-white/55">{p.kind} · {p.method}</span>
                      <span className="text-ink/55 dark:text-white/55">booking #{p.booking_id}</span>
                      <span className="ml-auto font-bold">{kes(p.amount_kes)}</span>
                    </li>
                  ))}
                  {profile.payments.length === 0 && <li className="px-4 py-3 text-[13px] text-ink/50 dark:text-white/50">No payments recorded.</li>}
                </ul>
              </div>
            </>
          ) : (
            <div className="floating-card p-6 text-[14px] text-ink/50 dark:text-white/50">
              Tap a client to see history, notes and recurring schedules.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
