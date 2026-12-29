import { all } from "@/lib/db";
import { getPortalUserId } from "@/lib/session";
import { kes, kesRange } from "@/lib/format";
import PortalQuoteActions from "@/components/portal/PortalQuoteActions";

export const dynamic = "force-dynamic";

export default async function PortalQuotePage() {
  const userId = (await getPortalUserId())!;
  const client = (await all(
    "SELECT c.id, c.address FROM portal_users u JOIN clients c ON c.id = u.client_id WHERE u.id = ?",
    [userId],
  ))[0] as { id: number; address: string } | undefined;
  if (!client) return <p className="text-[14px]">Account error.</p>;

  const quote = (
    await all(
      `SELECT q.id, q.ref, q.status, q.size_band, q.addons, q.est_low_kes, q.est_high_kes, q.final_kes,
              q.location_text, q.message, s.name AS service_name
       FROM quotes q JOIN services s ON s.id = q.service_id
       WHERE q.client_id = ? AND q.status IN ('new','quoted','won')
       ORDER BY q.id DESC LIMIT 1`,
      [client.id],
    )
  )[0] as {
    id: number; ref: string; status: string; size_band: string; addons: string;
    est_low_kes: number | null; est_high_kes: number | null; final_kes: number | null;
    location_text: string; message: string; service_name: string;
  } | undefined;

  return (
    <div className="space-y-4">
      <h1 className="font-display text-[24px] font-semibold">My quote</h1>
      {!quote ? (
        <div className="floating-card p-5 text-[14px] text-ink/60 dark:text-white/60">
          No open quote right now. Request one on the <a href="/#quote-form" className="font-bold text-cobalt dark:text-skyblue">homepage</a> and it appears here.
        </div>
      ) : (
        <div className="floating-card space-y-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="microlabel text-ink/50 dark:text-white/50">{quote.ref} · {quote.status}</p>
            <span className="rounded-full bg-citron/25 px-3 py-1 text-[12px] font-bold text-amber-800 dark:text-citron">Valid 7 days</span>
          </div>
          <div>
            <h2 className="font-display text-[24px] font-semibold">{quote.service_name}</h2>
            <p className="microlabel mt-1 text-ink/50 dark:text-white/50">
              {quote.size_band ? `${quote.size_band} bedrooms / zones` : "custom scope"} · {quote.location_text || "Nairobi"}
            </p>
            {(JSON.parse(quote.addons || "[]") as string[]).length > 0 && (
              <p className="mt-2 text-[13.5px] text-ink/65 dark:text-white/65">
                <b>Add-ons:</b> {(JSON.parse(quote.addons) as string[]).join(", ")}
              </p>
            )}
            {quote.message && <p className="mt-2 text-[13.5px] text-ink/65 dark:text-white/65">&ldquo;{quote.message}&rdquo;</p>}
          </div>

          <div className="pattern-tile rounded-2xl border border-cobalt/25 p-4 dark:border-skyblue/30">
            <p className="microlabel text-ink/55 dark:text-white/55">Your price</p>
            <p className="mt-1 font-display text-[30px] font-bold tabular-nums text-cobalt dark:text-skyblue">
              {quote.final_kes
                ? kes(quote.final_kes)
                : quote.est_low_kes
                  ? `${kesRange(quote.est_low_kes, quote.est_high_kes)} (estimate)`
                  : "Being prepared"}
            </p>
            <p className="mt-1 text-[12.5px] text-ink/60 dark:text-white/60">
              {quote.final_kes
                ? "Final quote — includes crew, equipment and solutions."
                : "Our final quote follows shortly — approve now to reserve your preferred date."}
            </p>
          </div>

          {["quoted", "won"].includes(quote.status) ? (
            <PortalQuoteActions quoteId={quote.id} defaultAddress={client.address} />
          ) : (
            <p className="text-[13px] text-ink/55 dark:text-white/55">We&apos;re preparing your quote — check back soon or WhatsApp us.</p>
          )}
        </div>
      )}
    </div>
  );
}
