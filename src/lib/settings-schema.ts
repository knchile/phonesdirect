import { z } from "zod";

const text = (max = 300) => z.string().trim().max(max);

/** Everything an administrator can change without code. Empty = hidden on the site. */
export const settingsSchema = z.object({
  storeName: text(60).min(1).default("Phones Direct"),
  tagline: text(120).default("Quality iPhones. Direct to You."),
  description: text(400).default("Here to save you with quality products."),
  phone: z.string().regex(/^260\d{9}$/).default("260964790638"),
  whatsapp: z.string().regex(/^260\d{9}$/).default("260964790638"),
  email: z.union([z.literal(""), z.email()]).default(""),
  address: text(300).default(""),
  openingHours: text(300).default(""),
  tiktokUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ })]).default("https://www.tiktok.com/@phonesdirect"),
  facebookUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ })]).default(""),
  instagramUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ })]).default(""),
  logoUrl: z.string().max(500).default(""),

  collectionEnabled: z.boolean().default(true),
  deliveryEnabled: z.boolean().default(true),
  collectionInfo: text(600).default("Collect your order in person. We will confirm the collection point and time with you by phone or WhatsApp."),
  deliveryInfo: text(600).default("Delivery fees depend on your province and are shown at checkout before you pay."),
  warrantyInfo: text(1000).default(""),
  /** Mobile-money limits vary by wallet. In ngwee; null = no limit applied by the shop. */
  maxPaymentAmount: z.number().int().positive().nullable().default(null),

  trust: z.array(z.object({ title: text(60).min(1), body: text(240).min(1) })).max(4).default([
    { title: "Quality Products", body: "Each listing states the exact storage, colour and condition of the device you are buying." },
    { title: "Competitive Prices", body: "Clear prices in Kwacha. The total you see at checkout is the total you pay." },
    { title: "Mobile Money Payments", body: "Pay from your own phone with Airtel Money or MTN MoMo. You approve with your PIN." },
    { title: "Customer Support", body: "Talk to a real person on WhatsApp before and after you buy." },
  ]),

  aboutText: text(8000).default(
`Phones Direct is a Zambian phone retailer focused on Apple iPhones and the accessories that go with them. We are here to save you with quality products.

## How we sell
Every device is listed with its storage, colour and condition, so you know whether a phone is brand new, refurbished or used before you decide. For used and refurbished devices we show battery health when it applies.

## How you pay
Orders on this website are paid with Airtel Money or MTN MoMo. An order is only marked as paid after the payment is confirmed directly with our payment provider.

## Talk to us
Message us on WhatsApp with any question about a device, or follow us on TikTok to see what has just arrived.

Phones Direct is an independent retailer. iPhone and Apple are trademarks of Apple Inc. We are not affiliated with or endorsed by Apple Inc.`),
  privacyText: text(20000).default(
`## What we collect
When you order we collect your name, phone number, delivery details and, if you give it, your email address. When you pay we record the mobile money number used, the amount and the payment reference. We never see or store your mobile money PIN.

## Why we collect it
We use this information to take payment, prepare and deliver your order, answer your questions and keep the records the law requires.

## Who receives it
Your mobile money number and payment amount are sent to our payment provider, Lipila, to process the payment. Delivery details may be shared with the person or courier delivering your order. We do not sell your information.

## Cookies
We use only the cookies needed to remember your bag and keep you signed in.

## Your choices
You can ask to see, correct or delete the information we hold about you by contacting us. Some order and payment records may have to be kept for legal reasons.`),
  termsText: text(20000).default(
`## Orders
Placing an order reserves the items for a limited time while you pay. An order is accepted once your payment is confirmed. If payment is not completed, the order is cancelled and the items go back on sale.

## Prices
Prices are in Zambian Kwacha (ZMW). Delivery fees, where they apply, are shown before you pay. Mobile network charges set by your provider may apply.

## Condition of devices
Each listing states whether a device is brand new, refurbished or used. Please read the listing and ask us anything before you order.

## Delivery and collection
We will contact you on the phone number you give to arrange delivery or collection. Please bring your order number when you collect.

## Returns, refunds and warranty
Contact us as soon as possible if something is wrong with your order. Nothing in these terms limits the rights you have under Zambian law.

## Trademarks
iPhone and Apple are trademarks of Apple Inc. Phones Direct is an independent retailer.`),
  seoTitle: text(70).default("Buy iPhone in Zambia | iPhone Prices in Kwacha | Phones Direct"),
  seoDescription: text(170).default("Shop iPhones in Zambia at Phones Direct. See prices in Kwacha, compare storage and condition, and pay with Airtel Money or MTN MoMo."),
});

export type StoreSettings = z.infer<typeof settingsSchema>;
export const defaultSettings: StoreSettings = settingsSchema.parse({});

/** A single bad stored field must never take the shop down: fall back per field. */
export function readSettings(data: Record<string, unknown>): StoreSettings {
  const out: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(settingsSchema.shape)) {
    const r = field.safeParse(data[key]);
    out[key] = r.success ? r.data : (defaultSettings as Record<string, unknown>)[key];
  }
  return out as StoreSettings;
}
