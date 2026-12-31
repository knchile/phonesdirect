import type { Spec } from "@/db/schema";

/**
 * Reference data for the admin "Start from a model" picker, so staff do not retype specifications.
 * Specs that depend on the region a phone was made for (SIM type) are entered per variant instead.
 * Check a new entry against apple.com/iphone/compare before adding it.
 */
export type IphoneModel = {
  slug: string; name: string; category: string; art: string;
  colours: [name: string, hex: string][]; storage: string[]; specs: Spec[];
};

const spec = (display: string, chip: string, rear: string, front: string, port: string, extra: Spec[] = [], water = "IP68"): Spec[] => [
  { label: "Display", value: display }, { label: "Chip", value: chip }, { label: "Rear camera", value: rear },
  { label: "Front camera", value: front }, { label: "Connector", value: port }, { label: "Water and dust resistance", value: water }, ...extra,
];
const oled = (inches: string, hz = false) => `${inches}-inch Super Retina XDR OLED${hz ? ", ProMotion up to 120Hz" : ""}`;
const face: Spec = { label: "Security", value: "Face ID" };

const C = {
  s17p: [["Cosmic Orange", "#d9763c"], ["Deep Blue", "#32405c"], ["Silver", "#e3e4e5"]],
  s17: [["Black", "#353839"], ["White", "#f5f5f5"], ["Mist Blue", "#96aed1"], ["Sage", "#a9b689"], ["Lavender", "#dfceea"]],
  air: [["Space Black", "#2e2e30"], ["Cloud White", "#f4f4f2"], ["Light Gold", "#f1e6d3"], ["Sky Blue", "#d5e3ee"]],
  s16p: [["Black Titanium", "#3c3c3d"], ["White Titanium", "#f2f1ed"], ["Natural Titanium", "#c2bcb2"], ["Desert Titanium", "#bfa48f"]],
  s16: [["Black", "#3c4042"], ["White", "#fafafa"], ["Pink", "#f2adda"], ["Teal", "#b0d4d2"], ["Ultramarine", "#9aadf6"]],
  s15p: [["Black Titanium", "#434345"], ["White Titanium", "#e9e8e4"], ["Blue Titanium", "#41495a"], ["Natural Titanium", "#9b968c"]],
  s15: [["Black", "#4b4f50"], ["Blue", "#d5dde0"], ["Green", "#d0d9ca"], ["Yellow", "#ede6c8"], ["Pink", "#e8cfd0"]],
  s14p: [["Space Black", "#403e3d"], ["Silver", "#f0f2f2"], ["Gold", "#f4e8ce"], ["Deep Purple", "#594f63"]],
  s14: [["Midnight", "#222930"], ["Starlight", "#faf6f2"], ["Blue", "#a0b4c7"], ["Purple", "#e6ddeb"], ["Yellow", "#f9e479"], ["Red", "#d1212d"]],
  s13p: [["Graphite", "#54524f"], ["Silver", "#f1f2ed"], ["Gold", "#fae7cf"], ["Sierra Blue", "#a7c1d9"], ["Alpine Green", "#576856"]],
  s13: [["Midnight", "#232a31"], ["Starlight", "#faf6f2"], ["Blue", "#276787"], ["Pink", "#faddd7"], ["Green", "#394c38"], ["Red", "#bf0013"]],
  s12p: [["Graphite", "#52514d"], ["Silver", "#e3e4df"], ["Gold", "#fcebd3"], ["Pacific Blue", "#2d4e5c"]],
  s12: [["Black", "#25212b"], ["White", "#fbf7f4"], ["Blue", "#043458"], ["Green", "#d8efd5"], ["Purple", "#b7afe6"], ["Red", "#db3b37"]],
  s11p: [["Space Grey", "#535150"], ["Silver", "#ebebe3"], ["Gold", "#fad7bd"], ["Midnight Green", "#4e5851"]],
  s11: [["Black", "#1f2020"], ["White", "#f9f6ef"], ["Green", "#aee1cd"], ["Yellow", "#ffe681"], ["Purple", "#d1cdda"], ["Red", "#ba0c2e"]],
  xr: [["Black", "#2b2b2d"], ["White", "#f5f4f0"], ["Blue", "#48aee6"], ["Yellow", "#f9d045"], ["Coral", "#ff6e5a"], ["Red", "#b41325"]],
  x: [["Space Grey", "#4b4b4e"], ["Silver", "#e4e4e2"]],
} satisfies Record<string, [string, string][]>;

const G = { a: ["128GB", "256GB", "512GB"], b: ["128GB", "256GB", "512GB", "1TB"], c: ["256GB", "512GB", "1TB"] };

const m = (slug: string, category: string, art: string, colours: [string, string][], storage: string[], specs: Spec[], name?: string): IphoneModel => ({
  slug, category, art, colours, storage, specs: [...specs, face],
  name: name ?? slug.replace(/^iphone-/, "iPhone ").replace(/-(\w)/g, (_, c: string) => ` ${c.toUpperCase()}`),
});

const PRO17 = "48MP Fusion Main, 48MP Fusion Ultra Wide, 48MP Fusion Telephoto";
const PRO16 = "48MP Fusion Main, 48MP Ultra Wide, 12MP 5x Telephoto";
const cs = "18MP Center Stage", tw = "12MP TrueDepth";

export const IPHONE_MODELS: IphoneModel[] = [
  m("iphone-17-pro-max", "iphone-17-series", "pro-plateau", C.s17p, ["256GB", "512GB", "1TB", "2TB"], spec(oled("6.9", true), "A19 Pro", PRO17, cs, "USB-C")),
  m("iphone-17-pro", "iphone-17-series", "pro-plateau", C.s17p, G.c, spec(oled("6.3", true), "A19 Pro", PRO17, cs, "USB-C")),
  m("iphone-air", "iphone-17-series", "air", C.air, G.c, spec(oled("6.5", true), "A19 Pro", "48MP Fusion Main", cs, "USB-C", [{ label: "SIM", value: "eSIM only" }]), "iPhone Air"),
  m("iphone-17", "iphone-17-series", "dual-vertical", C.s17, ["256GB", "512GB"], spec(oled("6.3", true), "A19", "48MP Fusion Main, 48MP Fusion Ultra Wide", cs, "USB-C")),
  m("iphone-16-pro-max", "iphone-16-series", "pro-square", C.s16p, G.c, spec(oled("6.9", true), "A18 Pro", PRO16, tw, "USB-C")),
  m("iphone-16-pro", "iphone-16-series", "pro-square", C.s16p, G.b, spec(oled("6.3", true), "A18 Pro", PRO16, tw, "USB-C")),
  m("iphone-16-plus", "iphone-16-series", "dual-vertical", C.s16, G.a, spec(oled("6.7"), "A18", "48MP Fusion Main, 12MP Ultra Wide", tw, "USB-C")),
  m("iphone-16", "iphone-16-series", "dual-vertical", C.s16, G.a, spec(oled("6.1"), "A18", "48MP Fusion Main, 12MP Ultra Wide", tw, "USB-C")),
  m("iphone-15-pro-max", "iphone-15-series", "pro-square", C.s15p, G.c, spec(oled("6.7", true), "A17 Pro", "48MP Main, 12MP Ultra Wide, 12MP 5x Telephoto", tw, "USB-C")),
  m("iphone-15-pro", "iphone-15-series", "pro-square", C.s15p, G.b, spec(oled("6.1", true), "A17 Pro", "48MP Main, 12MP Ultra Wide, 12MP 3x Telephoto", tw, "USB-C")),
  m("iphone-15-plus", "iphone-15-series", "dual-diagonal", C.s15, G.a, spec(oled("6.7"), "A16 Bionic", "48MP Main, 12MP Ultra Wide", tw, "USB-C")),
  m("iphone-15", "iphone-15-series", "dual-diagonal", C.s15, G.a, spec(oled("6.1"), "A16 Bionic", "48MP Main, 12MP Ultra Wide", tw, "USB-C")),
  m("iphone-14-pro-max", "iphone-14-series", "pro-square", C.s14p, G.b, spec(oled("6.7", true), "A16 Bionic", "48MP Main, 12MP Ultra Wide, 12MP 3x Telephoto", tw, "Lightning")),
  m("iphone-14-pro", "iphone-14-series", "pro-square", C.s14p, G.b, spec(oled("6.1", true), "A16 Bionic", "48MP Main, 12MP Ultra Wide, 12MP 3x Telephoto", tw, "Lightning")),
  m("iphone-14-plus", "iphone-14-series", "dual-diagonal", C.s14, G.a, spec(oled("6.7"), "A15 Bionic", "12MP Main, 12MP Ultra Wide", tw, "Lightning")),
  m("iphone-14", "iphone-14-series", "dual-diagonal", C.s14, G.a, spec(oled("6.1"), "A15 Bionic", "12MP Main, 12MP Ultra Wide", tw, "Lightning")),
  m("iphone-13-pro-max", "other-iphones", "pro-square", C.s13p, G.b, spec(oled("6.7", true), "A15 Bionic", "12MP Main, 12MP Ultra Wide, 12MP 3x Telephoto", tw, "Lightning")),
  m("iphone-13-pro", "other-iphones", "pro-square", C.s13p, G.b, spec(oled("6.1", true), "A15 Bionic", "12MP Main, 12MP Ultra Wide, 12MP 3x Telephoto", tw, "Lightning")),
  m("iphone-13", "other-iphones", "dual-diagonal", C.s13, G.a, spec(oled("6.1"), "A15 Bionic", "12MP Main, 12MP Ultra Wide", tw, "Lightning")),
  m("iphone-13-mini", "other-iphones", "dual-diagonal", C.s13, G.a, spec(oled("5.4"), "A15 Bionic", "12MP Main, 12MP Ultra Wide", tw, "Lightning"), "iPhone 13 mini"),
  m("iphone-12-pro-max", "other-iphones", "pro-square", C.s12p, G.a, spec(oled("6.7"), "A14 Bionic", "12MP Main, 12MP Ultra Wide, 12MP 2.5x Telephoto", tw, "Lightning")),
  m("iphone-12-pro", "other-iphones", "pro-square", C.s12p, G.a, spec(oled("6.1"), "A14 Bionic", "12MP Main, 12MP Ultra Wide, 12MP 2x Telephoto", tw, "Lightning")),
  m("iphone-12", "other-iphones", "dual-square", C.s12, ["64GB", "128GB", "256GB"], spec(oled("6.1"), "A14 Bionic", "12MP Main, 12MP Ultra Wide", tw, "Lightning")),
  m("iphone-12-mini", "other-iphones", "dual-square", C.s12, ["64GB", "128GB", "256GB"], spec(oled("5.4"), "A14 Bionic", "12MP Main, 12MP Ultra Wide", tw, "Lightning"), "iPhone 12 mini"),
  m("iphone-11-pro-max", "other-iphones", "pro-square", C.s11p, ["64GB", "256GB", "512GB"], spec(oled("6.5"), "A13 Bionic", "12MP Main, 12MP Ultra Wide, 12MP 2x Telephoto", tw, "Lightning")),
  m("iphone-11-pro", "other-iphones", "pro-square", C.s11p, ["64GB", "256GB", "512GB"], spec(oled("5.8"), "A13 Bionic", "12MP Main, 12MP Ultra Wide, 12MP 2x Telephoto", tw, "Lightning")),
  m("iphone-11", "other-iphones", "dual-square", C.s11, ["64GB", "128GB", "256GB"], spec("6.1-inch Liquid Retina HD LCD", "A13 Bionic", "12MP Main, 12MP Ultra Wide", tw, "Lightning")),
  m("iphone-xr", "other-iphones", "single", C.xr, ["64GB", "128GB", "256GB"], spec("6.1-inch Liquid Retina HD LCD", "A12 Bionic", "12MP Wide", "7MP TrueDepth", "Lightning", [], "IP67"), "iPhone XR"),
  m("iphone-x", "other-iphones", "dual-pill", C.x, ["64GB", "256GB"], spec("5.8-inch Super Retina HD OLED", "A11 Bionic", "12MP Wide, 12MP 2x Telephoto", "7MP TrueDepth", "Lightning", [], "IP67"), "iPhone X"),
];

export const modelBySlug = (slug: string) => IPHONE_MODELS.find((x) => x.slug === slug);
