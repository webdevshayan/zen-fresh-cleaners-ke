"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type RateRow = { id: number; service_id: number; size_band: string; low_kes: number; high_kes: number };

type Svc = { id: number; name: string; slug: string; unit_type: string; active: number };
type Addon = { id: number; service_id: number | null; name: string; price_low_kes: number; price_high_kes: number; active: number };
type Crew = { id: number; name: string; phone: string; members: string; active: number };
type Zone = { id: number; name: string; same_day: number };
type Area = { id: number; zone_id: number; name: string };

const BANDS = ["1–2", "3–4", "5+"];
const TEMPLATES: { key: string; label: string }[] = [
  { key: "quote_ack", label: "Quote acknowledgement (\"we got it\")" },
  { key: "quote_sent", label: "Quote delivered" },
  { key: "booking_confirmed", label: "Booking confirmation" },
  { key: "day_before_reminder", label: "Day-before reminder" },
  { key: "payment_receipt", label: "Payment receipt" },
  { key: "job_done_thanks", label: "Post-job thank-you + review ask" },
];

export default function SettingsBoard({
  services,
  rates,
  addons,
  crews,
  zones,
  areas,
  templates,
}: {
  services: Svc[];
  rates: RateRow[];
  addons: Addon[];
  crews: Crew[];
  zones: Zone[];
  areas: Area[];
  templates: Record<string, boolean>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState<Record<string, { low: string; high: string }>>({});
  const [newAddon, setNewAddon] = useState({ name: "", price_low_kes: "", price_high_kes: "", service_id: "" });
  const [newCrew, setNewCrew] = useState({ name: "", phone: "", members: "" });
  const [newZone, setNewZone] = useState({ name: "", same_day: true });
  const [newArea, setNewArea] = useState({ zone_id: "", name: "" });
  const [tplState, setTplState] = useState(templates);

  async function call(url: string, method: "POST" | "PATCH", body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const out = await res.json();
    setBusy(false);
    if (!out.ok) setError(out.error || "Failed");
    else router.refresh();
    return out;
  }

  function draftKey(serviceId: number, band: string) {
    return `${serviceId}|${band}`;
  }

  async function saveRate(serviceId: number, band: string) {
    const d = drafts[draftKey(serviceId, band)];
    if (!d) return;
    await call("/api/admin/rates", "POST", {
      service_id: serviceId,
      size_band: band,
      low_kes: Number(d.low),
      high_kes: Number(d.high),
    });
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[draftKey(serviceId, band)];
      return next;
    });
  }

  async function saveTemplates() {
    await call("/api/admin/settings", "POST", {
      entries: [{ key: "templates", value: tplState }],
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="microlabel text-cobalt dark:text-skyblue">Rate card · crews · zones · templates</p>
        <h1 className="font-display text-[26px] font-semibold md:text-[30px]">Settings</h1>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-2.5 text-[13px] font-semibold text-danger dark:bg-danger/15">{error}</p>}

      {/* Rate card editor (M2) — powers the public instant estimate */}
      <section className="floating-card overflow-hidden">
        <div className="border-b border-ink/10 px-4 py-3 dark:border-line-dark">
          <h2 className="text-[15px] font-extrabold">Rate card</h2>
          <p className="text-[12.5px] text-ink/55 dark:text-white/55">Drives the public instant estimate — changes go live immediately, no deploy.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead>
              <tr className="bg-cream-deep/60 text-[12px] font-bold dark:bg-black/20">
                <th className="p-3">Service</th>
                <th className="p-3">Size band</th>
                <th className="p-3">Low KES</th>
                <th className="p-3">High KES</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) =>
                BANDS.map((band) => {
                  const r = rates.find((x) => x.service_id === s.id && x.size_band === band);
                  const key = draftKey(s.id, band);
                  const d = drafts[key];
                  return (
                    <tr key={key} className="border-t border-ink/8 dark:border-line-dark">
                      <td className="p-3 font-bold">{s.name}</td>
                      <td className="p-3 font-mono text-[12px]">{band}</td>
                      <td className="p-3">
                        <input
                          type="number"
                          className="input !w-28 !px-2 !py-1.5"
                          value={d?.low ?? (r ? String(r.low_kes) : "")}
                          onChange={(e) => setDrafts({ ...drafts, [key]: { low: e.target.value, high: d?.high ?? String(r?.high_kes ?? "") } })}
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          className="input !w-28 !px-2 !py-1.5"
                          value={d?.high ?? (r ? String(r.high_kes) : "")}
                          onChange={(e) => setDrafts({ ...drafts, [key]: { low: d?.low ?? String(r?.low_kes ?? ""), high: e.target.value } })}
                        />
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          disabled={busy || !d}
                          onClick={() => saveRate(s.id, band)}
                          className="rounded-full bg-cobalt px-3.5 py-1.5 text-[12px] font-bold text-white disabled:opacity-30"
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                  );
                }),
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Services */}
      <section className="floating-card overflow-hidden">
        <div className="border-b border-ink/10 px-4 py-3 dark:border-line-dark">
          <h2 className="text-[15px] font-extrabold">Services</h2>
          <p className="text-[12.5px] text-ink/55 dark:text-white/55">Inactive services disappear from the site calculator and forms.</p>
        </div>
        <ul className="divide-y divide-ink/8 dark:divide-line-dark">
          {services.map((s) => (
            <li key={s.id} className="flex items-center gap-3 px-4 py-2.5 text-[13.5px]">
              <span className="font-bold">{s.name}</span>
              <span className="microlabel text-ink/45 dark:text-white/45">{s.slug} · {s.unit_type}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => call(`/api/admin/services/${s.id}`, "PATCH", { active: !s.active })}
                className={`ml-auto rounded-full px-3 py-1 text-[11.5px] font-bold ${s.active ? "bg-emerald-600 text-white" : "bg-stone-300 text-stone-700 dark:bg-white/10 dark:text-stone-300"}`}
              >
                {s.active ? "Active" : "Hidden"}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Add-ons */}
      <section className="floating-card overflow-hidden">
        <div className="border-b border-ink/10 px-4 py-3 dark:border-line-dark">
          <h2 className="text-[15px] font-extrabold">Add-ons</h2>
        </div>
        <ul className="divide-y divide-ink/8 dark:divide-line-dark">
          {addons.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[13.5px]">
              <span className="font-bold">{a.name}</span>
              <span className="microlabel text-ink/45 dark:text-white/45">
                {a.service_id ? services.find((s) => s.id === a.service_id)?.name ?? "?" : "global"} · KES {a.price_low_kes.toLocaleString()}–{a.price_high_kes.toLocaleString()}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => call(`/api/admin/addons/${a.id}`, "PATCH", { active: !a.active })}
                className={`ml-auto rounded-full px-3 py-1 text-[11.5px] font-bold ${a.active ? "bg-emerald-600 text-white" : "bg-stone-300 text-stone-700 dark:bg-white/10 dark:text-stone-300"}`}
              >
                {a.active ? "Active" : "Hidden"}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2 border-t border-ink/10 p-4 dark:border-line-dark">
          <input placeholder="Add-on name" className="input !w-44" value={newAddon.name} onChange={(e) => setNewAddon({ ...newAddon, name: e.target.value })} />
          <input placeholder="Low KES" type="number" className="input !w-28" value={newAddon.price_low_kes} onChange={(e) => setNewAddon({ ...newAddon, price_low_kes: e.target.value })} />
          <input placeholder="High KES" type="number" className="input !w-28" value={newAddon.price_high_kes} onChange={(e) => setNewAddon({ ...newAddon, price_high_kes: e.target.value })} />
          <select className="input !w-48" value={newAddon.service_id} onChange={(e) => setNewAddon({ ...newAddon, service_id: e.target.value })}>
            <option value="">Global (all services)</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} only
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy || !newAddon.name}
            onClick={async () => {
              const ok = await call("/api/admin/addons", "POST", newAddon);
              if (ok) setNewAddon({ name: "", price_low_kes: "", price_high_kes: "", service_id: "" });
            }}
            className="btn-primary !py-2 !text-[13px] disabled:opacity-40"
          >
            Add add-on
          </button>
        </div>
      </section>

      {/* Crews */}
      <section className="floating-card overflow-hidden">
        <div className="border-b border-ink/10 px-4 py-3 dark:border-line-dark">
          <h2 className="text-[15px] font-extrabold">Crews & members</h2>
        </div>
        <ul className="divide-y divide-ink/8 dark:divide-line-dark">
          {crews.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[13.5px]">
              <span className="font-bold">{c.name}</span>
              <span className="microlabel text-ink/45 dark:text-white/45">
                {c.phone || "no phone"} · {(JSON.parse(c.members || "[]") as string[]).join(", ") || "no members"}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => call(`/api/admin/crews/${c.id}`, "PATCH", { active: !c.active })}
                className={`ml-auto rounded-full px-3 py-1 text-[11.5px] font-bold ${c.active ? "bg-emerald-600 text-white" : "bg-stone-300 text-stone-700 dark:bg-white/10 dark:text-stone-300"}`}
              >
                {c.active ? "Active" : "Off"}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2 border-t border-ink/10 p-4 dark:border-line-dark">
          <input placeholder="Crew name" className="input !w-48" value={newCrew.name} onChange={(e) => setNewCrew({ ...newCrew, name: e.target.value })} />
          <input placeholder="Lead phone" className="input !w-40" value={newCrew.phone} onChange={(e) => setNewCrew({ ...newCrew, phone: e.target.value })} />
          <input placeholder="Members (comma-separated)" className="input !w-64" value={newCrew.members} onChange={(e) => setNewCrew({ ...newCrew, members: e.target.value })} />
          <button
            type="button"
            disabled={busy || !newCrew.name}
            onClick={async () => {
              const ok = await call("/api/admin/crews", "POST", {
                ...newCrew,
                members: newCrew.members.split(",").map((m) => m.trim()).filter(Boolean),
              });
              if (ok) setNewCrew({ name: "", phone: "", members: "" });
            }}
            className="btn-primary !py-2 !text-[13px] disabled:opacity-40"
          >
            Add crew
          </button>
        </div>
      </section>

      {/* Zones & areas */}
      <section className="floating-card overflow-hidden">
        <div className="border-b border-ink/10 px-4 py-3 dark:border-line-dark">
          <h2 className="text-[15px] font-extrabold">Dispatch zones & areas</h2>
        </div>
        <ul className="divide-y divide-ink/8 dark:divide-line-dark">
          {zones.map((z) => (
            <li key={z.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[13.5px]">
              <span className="font-bold">{z.name}</span>
              <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-bold dark:bg-white/10">{z.same_day ? "same-day" : "next-day"}</span>
              <span className="text-[12.5px] text-ink/55 dark:text-white/55">
                {areas.filter((a) => a.zone_id === z.id).map((a) => a.name).join(", ") || "no areas"}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2 border-t border-ink/10 p-4 dark:border-line-dark">
          <input placeholder="New zone name" className="input !w-56" value={newZone.name} onChange={(e) => setNewZone({ ...newZone, name: e.target.value })} />
          <label className="flex items-center gap-2 text-[13px] font-bold">
            <input type="checkbox" checked={newZone.same_day} onChange={(e) => setNewZone({ ...newZone, same_day: e.target.checked })} className="h-4 w-4 accent-cobalt" />
            Same-day
          </label>
          <button type="button" disabled={busy || !newZone.name} onClick={() => call("/api/admin/zones", "POST", newZone)} className="btn-secondary !py-2 !text-[13px] disabled:opacity-40">
            Add zone
          </button>
          <select className="input !w-44" value={newArea.zone_id} onChange={(e) => setNewArea({ ...newArea, zone_id: e.target.value })}>
            <option value="">Zone…</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
          <input placeholder="Area name" className="input !w-40" value={newArea.name} onChange={(e) => setNewArea({ ...newArea, name: e.target.value })} />
          <button
            type="button"
            disabled={busy || !newArea.zone_id || !newArea.name}
            onClick={() => call("/api/admin/areas", "POST", newArea)}
            className="btn-secondary !py-2 !text-[13px] disabled:opacity-40"
          >
            Add area
          </button>
        </div>
      </section>

      {/* Notification templates */}
      <section className="floating-card overflow-hidden">
        <div className="border-b border-ink/10 px-4 py-3 dark:border-line-dark">
          <h2 className="text-[15px] font-extrabold">Notification templates</h2>
          <p className="text-[12.5px] text-ink/55 dark:text-white/55">Sent as WhatsApp deep links — no external provider needed.</p>
        </div>
        <ul className="divide-y divide-ink/8 dark:divide-line-dark">
          {TEMPLATES.map((t) => (
            <li key={t.key} className="flex items-center gap-3 px-4 py-2.5 text-[13.5px]">
              <span>{t.label}</span>
              <button
                type="button"
                onClick={() => setTplState({ ...tplState, [t.key]: !tplState[t.key] })}
                className={`ml-auto rounded-full px-3 py-1 text-[11.5px] font-bold ${tplState[t.key] ? "bg-emerald-600 text-white" : "bg-stone-300 text-stone-700 dark:bg-white/10 dark:text-stone-300"}`}
              >
                {tplState[t.key] ? "On" : "Off"}
              </button>
            </li>
          ))}
        </ul>
        <div className="border-t border-ink/10 p-4 dark:border-line-dark">
          <button type="button" onClick={saveTemplates} disabled={busy} className="btn-primary !py-2 !text-[13px]">
            Save template settings
          </button>
        </div>
      </section>
    </div>
  );
}
