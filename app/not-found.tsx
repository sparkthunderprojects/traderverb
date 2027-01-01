import Link from "next/link";
export default function NotFound() {
  return (<div className="wrap py-20 text-center"><h1 className="mb-3 text-3xl">Page not found</h1><p className="mb-6">That page has moved or never existed.</p><Link href="/" className="btn">Back to home</Link></div>);
}
