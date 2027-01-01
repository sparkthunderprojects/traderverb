import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { PrintButton } from "@/components/PrintButton";
import { myListing } from "@/lib/me";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Printable sign", robots: { index: false } };

export default async function Page() {
  const { t } = await myListing("/dashboard/promote/print");
  const profile = `${SITE_URL}/traders/${t.slug}`;
  const qr = await QRCode.toString(profile, { type: "svg", margin: 1, width: 360 });
  return (
    <div className="van-sign space-y-4">
      <div className="flex flex-wrap gap-2 print:hidden"><PrintButton /><Link href="/dashboard/promote" className="btn-alt">Back</Link></div>
      <div className="mx-auto max-w-xl rounded border-2 border-slate-300 p-8 text-center">
        <p className="text-4xl font-bold text-navy">{t.business_name}</p>
        <p className="mt-2 text-xl">Scan to read our reviews and ask for a quote</p>
        <div className="mx-auto my-6 w-[360px] max-w-full" dangerouslySetInnerHTML={{ __html: qr }} />
        <p className="break-all text-lg font-semibold">{profile.replace("https://", "")}</p>
        <p className="mt-1 text-sm text-slate-500">Listed on Traderverb</p>
      </div>
    </div>
  );
}
