import Image from "next/image";
import { MARK, NAVY, TEAL, WORDS } from "./brand";

/** The built-in logo, unless one has been uploaded in the admin settings. */
export function Logo({ name, logoUrl }: { name: string; logoUrl?: string }) {
  if (logoUrl) return <Image src={logoUrl} alt={name} width={160} height={40} className="h-9 w-auto object-contain" />;
  return (
    <svg viewBox="85 608 2035 800" className="h-10 w-auto" role="img" aria-label={name}>
      <rect x="85" y="608" width="800" height="800" rx="190" fill={NAVY} />
      <path d={MARK[0]} fill={TEAL} fillRule="evenodd" />
      <path d={MARK[1]} fill={TEAL} />
      <path d={WORDS} fill={NAVY} stroke={NAVY} strokeWidth="4" transform="translate(985 1008) scale(1.4) translate(-808 -996)" />
    </svg>
  );
}
