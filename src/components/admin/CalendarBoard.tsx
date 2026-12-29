"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addDays, prettyDate, WEEKDAYS } from "@/lib/format";

export type CalBooking = {
  id: number;
  date: string;
  window_start: string;
  window_end: string;
  status: string;
  price_kes: number | null;
  address: string;
  notes: string;
  crew_id: number | null;
  service_id: number;
  client_id: number;
  client_name: string;
  client_phone: string;
  service_name: string;
  crew_name: string | null;
  area_name: string | null;
  zone_id: number | null;
  recurring_id: number | null;
};

type Opt = { id: number; name: string };
type Area = { id: number; name: string; zone_id: number };
type Client = { id: number; name: string; phone: string; address: string; default_area_id: number | null };

const ZONE_COLORS = ["border-cobalt", "border-emerald-600", "border-amber-600", "border-violet-600", "border-rose-600"];
const zoneColor = (zoneId: number | null) => ZONE_COLORS[(zoneId ?? 0) % ZONE_COLORS.length];

export default function CalendarBoard({
  weekStart,
  weekEnd,
  today,
  bookings,
  clients,
  services,
  crews,
  zones,
  areas,
}: {
  weekStart: string;
  weekEnd: string;
  today: string;
  bookings: CalBooking[];
  clients: Client[];
  services: Opt[];
  crews: Opt[];
  zones: Opt[];
  areas: Area[];
}) {
  const router = useRouter();
  const days: string[] = [];
  for (let i = 0; i < 7; i++) days.push(addDays(weekStart, i));

  const [selected, setSelected] = useState<CalBooking | null>(null);
  const [createFor, setCreateFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Edit form state (loaded from the selected booking)
  const [edit, setEdit] = useState({ date: "", window_start: "", window_end: "", crew_id: "", status: "", notes: "" });
  // Create form state
  const [create, setCreate] = useState({
    client_id: "",
    service_id: String(services[0]?.id ?? ""),
    address: "",
    area_id: "",
    date: "",
    window_start: "09:00",
    window_end: "12:00",
    crew_id: "",
    price_kes: "",
    notes: "",
  });

  function openEdit(b: CalBooking) {
    setSelected(b);
    setEdit({
      date: b.date,
      window_start: b.window_start,
      window_end: b.window_end,
      crew_id: b.crew_id ? String(b.crew_id) : "",
      status: b.status,
      notes: b.notes,
    });
    setError("");
  }

  function openCreate(date: string) {
    setCreateFor(date);
    setCreate({ ...create, date });
    setError("");
  }

  async function saveEdit() {
    if (!selected) return;
    setBusy(true);
    setError("");
    const res = await fetch(`/api/admin/bookings/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: edit.date,
        window_start: edit.window_start,
        window_end: edit.window_end,
        crew_id: edit.crew_id ? Number(edit.crew_id) : null,
        status: edit.status,
        notes: edit.notes,
      }),
    });
    const out = await res.json();
    setBusy(false);
    if (!out.ok) setError(out.error || "Failed");
    else {
      setSelected(null);
      router.refresh();
    }
  }

  async function saveCreate() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: Number(create.client_id),
        service_id: Number(create.service_id),
        address: create.address,
        area_id: create.area_id ? Number(create.area_id) : null,
        date: create.date,
        window_start: create.window_start,
        window_end: create.window_end,
        crew_id: create.crew_id ? Number(create.crew_id) : null,
        price_kes: create.price_kes ? Number(create.price_kes) : null,
        notes: create.notes,
      }),
    });
    const out = await res.json();
    setBusy(false);
    if (!out.ok) setError(out.error || "Failed");
    else {
      setCreateFor(null);
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="microlabel text-cobalt dark:text-skyblue">
            Week view · colored edge = dispatch zone
          </p>
          <h1 className="font-display text-[26px] font-semibold md:text-[30px]">Calendar</h1>
        </div>
        <div className="flex items-center gap-2">
          <a href={`/admin/calendar?week=${addDays(weekStart, -7)}`} className="rounded-full border border-ink/15 px-3 py-1.5 text-[13px] font-bold dark:border-line-dark">
            ← Prev
          </a>
          <a href="/admin/calendar" className="rounded-full border border-ink/15 px-3 py-1.5 text-[13px] font-bold dark:border-line-dark">
            This week
          </a>
          <a href={`/admin/calendar?week=${addDays(weekStart, 7)}`} className="rounded-full border border-ink/15 px-3 py-1.5 text-[13px] font-bold dark:border-line-dark">
            Next →
          </a>
        </div>
      </div>

      <div className="space-y-3">
        {days.map((d) => {
          const dayBookings = bookings.filter((b) => b.date === d);
          const isToday = d === today;
          return (
            <div key={d} className={`floating-card p-3.5 ${isToday ? "border-2 !border-cobalt dark:!border-skyblue" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <p className={`text-[13.5px] font-extrabold ${isToday ? "text-cobalt dark:text-skyblue" : ""}`}>
                  {WEEKDAYS[new Date(`${d}T12:00:00`).getDay()]} · {prettyDate(d)}
                  {isToday ? " · today" : ""}
                </p>
                <button
                  type="button"
                  onClick={() => openCreate(d)}
                  className="inline-flex items-center gap-1 rounded-full bg-ink/5 px-3 py-1 text-[12px] font-bold hover:bg-cobalt hover:text-white dark:bg-white/10"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden>
                    add
                  </span>
                  Book
                </button>
              </div>
              {dayBookings.length === 0 ? (
                <p className="mt-2 text-[12.5px] text-ink/40 dark:text-white/40">No jobs — tap Book to add.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {dayBookings.map((b) => (
                    <li key={b.id}>
                      <button
                        type="button"
                        onClick={() => openEdit(b)}
                        className={`flex w-full flex-wrap items-center gap-x-3 gap-y-0.5 rounded-xl border-l-4 bg-ink/[0.03] px-3 py-2 text-left dark:bg-white/5 ${zoneColor(b.zone_id)}`}
                      >
                        <span className="font-mono text-[12.5px] font-semibold tabular-nums">
                          {b.window_start}–{b.window_end}
                        </span>
                        <span className="text-[13.5px] font-extrabold">{b.client_name}</span>
                        <span className="text-[12.5px] text-ink/60 dark:text-white/60">{b.service_name}</span>
                        <span className="text-[12.5px] font-semibold text-cobalt dark:text-skyblue">{b.crew_name ?? "unassigned"}</span>
                        {b.recurring_id && <span className="rounded-full bg-citron/25 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 dark:text-citron">recurring</span>}
                        <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold ${b.status === "confirmed" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : b.status === "done" ? "bg-stone-200 text-stone-700 dark:bg-white/10 dark:text-stone-300" : b.status === "cancelled" ? "bg-danger/10 text-danger dark:bg-danger/20 dark:text-red-300" : "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300"}`}>
                          {b.status.replace("_", " ")}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {/* Edit booking */}
      {selected && (
        <Modal title={`Booking #${selected.id} — ${selected.client_name}`} onClose={() => setSelected(null)}>
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Date">
              <input type="date" className="input" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} />
            </Field>
            <Field label="Crew">
              <select className="input" value={edit.crew_id} onChange={(e) => setEdit({ ...edit, crew_id: e.target.value })}>
                <option value="">Unassigned</option>
                {crews.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Window start">
              <input type="time" className="input" value={edit.window_start} onChange={(e) => setEdit({ ...edit, window_start: e.target.value })} />
            </Field>
            <Field label="Window end">
              <input type="time" className="input" value={edit.window_end} onChange={(e) => setEdit({ ...edit, window_end: e.target.value })} />
            </Field>
            <Field label="Status">
              <select className="input" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>
                {["confirmed", "in_progress", "done", "cancelled"].map((s) => (
                  <option key={s} value={s}>
                    {s.replace("_", " ")}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Address">
              <input className="input" value={selected.address} readOnly disabled />
            </Field>
          </div>
          <Field label="Notes">
            <textarea rows={2} className="input" value={edit.notes} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} />
          </Field>
          {error && <p className="rounded-xl bg-red-50 p-2.5 text-[13px] font-semibold text-danger dark:bg-danger/15">{error}</p>}
          <button type="button" onClick={saveEdit} disabled={busy} className="btn-primary w-full disabled:opacity-50">
            {busy ? "Saving…" : "Save changes"}
          </button>
          <p className="microlabel text-ink/45 dark:text-white/45">Crew conflicts are blocked server-side on save</p>
        </Modal>
      )}

      {/* Create booking */}
      {createFor && (
        <Modal title={`New booking · ${prettyDate(createFor)}`} onClose={() => setCreateFor(null)}>
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Client">
              <select
                className="input"
                value={create.client_id}
                onChange={(e) => {
                  const c = clients.find((x) => String(x.id) === e.target.value);
                  setCreate({
                    ...create,
                    client_id: e.target.value,
                    address: c?.address ?? "",
                    area_id: c?.default_area_id ? String(c.default_area_id) : "",
                  });
                }}
              >
                <option value="">Select client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Service">
              <select className="input" value={create.service_id} onChange={(e) => setCreate({ ...create, service_id: e.target.value })}>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date">
              <input type="date" className="input" value={create.date} onChange={(e) => setCreate({ ...create, date: e.target.value })} />
            </Field>
            <Field label="Crew">
              <select className="input" value={create.crew_id} onChange={(e) => setCreate({ ...create, crew_id: e.target.value })}>
                <option value="">Assign later</option>
                {crews.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Window start">
              <input type="time" className="input" value={create.window_start} onChange={(e) => setCreate({ ...create, window_start: e.target.value })} />
            </Field>
            <Field label="Window end">
              <input type="time" className="input" value={create.window_end} onChange={(e) => setCreate({ ...create, window_end: e.target.value })} />
            </Field>
            <Field label="Zone / area">
              <select className="input" value={create.area_id} onChange={(e) => setCreate({ ...create, area_id: e.target.value })}>
                <option value="">—</option>
                {zones.map((z) => (
                  <optgroup key={z.id} label={z.name}>
                    {areas
                      .filter((a) => a.zone_id === z.id)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            <Field label="Price (KES, optional)">
              <input type="number" inputMode="numeric" className="input" value={create.price_kes} onChange={(e) => setCreate({ ...create, price_kes: e.target.value })} />
            </Field>
          </div>
          <Field label="Address">
            <input className="input" value={create.address} onChange={(e) => setCreate({ ...create, address: e.target.value })} />
          </Field>
          <Field label="Notes">
            <input className="input" value={create.notes} onChange={(e) => setCreate({ ...create, notes: e.target.value })} />
          </Field>
          {error && <p className="rounded-xl bg-red-50 p-2.5 text-[13px] font-semibold text-danger dark:bg-danger/15">{error}</p>}
          <button type="button" onClick={saveCreate} disabled={busy || !create.client_id || !create.address} className="btn-primary w-full disabled:opacity-50">
            {busy ? "Booking…" : "Create booking"}
          </button>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button aria-label="Close" className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 max-h-[85vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl dark:bg-panel-dark">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink/5 dark:bg-white/10">
            <span className="material-symbols-outlined text-[18px]" aria-hidden>
              close
            </span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[12px] font-bold">{label}</span>
      {children}
    </label>
  );
}
