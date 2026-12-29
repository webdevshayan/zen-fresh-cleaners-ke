"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { kes, kesRange } from "@/lib/format";
import { waLink } from "@/lib/phone";

export type MoneyBooking = {
  id: number;
  date: string;
  price_kes: number | null;
  status: string;
  address: string;
  client_name: string;
  client_phone: string;
  whatsapp_opt_in: number;
  service_name: string;
  crew_name: string | null;
  paid_total: number;
};

type WeekPayment = {
  amount_kes: number;
  method: string;
  kind: string;
  mpesa_ref: string;
  paid_at: string;
  client_name: string;
  service_name: string;
  booking_id: number;
};

export default function MoneyBoard({
  collected,
  mpesa,
  cash,
  depositsHeld,
  payments,
  outstanding,
  weekLabel,
}: {
  collected: number;
  mpesa: number;
  cash: number;
  depositsHeld: number;
  payments: WeekPayment[];
  outstanding: MoneyBooking[];
  weekLabel: string;
}) {
  const router = useRouter();
  const [payFor, setPayFor] = useState<MoneyBooking | null>(null);
  const [form, setForm] = useState({ amount_kes: "", kind: "full", method: "mpesa_send", mpesa_ref: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receiptLink, setReceiptLink] = useState<string | null>(null);

  function openPay(b: MoneyBooking) {
    setPayFor(b);
    setForm({ amount_kes: String((b.price_kes ?? 0) - b.paid_total || ""), kind: b.paid_total > 0 ? "deposit" : "full", method: "mpesa_send", mpesa_ref: "" });
    setError("");
    setReceiptLink(null);
  }

  async function recordPayment() {
    if (!payFor) return;
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        booking_id: payFor.id,
        amount_kes: Number(form.amount_kes),
        kind: form.kind,
        method: form.method,
        mpesa_ref: form.mpesa_ref,
        price_kes: payFor.price_kes,
      }),
    });
    const out = await res.json();
    setBusy(false);
    if (!out.ok) setError(out.error || "Failed");
    else {
      setReceiptLink(out.wa_receipt ?? null);
      setPayFor(null);
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="microlabel text-cobalt dark:text-skyblue">{weekLabel}</p>
        <h1 className="font-display text-[26px] font-semibold md:text-[30px]">Money</h1>
      </div>

      {/* Stat blocks */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Collected this week" value={kes(collected)} tone="big" />
        <Stat label="M-Pesa" value={kes(mpesa)} />
        <Stat label="Cash" value={kes(cash)} />
        <Stat label="Deposits held" value={kes(depositsHeld)} />
      </div>

      {receiptLink && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-50 p-3.5 text-[13.5px] dark:bg-emerald-500/10">
          <b>Payment recorded.</b> Receipt ready to send:{" "}
          <a href={receiptLink} target="_blank" rel="noopener noreferrer" className="font-bold text-emerald-700 underline dark:text-emerald-300">
            send on WhatsApp
          </a>
        </div>
      )}

      {/* Record payment */}
      {payFor && (
        <div className="floating-card space-y-3 border-2 !border-cobalt p-4 dark:!border-skyblue">
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-extrabold">
              Record payment — {payFor.client_name} · booking #{payFor.id}
            </p>
            <button type="button" onClick={() => setPayFor(null)} className="text-[13px] font-bold text-ink/50 dark:text-white/50">
              Close
            </button>
          </div>
          <p className="text-[12.5px] text-ink/60 dark:text-white/60">
            {payFor.service_name} · {payFor.date} · total {kes(payFor.price_kes)} · paid so far {kes(payFor.paid_total)}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-1 text-[12px] font-bold">
              Amount KES
              <input type="number" inputMode="numeric" className="input" value={form.amount_kes} onChange={(e) => setForm({ ...form, amount_kes: e.target.value })} />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-bold">
              Kind
              <select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                <option value="full">Full payment</option>
                <option value="deposit">Deposit</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-bold">
              Method
              <select className="input" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                <option value="mpesa_send">M-Pesa (send to number)</option>
                <option value="mpesa_till">M-Pesa (till / Paybill)</option>
                <option value="cash">Cash</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-bold">
              M-Pesa ref (required unless cash)
              <input className="input font-mono uppercase" placeholder="SBX1234XYZ" value={form.mpesa_ref} onChange={(e) => setForm({ ...form, mpesa_ref: e.target.value })} />
            </label>
          </div>
          {error && <p className="rounded-xl bg-red-50 p-2.5 text-[13px] font-semibold text-danger dark:bg-danger/15">{error}</p>}
          <button type="button" onClick={recordPayment} disabled={busy || !form.amount_kes} className="btn-primary w-full disabled:opacity-50">
            {busy ? "Recording…" : "Record payment + prepare receipt"}
          </button>
          <p className="microlabel text-ink/45 dark:text-white/45">Daraja STK-ready data model — adding "Pay now" push later needs no schema change</p>
        </div>
      )}

      {/* Outstanding */}
      <section className="floating-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3 dark:border-line-dark">
          <h2 className="text-[15px] font-extrabold">Outstanding per booking</h2>
          <span className="rounded-full bg-danger/10 px-2.5 py-1 text-[11.5px] font-bold text-danger">{outstanding.length} open</span>
        </div>
        <ul className="divide-y divide-ink/8 dark:divide-line-dark">
          {outstanding.map((b) => (
            <li key={b.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-extrabold">
                  {b.client_name} · <span className="text-ink/55 dark:text-white/55">{b.service_name}</span>
                </p>
                <p className="microlabel text-ink/50 dark:text-white/50">
                  {b.date} · {b.status.replace("_", " ")} · paid {kes(b.paid_total)} of {kes(b.price_kes)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-danger/10 px-2.5 py-1 text-[12px] font-bold text-danger">{kes((b.price_kes ?? 0) - b.paid_total)} due</span>
                <button type="button" onClick={() => openPay(b)} className="rounded-full bg-cobalt px-3.5 py-1.5 text-[12.5px] font-bold text-white">
                  Record payment
                </button>
              </div>
            </li>
          ))}
          {outstanding.length === 0 && <li className="px-4 py-5 text-[13.5px] text-ink/50 dark:text-white/50">Nothing outstanding. Every shilling accounted for.</li>}
        </ul>
      </section>

      {/* This week's payments */}
      <section className="floating-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3 dark:border-line-dark">
          <h2 className="text-[15px] font-extrabold">This week&apos;s collections</h2>
          <span className="microlabel text-ink/50 dark:text-white/50">{payments.length} payments</span>
        </div>
        <ul className="divide-y divide-ink/8 dark:divide-line-dark">
          {payments.map((p, i) => (
            <li key={i} className="flex flex-wrap items-center gap-x-3 px-4 py-2.5 text-[13px]">
              <span className="font-mono text-[12px] font-semibold">{p.mpesa_ref || p.method}</span>
              <span className="font-extrabold">{p.client_name}</span>
              <span className="text-ink/55 dark:text-white/55">
                {p.service_name} · booking #{p.booking_id} · {p.kind} · {p.method}
              </span>
              <span className="ml-auto font-bold text-emerald-700 dark:text-emerald-300">+{kes(p.amount_kes)}</span>
            </li>
          ))}
          {payments.length === 0 && <li className="px-4 py-5 text-[13.5px] text-ink/50 dark:text-white/50">No payments yet this week.</li>}
        </ul>
      </section>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "big" }) {
  return (
    <div className="floating-card p-3.5">
      <p className="microlabel text-ink/50 dark:text-white/50">{label}</p>
      <p className={`mt-1 font-display font-semibold tabular-nums ${tone === "big" ? "text-[24px] text-cobalt dark:text-skyblue" : "text-[18px]"}`}>{value}</p>
    </div>
  );
}
