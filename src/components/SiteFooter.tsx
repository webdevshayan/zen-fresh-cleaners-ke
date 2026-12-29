import { ThemeToggle } from "./SiteHeader";

export default function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-cobalt text-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        aria-hidden
        style={{
          backgroundImage:
            "radial-gradient(circle at 20px 20px, #fff 3px, transparent 3.5px), radial-gradient(circle at 60px 40px, #F2C037 4px, transparent 4.5px)",
          backgroundSize: "90px 60px",
        }}
      />
      <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-4 pt-14 pb-8 md:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-md space-y-3">
            <div className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[16px] font-black text-cobalt" aria-hidden>
                Z
              </span>
              <span className="font-display text-[19px] font-semibold">ZEN FRESH CLEANERS KE</span>
            </div>
            <p className="text-[15px] leading-relaxed text-white/85">
              Serving Nairobi and surrounding areas with thorough residential, upholstery, and commercial cleaning. Based in South C — dispatching daily across Nairobi zones.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <a href="tel:0119222333" data-track="call_click" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[13.5px] font-bold ring-1 ring-white/25 transition-colors hover:bg-white/20">
              <span className="material-symbols-outlined text-[18px]" aria-hidden>
                call
              </span>
              0119 222 333
            </a>
            <a href="tel:0740789845" data-track="call_click" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[13.5px] font-bold ring-1 ring-white/25 transition-colors hover:bg-white/20">
              <span className="material-symbols-outlined text-[18px]" aria-hidden>
                call
              </span>
              0740 789 845
            </a>
            <a
              href="https://wa.me/254119222333?text=Hi%20ZEN%20FRESH%20CLEANERS%20KE%2C%20I%E2%80%99d%20like%20a%20cleaning%20quote."
              target="_blank"
              rel="noopener noreferrer"
              data-track="whatsapp_click"
              className="inline-flex items-center gap-2 rounded-full bg-citron px-4 py-2 text-[13.5px] font-bold text-ink transition-transform hover:scale-[1.03]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden>
                chat
              </span>
              WhatsApp
            </a>
            <a href="/service-detail" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[13.5px] font-bold ring-1 ring-white/25 transition-colors hover:bg-white/20">
              <span className="material-symbols-outlined text-[18px]" aria-hidden>
                cleaning_services
              </span>
              Service Details
            </a>
            <a href="/nairobi-areas" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[13.5px] font-bold ring-1 ring-white/25 transition-colors hover:bg-white/20">
              <span className="material-symbols-outlined text-[18px]" aria-hidden>
                map
              </span>
              Nairobi Areas
            </a>
            <a href="/portal" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[13.5px] font-bold ring-1 ring-white/25 transition-colors hover:bg-white/20">
              <span className="material-symbols-outlined text-[18px]" aria-hidden>
                person
              </span>
              My Account
            </a>
            <ThemeToggle className="!border-white/25 !bg-white/10 !text-white" />
          </div>
        </div>
        <div className="flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 sm:flex-row">
          <span className="microlabel text-white/70">Zen Fresh Cleaners KE · South C, Nairobi, Kenya</span>
          <span className="microlabel text-white/70">Deep clean · Sofa · Carpet · Mattress · Curtains · Office</span>
        </div>
      </div>
      <div className="relative overflow-hidden" aria-hidden>
        <div className="mx-auto max-w-6xl px-4 md:px-8">
          <div className="translate-y-[12%] font-display text-[16.5vw] leading-none font-bold tracking-tight text-white/10 select-none">
            ZEN FRESH
          </div>
        </div>
      </div>
    </footer>
  );
}
