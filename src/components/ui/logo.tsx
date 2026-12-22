import Image from "next/image";

export function Logo({ name, logoUrl, inverse }: { name: string; logoUrl?: string; inverse?: boolean }) {
  if (logoUrl) return <Image src={logoUrl} alt={name} width={160} height={40} className="h-9 w-auto object-contain" />;
  return (
    <span className={`inline-flex items-center gap-2.5 text-[17px] font-semibold tracking-tight ${inverse ? "text-white" : "text-ink"}`}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" fill={inverse ? "#fff" : "#2a1f5c"} />
        <rect x="10" y="6" width="12" height="20" rx="3.2" fill="none" stroke={inverse ? "#2a1f5c" : "#fff"} strokeWidth="2" />
        <path d="M13.4 16h9.6m-3.4-3.6L23.2 16l-3.6 3.6" fill="none" stroke={inverse ? "#2a1f5c" : "#fff"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {name}
    </span>
  );
}
