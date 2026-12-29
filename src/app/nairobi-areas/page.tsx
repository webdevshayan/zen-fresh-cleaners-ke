import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ZonesClient from "@/components/ZonesClient";
import zoneMap from "@/content/zoneMap.json";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Nairobi Cleaning Areas — Westlands, Kilimani, Karen, Runda, CBD",
  description:
    "Zen Fresh Cleaners KE dispatch zones across Nairobi: Westlands & Kilimani, Runda & Gigiri, Karen & Lang'ata, CBD & South B/C, Kiambu Road & Ruaka. Same-day and next-day slots.",
  alternates: { canonical: "https://zenfreshcleanerske.vercel.app/nairobi-areas" },
};

export default function NairobiAreasPage() {
  return (
    <>
      <SiteHeader />
      <ZonesClient zones={zoneMap} />
      <SiteFooter />
    </>
  );
}
