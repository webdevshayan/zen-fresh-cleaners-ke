import { all } from "@/lib/db";
import Estimator, { type AddonOpt, type SvcOpt } from "@/components/Estimator";
import QuoteForm from "@/components/QuoteForm";
import ServicesShowcase from "@/components/ServicesShowcase";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import PackageScopeButton from "@/components/PackageScopeButton";

export const dynamic = "force-dynamic";

const JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ZEN FRESH CLEANERS KE",
    url: "https://zenfreshcleanerske.vercel.app/",
    inLanguage: "en-KE",
  },
  {
    "@type": ["LocalBusiness", "HouseCleaner"],
    "@id": "https://zenfreshcleanerske.vercel.app/#business",
    name: "ZEN FRESH CLEANERS KE",
    url: "https://zenfreshcleanerske.vercel.app/",
    image: "https://zenfreshcleanerske.vercel.app/og-image.png",
    telephone: "+254119222333",
    priceRange: "KES",
    address: { "@type": "PostalAddress", addressLocality: "Nairobi", addressCountry: "KE" },
    geo: { "@type": "GeoCoordinates", latitude: -1.2921, longitude: 36.8219 },
    areaServed: ["Westlands", "Kilimani", "Kileleshwa", "Lavington", "Karen", "Runda", "Gigiri", "South B & South C", "Nairobi CBD", "Kiambu Road"].map((n) => ({ "@type": "Place", name: n })),
    sameAs: ["https://wa.me/254119222333"],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How is pricing calculated?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Pricing depends on the service you need, the size of the home or office (or number of sofa seats, carpets, or mattresses), and whether it is a standard or deep clean. The instant estimate on our site shows a real range from our rate card, and you always receive a clear final quote before confirming.",
        },
      },
      {
        "@type": "Question",
        name: "How do I book a cleaning date?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Submit the quote form, call 0119 222 333 or 0740 789 845, or message us on WhatsApp. Once you approve the quote, we lock in your preferred date and arrival window.",
        },
      },
      {
        "@type": "Question",
        name: "Which areas in Nairobi do you serve?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "We serve Nairobi and surrounding areas including Westlands, Kilimani, Kileleshwa, Lavington, Karen, Runda, Gigiri, South B/C, CBD, and Kiambu Road.",
        },
      },
      {
        "@type": "Question",
        name: "Do you bring your own equipment?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. Our teams arrive fully equipped with extraction machines, degreasers, descalers, microfiber cloths, and surface-safe solutions.",
        },
      },
    ],
  },
];

const MATRIX: [string, string, string, string][] = [
  ["Kitchen Hood & Grout Degreasing", "Surface wipe", "Full scrub", "Full scrub"],
  ["Bathroom Descaling", "Basic sanitize", "Hard-water descale", "Hard-water descale"],
  ["Inside Cabinets & Wardrobes", "—", "On request", "Included"],
  ["Window Tracks & Skirting", "—", "Included", "Included"],
];

const STANDARDS = [
  {
    title: "Kitchen Degreasing",
    desc: "Range hood filters, hob grates, tile backsplash, and sink drains scrubbed with food-safe degreasers.",
  },
  {
    title: "Upholstery Extraction",
    desc: "Targeted stain pre-treatment and low-moisture extraction for fabric and leatherette lounges.",
  },
  {
    title: "Bathroom Descaling",
    desc: "Hard-water scale removed from shower glass, chrome taps, wall tiles, and floor grout.",
  },
];

const FAQS = [
  {
    q: "How is pricing calculated?",
    a: "Pricing depends on the service you need, the size of the home or office (or number of sofa seats, carpets, or mattresses), and whether it is a standard or deep clean. The instant estimate shows a real range from our rate card — and you always receive a clear final quote before confirming.",
  },
  {
    q: "How do I book a cleaning date?",
    a: "Submit the quote form, call 0119 222 333 or 0740 789 845, or message us on WhatsApp. Once you approve the quote, we lock in your preferred date and arrival window.",
  },
  {
    q: "Which areas in Nairobi do you serve?",
    a: "We serve Nairobi and surrounding areas including Westlands, Kilimani, Kileleshwa, Lavington, Karen, Runda, Gigiri, South B/C, CBD, and Kiambu Road.",
  },
  {
    q: "Do you bring your own equipment?",
    a: "Yes. Our teams arrive fully equipped with extraction machines, degreasers, descalers, microfiber cloths, and surface-safe solutions.",
  },
];

export default async function Home() {
  const services = (await all<{ id: number; slug: string; name: string }>(
    "SELECT id, slug, name FROM services WHERE active = 1 ORDER BY sort, id",
  )) as SvcOpt[];
  const addons = (await all<{ id: number; name: string }>(
    "SELECT id, name FROM addons WHERE active = 1 AND service_id IS NULL ORDER BY id",
  )) as AddonOpt[];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <SiteHeader />

      {/* HERO — calder-style: poster headline, inline pill photo, floating callouts, stat block */}
      <section aria-labelledby="hero-title" className="grain relative overflow-hidden border-b border-ink/10 dark:border-line-dark">
        <div
          className="pointer-events-none absolute -top-40 -right-40 h-[480px] w-[480px] rounded-full opacity-60 blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(0,92,173,0.14), rgba(242,192,55,0.10) 55%, transparent 75%)" }}
          aria-hidden
        />
        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 pt-12 pb-16 md:px-8 md:pt-16 md:pb-20 lg:grid-cols-12">
          <div className="flex flex-col items-start gap-6 lg:col-span-7">
            <p className="microlabel text-cobalt dark:text-skyblue">South C · Nairobi · Equipped crews</p>
            <h1
              id="hero-title"
              className="font-display text-[40px] leading-[1.05] font-semibold text-balance md:text-[64px]"
            >
              Your home,{" "}
              <span className="relative inline-flex mx-1 h-[0.95em] w-[2.4em] translate-y-[0.08em] items-center overflow-hidden rounded-full align-baseline">
                <img
                  src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=640&q=80"
                  alt="Cleaning crew at work"
                  className="h-full w-full object-cover"
                />
              </span>{" "}
              <span className="wavy-underline text-cobalt dark:text-skyblue">reset.</span>
            </h1>
            <p className="max-w-xl text-[17px] leading-relaxed text-ink/70 dark:text-white/70">
              ZEN FRESH CLEANERS KE sends equipped crews for full-home deep cleaning, low-moisture
              upholstery extraction, and handover resets — with clear upfront quotes before arrival.
            </p>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
              <a href="#quote-form" className="btn-primary">
                Get a Free Quote
                <span className="material-symbols-outlined text-[18px]" aria-hidden>
                  arrow_forward
                </span>
              </a>
              <a
                href="https://wa.me/254119222333?text=Hi%20ZEN%20FRESH%20CLEANERS%20KE%2C%20I%E2%80%99d%20like%20a%20cleaning%20quote."
                target="_blank"
                rel="noopener noreferrer"
                data-track="whatsapp_click"
                className="btn-secondary"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden>
                  chat
                </span>
                WhatsApp Us
              </a>
            </div>
            <div className="grid w-full grid-cols-3 gap-4 border-t border-ink/10 pt-4 dark:border-line-dark">
              <div>
                <p className="font-display text-[22px] font-semibold">7 Services</p>
                <p className="microlabel text-ink/55 dark:text-white/55">Home to office</p>
              </div>
              <div>
                <p className="font-display text-[22px] font-semibold">Same-Day</p>
                <p className="microlabel text-ink/55 dark:text-white/55">Nairobi dispatch</p>
              </div>
              <div>
                <p className="font-display text-[22px] font-semibold">Walk-Through</p>
                <p className="microlabel text-ink/55 dark:text-white/55">Final sign-off</p>
              </div>
            </div>
          </div>

          {/* Photo panel with annotation callouts */}
          <div className="relative lg:col-span-5">
            <div className="rounded-3xl bg-cobalt p-3.5 shadow-[var(--shadow-card)]">
              <div className="overflow-hidden rounded-2xl bg-white">
                <img
                  src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1600&q=80"
                  alt="Freshly deep-cleaned Nairobi living room with spotless sofa and rug"
                  className="block aspect-[16/10] w-full object-cover"
                />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="overflow-hidden rounded-2xl bg-white">
                  <img
                    src="https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1600&q=80"
                    alt="Degreased kitchen counters, sink, and backsplash"
                    className="block aspect-[16/10] w-full object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-2xl bg-white">
                  <img
                    src="https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1600&q=80"
                    alt="Deep sofa extraction removing stains and dust"
                    className="block aspect-[16/10] w-full object-cover"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pt-2.5 text-white">
                <span className="microlabel text-white/85">Equipped crews · Upfront quotes</span>
                <a href="#packages" className="inline-flex items-center gap-1 text-[13.5px] font-bold hover:underline">
                  Estimate your crew
                  <span className="material-symbols-outlined text-[16px]" aria-hidden>
                    arrow_downward
                  </span>
                </a>
              </div>
            </div>
            <div className="floating-card absolute -top-5 -left-3 hidden items-center gap-2 px-3.5 py-2 md:flex">
              <span className="material-symbols-outlined text-[16px] text-cobalt" aria-hidden>
                local_shipping
              </span>
              <div>
                <p className="text-[12px] font-extrabold">EQUIPPED CREWS</p>
                <p className="microlabel text-ink/55 dark:text-white/55">Extraction machines on board</p>
              </div>
            </div>
            <div className="floating-card absolute -bottom-5 -right-2 hidden items-center gap-2 px-3.5 py-2 md:flex">
              <span className="material-symbols-outlined text-[16px] text-cobalt" aria-hidden>
                key
              </span>
              <div>
                <p className="text-[12px] font-extrabold">AIRBNB TURNOVERS</p>
                <p className="microlabel text-ink/55 dark:text-white/55">Most booked · Westlands zone</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="flex flex-col gap-24 pt-16 pb-20 md:gap-28">
        {/* Services showcase */}
        <section id="services" aria-labelledby="services-title" className="mx-auto w-full max-w-6xl space-y-8 px-4 md:px-8">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div className="space-y-2">
              <span className="microlabel text-cobalt dark:text-skyblue">What we clean</span>
              <h2 id="services-title" className="font-display text-[30px] leading-tight font-semibold md:text-[40px]">
                Seven crews, one standard: spotless.
              </h2>
            </div>
            <p className="max-w-sm text-[14.5px] text-ink/60 dark:text-white/60">
              Pick a service to see crew size, duration, and exactly what gets done — then scope it into your quote.
            </p>
          </div>
          <ServicesShowcase services={services} />
        </section>

        {/* Standards */}
        <section id="standards" aria-labelledby="standards-title" className="mx-auto w-full max-w-6xl space-y-8 px-4 md:px-8">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div className="space-y-2">
              <span className="microlabel text-cobalt dark:text-skyblue">Surface standards</span>
              <h2 id="standards-title" className="font-display text-[30px] leading-tight font-semibold md:text-[40px]">
                What our crews deliver in every room.
              </h2>
            </div>
            <a href="/service-detail" className="btn-secondary shrink-0">
              See all room checklists
              <span className="material-symbols-outlined text-[18px]" aria-hidden>
                arrow_forward
              </span>
            </a>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {STANDARDS.map((s, i) => (
              <div key={s.title} className="pattern-tile rounded-3xl p-1.5">
                <div className="floating-card h-full p-6">
                  <span className="font-mono text-[12px] font-semibold text-cobalt dark:text-skyblue">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-1.5 font-display text-[20px] font-semibold">{s.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-ink/65 dark:text-white/65">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Packages + estimator */}
        <section id="packages" aria-labelledby="packages-title" className="mx-auto w-full max-w-6xl space-y-12 px-4 md:px-8">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div className="space-y-2">
              <span className="microlabel text-cobalt dark:text-skyblue">Packages & estimator</span>
              <h2 id="packages-title" className="font-display text-[30px] leading-tight font-semibold md:text-[40px]">
                Compare packages, get a real number.
              </h2>
            </div>
            <p className="max-w-sm text-[14.5px] text-ink/60 dark:text-white/60">
              Choose a tier or build a custom scope below — the estimate carries straight into your quote request.
            </p>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
            {[
              {
                tag: "Upholstery refresh",
                title: "Sofa, Carpet & Mattress",
                meta: "1.5–3 hrs · 1–2 technicians",
                desc: "Deep stain extraction and odor removal for seating, rugs, curtains, and beds.",
                items: ["Spot & armrest pre-treatment", "Controlled-moisture extraction", "Upfront quote by seater or rug size"],
                cta: "Scope upholstery",
                slug: "sofa-cleaning",
                featured: false,
              },
              {
                tag: "Most popular",
                title: "Full Home Deep Clean",
                meta: "3–6 hrs · 2–4 cleaners",
                desc: "Complete kitchen, bathroom, window track, and floor reset for occupied homes.",
                items: ["Hood, hob & backsplash degreasing", "Bathroom descaling & grout scrub", "Final supervisor walk-through"],
                cta: "Scope deep clean",
                slug: "deep-cleaning",
                featured: true,
              },
              {
                tag: "Handover & office",
                title: "Move-In / Office Reset",
                meta: "4–8 hrs · 3–5 cleaners",
                desc: "Empty-unit landlord handovers, builders-dust clearing, and office care.",
                items: ["Inside cabinets & wardrobe wipe", "Paint speck & builders-dust removal", "Glass, balcony & railing wash"],
                cta: "Scope handover",
                slug: "move-in-move-out-cleaning",
                featured: false,
              },
            ].map((p) => (
              <article
                key={p.title}
                className={`floating-card flex flex-col justify-between gap-6 p-7 ${p.featured ? "border-2 !border-cobalt dark:!border-skyblue" : ""}`}
              >
                <div className="flex flex-col gap-4">
                  <span className={`microlabel ${p.featured ? "text-cobalt dark:text-skyblue" : "text-ink/50 dark:text-white/50"}`}>{p.tag}</span>
                  <h3 className="font-display text-[21px] font-semibold">{p.title}</h3>
                  <p className="font-mono text-[12px] tabular-nums text-ink/60 dark:text-white/60">{p.meta}</p>
                  <p className="text-[14px] text-ink/65 dark:text-white/65">{p.desc}</p>
                  <div className="h-px bg-ink/10 dark:bg-line-dark" />
                  <ul className="flex flex-col gap-2.5 text-[14px]">
                    {p.items.map((li) => (
                      <li key={li} className="flex items-start gap-2">
                        <span className="material-symbols-outlined mt-0.5 shrink-0 text-[18px] text-cobalt dark:text-skyblue" aria-hidden>
                          check_circle
                        </span>
                        {li}
                      </li>
                    ))}
                  </ul>
                </div>
                <PackageScopeButton slug={p.slug} label={p.cta} featured={p.featured} />
              </article>
            ))}
          </div>

          {/* Comparison matrix */}
          <div className="floating-card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-ink/10 px-6 py-4 dark:border-line-dark">
              <h3 className="font-display text-[18px] font-semibold">Package comparison matrix</h3>
              <span className="microlabel text-ink/50 dark:text-white/50">Key differences</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13.5px]">
                <thead>
                  <tr className="bg-cream-deep/60 dark:bg-black/20">
                    <th className="p-3.5 font-bold">Task / Standard</th>
                    <th className="p-3.5 font-bold">Standard</th>
                    <th className="p-3.5 font-bold text-cobalt dark:text-skyblue">Deep Clean</th>
                    <th className="p-3.5 font-bold text-cobalt dark:text-skyblue">Move-In / Office</th>
                  </tr>
                </thead>
                <tbody>
                  {MATRIX.map((row) => (
                    <tr key={row[0]} className="border-t border-ink/8 dark:border-line-dark">
                      <td className="p-3.5 font-bold">{row[0]}</td>
                      {row.slice(1).map((c, i) => (
                        <td key={i} className={`p-3.5 ${i === 0 ? "text-ink/60 dark:text-white/60" : "font-semibold text-cobalt dark:text-skyblue"}`}>
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Estimator */}
          <Estimator services={services} addons={addons} />
        </section>

        {/* Coverage strip — full-bleed cobalt band (marigold energy) */}
        <section className="mx-auto w-full max-w-6xl px-4 md:px-8">
          <div className="flex flex-col justify-between gap-6 rounded-3xl bg-cobalt p-6 text-white md:flex-row md:items-center md:p-8">
            <div className="max-w-2xl space-y-2">
              <span className="microlabel text-white/85">Nairobi coverage</span>
              <h2 className="font-display text-[24px] font-semibold md:text-[28px]">
                Daily crews across Westlands, Kilimani, Karen, Runda & CBD.
              </h2>
              <p className="text-[14.5px] text-white/85">Check exact estate dispatch windows and same-day coverage for your estate.</p>
            </div>
            <a
              href="/nairobi-areas"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-[14px] font-bold text-cobalt transition-colors hover:bg-cream"
            >
              Open Nairobi map
              <span className="material-symbols-outlined text-[18px]" aria-hidden>
                map
              </span>
            </a>
          </div>
        </section>

        {/* FAQ + Quote form */}
        <section id="faq" aria-labelledby="faq-title" className="mx-auto w-full max-w-6xl px-4 md:px-8">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div className="space-y-2">
                <span className="microlabel text-cobalt dark:text-skyblue">Answers</span>
                <h2 id="faq-title" className="font-display text-[30px] leading-tight font-semibold md:text-[38px]">
                  Common questions before booking.
                </h2>
                <p className="text-[14.5px] text-ink/60 dark:text-white/60">
                  Need a quick answer? Call{" "}
                  <a href="tel:0119222333" className="font-bold text-cobalt hover:underline dark:text-skyblue">
                    0119 222 333
                  </a>{" "}
                  or WhatsApp us anytime.
                </p>
              </div>
              <div className="divide-y divide-ink/10 border-y border-ink/10 dark:divide-line-dark dark:border-line-dark">
                {FAQS.map((f) => (
                  <details key={f.q} className="group">
                    <summary className="flex cursor-pointer items-center justify-between gap-4 py-4 select-none">
                      <span className="text-[15.5px] font-bold">{f.q}</span>
                      <span className="material-symbols-outlined shrink-0 text-[22px] text-cobalt transition-transform duration-200 group-open:rotate-180 dark:text-skyblue" aria-hidden>
                        expand_more
                      </span>
                    </summary>
                    <p className="pb-4 text-[14px] leading-relaxed text-ink/65 dark:text-white/65">{f.a}</p>
                  </details>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <QuoteForm services={services} />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />

      {/* Sticky mobile CTA bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-2 gap-3 border-t border-ink/10 bg-cream/95 p-3 backdrop-blur md:hidden dark:border-line-dark dark:bg-field-dark/95">
        <a href="tel:0119222333" data-track="call_click" className="inline-flex items-center justify-center gap-2 rounded-full border border-cobalt py-3 text-[14px] font-bold text-cobalt dark:text-skyblue">
          <span className="material-symbols-outlined text-[18px]" aria-hidden>
            call
          </span>
          Call Now
        </a>
        <a
          href="https://wa.me/254119222333?text=Hi%20ZEN%20FRESH%20CLEANERS%20KE%2C%20I%E2%80%99d%20like%20a%20cleaning%20quote."
          target="_blank"
          rel="noopener noreferrer"
          data-track="whatsapp_click"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-cobalt py-3 text-[14px] font-bold text-white"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden>
            chat
          </span>
          WhatsApp
        </a>
      </div>
    </>
  );
}
