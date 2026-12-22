import { notFound } from "next/navigation";
/** Gives unknown addresses the shop's own header, footer and 404 page. */
export default function Missing() { notFound(); }
