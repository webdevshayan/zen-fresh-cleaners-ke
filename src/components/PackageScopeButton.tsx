"use client";

export default function PackageScopeButton({
  slug,
  label,
  featured,
}: {
  slug: string;
  label: string;
  featured?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        document.getElementById("packages")?.scrollIntoView({ behavior: "smooth" });
        window.dispatchEvent(new CustomEvent("zfc:package", { detail: { slug } }));
        setTimeout(() => document.getElementById("quote-form")?.scrollIntoView({ behavior: "smooth" }), 350);
      }}
      className={
        featured
          ? "flex w-full items-center justify-center gap-2 rounded-full bg-cobalt py-3 text-[14px] font-bold text-white hover:bg-cobalt-deep"
          : "flex w-full items-center justify-center gap-2 rounded-full border border-ink/15 py-3 text-[14px] font-bold hover:border-cobalt dark:border-line-dark"
      }
    >
      {label}
      <span className="material-symbols-outlined text-[18px]" aria-hidden>
        arrow_forward
      </span>
    </button>
  );
}
