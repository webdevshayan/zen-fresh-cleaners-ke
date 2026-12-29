import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ServiceDetailClient from "@/components/ServiceDetailClient";
import serviceData from "@/content/serviceData.json";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Service Details — Room-by-Room Deep Cleaning Scope in Nairobi",
  description:
    "Full room-by-room scope for deep cleaning, sofa, carpet, mattress, curtain, move-in/move-out and office cleaning in Nairobi. Equipment, drying times and what our crews include.",
  alternates: { canonical: "https://zenfreshcleanerske.vercel.app/service-detail" },
};

export default function ServiceDetailPage() {
  return (
    <>
      <SiteHeader />
      <ServiceDetailClient data={serviceData} />
      <SiteFooter />
      <div className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-2 gap-3 border-t border-ink/10 bg-cream/95 p-3 backdrop-blur md:hidden dark:border-line-dark dark:bg-field-dark/95">
        <a href="tel:0119222333" className="inline-flex items-center justify-center gap-2 rounded-full border border-cobalt py-3 text-[14px] font-bold text-cobalt dark:text-skyblue">
          <span className="material-symbols-outlined text-[18px]" aria-hidden>
            call
          </span>
          Call Now
        </a>
        <a
          href="https://wa.me/254119222333"
          target="_blank"
          rel="noopener noreferrer"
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
