import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ZEN FRESH CLEANERS KE — Nairobi Deep Cleaning, Sofa & Office Care",
    template: "%s — ZEN FRESH CLEANERS KE",
  },
  description:
    "Book professional deep cleaning, sofa, carpet, mattress, curtain, and office cleaning in Nairobi. Clear upfront quotes from ZEN FRESH CLEANERS KE.",
  metadataBase: new URL("https://zenfreshcleanerske.vercel.app"),
};

const themeInit = `(function(){try{var t=localStorage.getItem('zfc-theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Mulish:wght@400;600;700;800;900&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="bg-cream text-ink dark:bg-field-dark dark:text-[#ECF1F8] antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
