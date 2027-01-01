import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { myListing } from "@/lib/me";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Promote your profile", robots: { index: false } };

export default async function Page() {
  const { t } = await myListing("/dashboard/promote");
  const profile = `${SITE_URL}/traders/${t.slug}`;
  const badge = `${SITE_URL}/badge/${t.slug}`;
  const embed = `<a href="${profile}" target="_blank" rel="noopener"><img src="${badge}" width="260" height="64" alt="${t.business_name.replace(/"/g, "&quot;")} on Traderverb"></a>`;
  const qr = await QRCode.toString(profile, { type: "svg", margin: 1, width: 220 });
  return (
    <>
      <h1 className="text-3xl">Promote your profile</h1>
      <section className="card space-y-3">
        <h2 className="text-xl">Badge for your own website</h2>
        <p className="text-sm">Shows your Traderverb review score and links to your profile. It updates by itself as you get reviews. Paste the code into your website where you want it to appear.</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={badge} width={260} height={64} alt="Your badge" />
        <label className="label">Code to paste<textarea readOnly rows={3} className="input font-mono text-xs" defaultValue={embed} /></label>
      </section>
      <section className="card space-y-3">
        <h2 className="text-xl">QR code for your van, flyers and invoices</h2>
        <p className="text-sm">Anyone who scans it lands on your profile, where they can read your reviews and ask you for a quote.</p>
        <div className="max-w-[220px]" dangerouslySetInnerHTML={{ __html: qr }} />
        <p className="break-all text-sm">{profile}</p>
        <Link href="/dashboard/promote/print" className="btn-alt">Open the printable sign</Link>
      </section>
    </>
  );
}
