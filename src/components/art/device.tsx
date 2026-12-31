import { useId } from "react";

/**
 * Drawn to match each generation's camera layout, in the finish the shop is selling.
 * Stands in until real photographs are uploaded, so the wrong phone is never shown.
 */
function Lens({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const id = useId();
  return (
    <g>
      <defs>
        <radialGradient id={id} cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#4a5270" /><stop offset=".35" stopColor="#171a2a" /><stop offset="1" stopColor="#050507" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r + 5} fill="#000" opacity=".16" />
      <circle cx={cx} cy={cy} r={r + 2.5} fill="#8d8f95" />
      <circle cx={cx} cy={cy} r={r + 1} fill="#1b1b1e" />
      <circle cx={cx} cy={cy} r={r * 0.78} fill={`url(#${id})`} />
      <circle cx={cx} cy={cy} r={r * 0.42} fill="#06060a" stroke="#2b3150" strokeWidth="1.2" />
      <circle cx={cx - r * 0.24} cy={cy - r * 0.26} r={r * 0.11} fill="#fff" opacity=".75" />
    </g>
  );
}
const Flash = ({ cx, cy }: { cx: number; cy: number }) => (<><circle cx={cx} cy={cy} r="9.5" fill="#d8d3c4" /><circle cx={cx} cy={cy} r="6.5" fill="#fbf4dc" /></>);
const Sensor = ({ cx, cy, r = 8.5 }: { cx: number; cy: number; r?: number }) => <circle cx={cx} cy={cy} r={r} fill="#17171b" />;

function Camera({ art }: { art: string }) {
  const plate = { fill: "#fff", fillOpacity: 0.12, stroke: "#000", strokeOpacity: 0.13, strokeWidth: 1.4 };
  switch (art) {
    case "pro-plateau":
      return (
        <>
          <rect x="13" y="15" width="274" height="146" rx="46" fill="#000" opacity=".13" />
          <rect x="13" y="12" width="274" height="146" rx="46" {...plate} fillOpacity={0.16} />
          <Lens cx={60} cy={52} r={25} /><Lens cx={60} cy={117} r={25} /><Lens cx={121} cy={84} r={25} />
          <Flash cx={250} cy={46} /><Sensor cx={250} cy={122} /><Sensor cx={250} cy={84} r={2.6} />
          <rect x="30" y="192" width="240" height="388" rx="38" fill="#fff" opacity=".08" stroke="#000" strokeOpacity=".08" />
        </>
      );
    case "air":
      return (
        <>
          <rect x="17" y="22" width="266" height="76" rx="38" fill="#000" opacity=".12" />
          <rect x="17" y="19" width="266" height="76" rx="38" {...plate} fillOpacity={0.2} />
          <Lens cx={59} cy={57} r={25} /><Flash cx={245} cy={57} /><Sensor cx={218} cy={57} r={2.6} />
        </>
      );
    case "dual-vertical":
      return (
        <>
          <rect x="24" y="24" width="68" height="138" rx="34" {...plate} />
          <Lens cx={58} cy={59} r={23} /><Lens cx={58} cy={127} r={23} /><Flash cx={118} cy={93} />
        </>
      );
    case "dual-diagonal":
      return (
        <>
          <rect x="20" y="20" width="136" height="136" rx="38" {...plate} />
          <Lens cx={58} cy={58} r={24} /><Lens cx={118} cy={118} r={24} /><Flash cx={118} cy={54} /><Sensor cx={58} cy={120} r={2.6} />
        </>
      );
    case "dual-square":
      return (
        <>
          <rect x="20" y="20" width="128" height="128" rx="36" {...plate} />
          <Lens cx={56} cy={55} r={23} /><Lens cx={56} cy={113} r={23} /><Flash cx={116} cy={84} /><Sensor cx={116} cy={113} r={2.6} />
        </>
      );
    case "dual-pill":
      return (
        <>
          <rect x="24" y="24" width="62" height="152" rx="31" {...plate} />
          <Lens cx={55} cy={55} r={20} /><Flash cx={55} cy={100} /><Lens cx={55} cy={145} r={20} />
        </>
      );
    case "single":
      return (<><Lens cx={58} cy={58} r={27} /><Sensor cx={58} cy={104} r={2.6} /><Flash cx={58} cy={124} /></>);
    default:
      return (
        <>
          <rect x="18" y="18" width="150" height="152" rx="42" {...plate} />
          <Lens cx={60} cy={59} r={26} /><Lens cx={60} cy={129} r={26} /><Lens cx={124} cy={94} r={26} />
          <Flash cx={126} cy={42} /><Sensor cx={126} cy={146} />
        </>
      );
  }
}

function Shell({ hex, id, children }: { hex: string; id: string; children: React.ReactNode }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}s`} x1="0" x2="1" y1="0" y2=".25">
          <stop offset="0" stopColor="#fff" stopOpacity=".30" /><stop offset=".3" stopColor="#fff" stopOpacity="0" />
          <stop offset=".72" stopColor="#000" stopOpacity=".02" /><stop offset="1" stopColor="#000" stopOpacity=".24" />
        </linearGradient>
        <linearGradient id={`${id}e`} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".5" stopColor="#000" stopOpacity=".1" /><stop offset="1" stopColor="#000" stopOpacity=".35" /></linearGradient>
      </defs>
      <rect x="298" y="176" width="4" height="84" rx="2" fill={hex} /><rect x="298" y="176" width="4" height="84" rx="2" fill="#000" opacity=".3" />
      <rect x="-2" y="150" width="4" height="30" rx="2" fill={hex} /><rect x="-2" y="196" width="4" height="52" rx="2" fill={hex} />
      <rect x="0" y="0" width="300" height="614" rx="58" fill={hex} />
      <rect x="0" y="0" width="300" height="614" rx="58" fill={`url(#${id}e)`} />
      {children}
    </>
  );
}

export function PhoneArt({ art, hex, view = "back", className, title }: { art: string; hex: string; view?: "back" | "front"; className?: string; title?: string }) {
  const id = useId();
  return (
    <svg viewBox="-6 -4 312 622" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <Shell hex={hex} id={id}>
        {view === "back" ? (
          <>
            <rect x="5" y="5" width="290" height="604" rx="53" fill={hex} />
            <rect x="5" y="5" width="290" height="604" rx="53" fill={`url(#${id}s)`} />
            <Camera art={art} />
          </>
        ) : (
          <>
            <defs>
              <radialGradient id={`${id}w`} cx="70%" cy="22%" r="95%">
                <stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset=".38" stopColor={hex} /><stop offset="1" stopColor="#0c0a18" />
              </radialGradient>
              <clipPath id={`${id}c`}><rect x="14" y="14" width="272" height="586" rx="45" /></clipPath>
            </defs>
            <rect x="5" y="5" width="290" height="604" rx="53" fill="#050506" />
            <g clipPath={`url(#${id}c)`}>
              <rect x="14" y="14" width="272" height="586" fill={`url(#${id}w)`} />
              <circle cx="252" cy="470" r="190" fill={hex} opacity=".45" /><circle cx="30" cy="560" r="170" fill="#0c0a18" opacity=".45" />
            </g>
            {["dual-square", "dual-pill", "single"].includes(art) ? <path d="M88 14h124c0 18-8 27-24 27h-76c-16 0-24-9-24-27z" fill="#050506" /> : <rect x="108" y="27" width="84" height="25" rx="12.5" fill="#050506" />}
            <rect x="104" y="586" width="92" height="4" rx="2" fill="#fff" opacity=".85" />
          </>
        )}
      </Shell>
    </svg>
  );
}

export function AccessoryArt({ art, hex, className, title }: { art: string; hex: string; className?: string; title?: string }) {
  const id = useId();
  const f = `url(#${id})`;
  return (
    <svg viewBox="0 0 320 320" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".7" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".16" /></linearGradient></defs>
      {art === "adapter" && (<>
        <rect x="124" y="42" width="13" height="50" rx="4" fill="#a9abb0" /><rect x="183" y="42" width="13" height="50" rx="4" fill="#a9abb0" />
        <rect x="82" y="84" width="156" height="176" rx="38" fill={hex} stroke="#d4d4d9" /><rect x="82" y="84" width="156" height="176" rx="38" fill={f} />
        <rect x="138" y="226" width="44" height="13" rx="6.5" fill="#3a3a3f" />
      </>)}
      {art === "cable" && (<>
        <path d="M92 236c-60-60-20-160 68-160s132 90 74 152-150 26-140-46 104-80 120-16-60 74-72 30" fill="none" stroke="#cfcfd6" strokeWidth="15" strokeLinecap="round" />
        <path d="M92 236c-60-60-20-160 68-160s132 90 74 152-150 26-140-46 104-80 120-16-60 74-72 30" fill="none" stroke={hex} strokeWidth="11" strokeLinecap="round" />
        <g transform="rotate(45 100 244)"><rect x="82" y="230" width="46" height="24" rx="8" fill={hex} stroke="#cfcfd6" /><rect x="128" y="234" width="17" height="16" rx="5" fill="#a9abb0" /></g>
      </>)}
      {art === "case" && (<>
        <rect x="90" y="24" width="140" height="272" rx="32" fill={hex} /><rect x="90" y="24" width="140" height="272" rx="32" fill={f} />
        <rect x="100" y="34" width="120" height="66" rx="24" fill="#fff" stroke="#000" strokeOpacity=".15" />
        <circle cx="160" cy="184" r="38" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="5" /><path d="M160 230v26" stroke="#fff" strokeOpacity=".35" strokeWidth="5" strokeLinecap="round" />
      </>)}
      {art === "earbuds" && (<>
        <rect x="66" y="112" width="188" height="140" rx="58" fill={hex} stroke="#d4d4d9" /><rect x="66" y="112" width="188" height="140" rx="58" fill={f} />
        <path d="M66 162h188" stroke="#c4c4cb" strokeWidth="2" /><circle cx="160" cy="186" r="4" fill="#7ac68e" />
        {[118, 202].map((x) => (<g key={x}><rect x={x - 9} y="70" width="18" height="62" rx="9" fill={hex} stroke="#d4d4d9" /><ellipse cx={x} cy="74" rx="25" ry="22" fill={hex} stroke="#d4d4d9" /><ellipse cx={x + 5} cy="74" rx="8" ry="10" fill="#3a3a3f" /></g>))}
      </>)}
    </svg>
  );
}

const ACCESSORIES = ["adapter", "cable", "case", "earbuds"];
export const ART_KEYS = ["pro-plateau", "air", "dual-vertical", "pro-square", "dual-diagonal", "dual-square", "dual-pill", "single", ...ACCESSORIES];

export function ProductArt(p: { art: string | null; hex: string | null; view?: "back" | "front"; className?: string; title?: string }) {
  const hex = p.hex ?? "#d9d9de";
  return p.art && ACCESSORIES.includes(p.art)
    ? <AccessoryArt art={p.art} hex={hex} className={p.className} title={p.title} />
    : <PhoneArt art={p.art ?? "pro-square"} hex={hex} view={p.view} className={p.className} title={p.title} />;
}
