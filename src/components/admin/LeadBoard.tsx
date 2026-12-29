"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { kes, kesRange, statusChipClass } from "@/lib/format";
import { waLink } from "@/lib/phone";

export type LeadRow = {
  id: number;
  ref: string;
  name: string;
  phone: string;
  service_id: number;
  size_band: string;
  addons: string;
  est_low_kes: number | null;
  est_high_kes: number | null;
  final_kes: number | null;
  location_text: string;
  message: string;
  source: string;
  status: string;
  created_at: string;
  decided_at: string | null;
  client_id: number | null;
  service_name: string;
  client_name: string | null;
  client_address: string | null;
  client_area_id: number | null;
};

type Opt = { id: number; name: string };
type Area = { id: number; name: string; zone_id: number };

const FILTERS = ["all", "new", "quoted", "won", "lost", "booked"] as const;

export default function LeadBoard({
  quotes,
  services,
  crews,
  areas,
  zones,
  weekly,
}: {
  quotes: LeadRow[];
  services: Opt[];
  crews: Opt[];
  areas: Area[];
  zones: Opt[];
  weekly: { new: number; quoted: number; won: number };
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [selectedId, setSelectedId] = useState<number | null>(quotes.find((q) => q.status === "new")?.id ?? null);
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [finalKes, setFinalKes] = useState<string>("");
  const [showBookForm, setShowBookForm] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [bookForm, setBookForm] = useState({ date: "", window_start: "09:00", window_end: "12:00", crew_id: "" });
  const [logForm, setLogForm] = useState({ name: "", phone: "", service_id: String(services[0]?.id ?? ""), location: "", message: "", source: "whatsapp" });

  const selected = quotes.find((q) => q.id === selectedId) ?? null;
  const visible = filter === "all" ? quotes : quotes.filter((q) => q.status === filter);

  async function patchQuote(body: Record<string, unknown>) {
    if (!selected) return;
    setBusy(true);
    setError("");
    const res = await fetch(`/api/admin/quotes/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const out = await res.json();
    setBusy(false);
    if (!out.ok) setError(out.error || "Failed");
    else {
      router.refresh();
      setSelectedId(null);
      setShowBookForm(false);
    }
  }

  async function createBooking() {
    if (!selected) return;
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quote_id: selected.id,
        client_id: selected.client_id,
        service_id: selected.service_id,
        address: selected.client_address || selected.location_text,
        area_id: selected.client_area_id,
        date: bookForm.date,
        window_start: bookForm.window_start,
        window_end: bookForm.window_end,
        crew_id: bookForm.crew_id ? Number(bookForm.crew_id) : null,
        price_kes: selected.final_kes,
      }),
    });
    const out = await res.json();
    setBusy(false);
    if (!out.ok) setError(out.error || "Failed to book");
    else {
      setShowBookForm(false);
      setSelectedId(null);
      router.refresh();
      alert(`Booked. WhatsApp confirmation ready:\n\n${out.wa_confirm ?? "(customer opted out)"}`);
    }
  }

  async function logLead() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(logForm),
    });
    const out = await res.json();
    setBusy(false);
    if (!out.ok) setError(out.error || "Failed");
    else {
      setLogOpen(false);
      setLogForm({ ...logForm, name: "", phone: "", location: "", message: "" });
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="microlabel text-cobalt dark:text-skyblue">This week: {weekly.new} new · {weekly.quoted} quoted · {weekly.won} won</p>
          <h1 className="font-display text-[26px] font-semibold md:text-[30px]">Leads & Quotes</h1>
        </div>
        <button type="button" onClick={() => setLogOpen(!logOpen)} className="btn-secondary !py-2 !text-[13px]">
          <span className="material-symbols-outlined text-[16px]" aria-hidden>
            add_comment
          </span>
          Log WhatsApp lead
        </button>
      </div>

      {logOpen && (
        <div className="floating-card space-y-3 p-4">
          <p className="text-[13.5px] font-extrabold">Log a lead that arrived on WhatsApp / phone</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input placeholder="Name" className="input" value={logForm.name} onChange={(e) => setLogForm({ ...logForm, name: e.target.value })} />
            <input placeholder="07XX…" className="input" value={logForm.phone} onChange={(e) => setLogForm({ ...logForm, phone: e.target.value })} />
            <select className="input" value={logForm.service_id} onChange={(e) => setLogForm({ ...logForm, service_id: e.target.value })}>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input placeholder="Area (e.g. Kilimani)" className="input" value={logForm.location} onChange={(e) => setLogForm({ ...logForm, location: e.target.value })} />
            <select className="input" value={logForm.source} onChange={(e) => setLogForm({ ...logForm, source: e.target.value })}>
              <option value="whatsapp">WhatsApp</option>
              <option value="phone">Phone call</option>
              <option value="instagram">Instagram</option>
              <option value="walk_in">Walk-in</option>
            </select>
            <input placeholder="What do they need?" className="input" value={logForm.message} onChange={(e) => setLogForm({ ...logForm, message: e.target.value })} />
          </div>
          <button type="button" onClick={logLead} disabled={busy} className="btn-primary !py-2 !text-[13px] disabled:opacity-50">
            Add to pipeline
          </button>
        </div>
      )}

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-bold capitalize transition-colors ${
              filter === f ? "bg-cobalt text-white" : "bg-ink/5 text-ink/60 dark:bg-white/10 dark:text-white/60"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {error && <p className="rounded-xl bg-red-50 p-2.5 text-[13px] font-semibold text-danger dark:bg-danger/15">{error}</p>}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* List */}
        <div className="floating-card overflow-hidden lg:col-span-7">
          {visible.length === 0 ? (
            <p className="px-4 py-6 text-[14px] text-ink/50 dark:text-white/50">No leads in this view.</p>
          ) : (
            <ul className="divide-y divide-ink/8 dark:divide-line-dark">
              {visible.map((q) => (
                <li key={q.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(q.id);
                      setFinalKes(q.final_kes ? String(q.final_kes) : q.est_low_kes ? String(Math.round((q.est_low_kes + (q.est_high_kes ?? q.est_low_kes)) / 2)) : "");
                      setShowBookForm(false);
                    }}
                    className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors ${selectedId === q.id ? "bg-cobalt/5 dark:bg-skyblue/10" : "hover:bg-ink/[0.03] dark:hover:bg-white/5"}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-extrabold">
                        <span className="font-mono text-[12px] text-ink/45 dark:text-white/45">{q.ref}</span> {q.name}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusChipClass(q.status)}`}>{q.status}</span>
                    </div>
                    <p className="microlabel text-ink/50 dark:text-white/50">
                      {q.service_name} · {q.size_band || "—"} · {q.location_text || "—"} · {q.source} · {q.created_at.slice(0, 10)}
                    </p>
                    <p className="text-[12.5px] font-semibold text-cobalt dark:text-skyblue">
                      {q.final_kes ? kes(q.final_kes) : q.est_low_kes ? `est ${kesRange(q.est_low_kes, q.est_high_kes)}` : "no estimate"}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Detail */}
        <div className="lg:col-span-5">
          {selected ? (
            <div className="floating-card space-y-4 p-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-[20px] font-semibold">{selected.name}</h2>
                  <span className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold ${statusChipClass(selected.status)}`}>{selected.status}</span>
                </div>
                <p className="microlabel mt-1 text-ink/50 dark:text-white/50">
                  {selected.ref} · {selected.source} · {selected.created_at.slice(0, 16).replace("T", " ")}
                </p>
              </div>

              <div className="rounded-2xl bg-cream-deep/70 p-3.5 text-[13.5px] dark:bg-black/20">
                <p><b>Service:</b> {selected.service_name}{selected.size_band ? ` · ${selected.size_band} bedrooms/zones` : ""}</p>
                <p><b>Where:</b> {selected.location_text || "—"}</p>
                {JSON.parse(selected.addons || "[]").length > 0 && <p><b>Add-ons:</b> {(JSON.parse(selected.addons) as string[]).join(", ")}</p>}
                {selected.message && <p className="mt-1.5 text-ink/70 dark:text-white/70">&ldquo;{selected.message}&rdquo;</p>}
                <p className="mt-2 font-bold text-cobalt dark:text-skyblue">
                  {selected.est_low_kes ? `Calculator estimate: ${kesRange(selected.est_low_kes, selected.est_high_kes)}` : "No calculator estimate"}
                </p>
              </div>

              {selected.status === "new" && (
                <div className="space-y-2">
                  <p className="text-[13px] font-extrabold">Send estimate (marks quoted)</p>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      placeholder="Final KES"
                      className="input"
                      value={finalKes}
                      onChange={(e) => setFinalKes(e.target.value)}
                    />
                    <button
                      type="button"
                      disabled={busy || !finalKes}
                      onClick={() => patchQuote({ status: "quoted", final_kes: Number(finalKes) })}
                      className="btn-primary shrink-0 !px-4 !text-[13px] disabled:opacity-50"
                    >
                      Send
                    </button>
                  </div>
                  <a
                    href={waLink(selected.phone, `Hi ${selected.name}, your Zen Fresh quote ${selected.ref} for ${selected.service_name} (${selected.location_text}): ${finalKes ? kes(Number(finalKes)) : "…"} — valid for 7 days. Approve and we lock in your date + arrival window.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-[13px] font-bold text-white"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden>
                      chat
                    </span>
                    WhatsApp the quote
                  </a>
                </div>
              )}

              {selected.status === "quoted" && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={busy} onClick={() => patchQuote({ status: "won" })} className="rounded-full bg-emerald-600 px-4 py-2 text-[13px] font-bold text-white disabled:opacity-50">
                    Mark won
                  </button>
                  <button type="button" disabled={busy} onClick={() => patchQuote({ status: "lost" })} className="rounded-full border border-danger/50 px-4 py-2 text-[13px] font-bold text-danger disabled:opacity-50">
                    Mark lost
                  </button>
                  <button type="button" disabled={busy} onClick={() => setShowBookForm(!showBookForm)} className="btn-primary !px-4 !py-2 !text-[13px]">
                    Create booking
                  </button>
                </div>
              )}

              {selected.status === "won" && (
                <button type="button" disabled={busy} onClick={() => setShowBookForm(!showBookForm)} className="btn-primary w-full !text-[13.5px]">
                  Create booking (locks date + window)
                </button>
              )}

              {showBookForm && selected.client_id && (
                <div className="space-y-2.5 rounded-2xl border border-cobalt/30 p-3.5 dark:border-skyblue/40">
                  <p className="text-[13px] font-extrabold">Book {selected.client_name} — {selected.service_name}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1 text-[12px] font-bold">
                      Date
                      <input type="date" className="input" value={bookForm.date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setBookForm({ ...bookForm, date: e.target.value })} />
                    </label>
                    <label className="flex flex-col gap-1 text-[12px] font-bold">
                      Crew
                      <select className="input" value={bookForm.crew_id} onChange={(e) => setBookForm({ ...bookForm, crew_id: e.target.value })}>
                        <option value="">Assign later</option>
                        {crews.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[12px] font-bold">
                      Window start
                      <input type="time" className="input" value={bookForm.window_start} onChange={(e) => setBookForm({ ...bookForm, window_start: e.target.value })} />
                    </label>
                    <label className="flex flex-col gap-1 text-[12px] font-bold">
                      Window end
                      <input type="time" className="input" value={bookForm.window_end} onChange={(e) => setBookForm({ ...bookForm, window_end: e.target.value })} />
                    </label>
                  </div>
                  <button type="button" disabled={busy || !bookForm.date} onClick={createBooking} className="btn-primary w-full !py-2 !text-[13px] disabled:opacity-50">
                    Confirm booking
                  </button>
                  <p className="microlabel text-ink/45 dark:text-white/45">Server blocks double-booked crews · customer gets a WhatsApp confirmation</p>
                </div>
              )}
              {showBookForm && !selected.client_id && (
                <p className="text-[12.5px] font-semibold text-danger">This lead has no client record yet — mark it won first (auto-creates the client), then book.</p>
              )}
            </div>
          ) : (
            <div className="floating-card p-6 text-[14px] text-ink/50 dark:text-white/50">Tap a lead to work it.</div>
          )}
        </div>
      </div>
    </div>
  );
}
