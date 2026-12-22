import Link from "next/link";
export default function NotFound() {
  return <div className="wrap py-28 text-center"><h1 className="text-4xl font-semibold sm:text-5xl">We could not find that page.</h1><p className="mt-4 text-muted">The device may have been sold, or the link may be old.</p><Link href="/iphones" className="btn-primary mt-8">Shop iPhones</Link></div>;
}
