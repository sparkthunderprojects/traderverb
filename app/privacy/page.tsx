import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy notice", description: "What personal data Traderverb collects, why, who sees it and your rights.", alternates: { canonical: "/privacy" } };

export default function Page() {
  return (
    <div className="wrap prose-page max-w-3xl py-10">
      <h1 className="text-3xl">Privacy notice</h1>
      <p><strong>Draft: add the legal name, address and ICO registration of the business running Traderverb before launch.</strong></p>
      <h2>What we collect</h2><ul><li>Account details: name and email address</li><li>Job requests: your name, contact details, postcode district and description</li><li>Trader profiles: business and contact details</li><li>Reviews and replies</li><li>Photos you upload of jobs or finished work</li></ul>
      <h2>Why and who sees it</h2><p>We use this to run the service you ask for. A direct quote request is shown to the trader you chose. A posted job is shown to approved traders who match its trade and area. Job photos are shown only to you, the traders who can see the job, and site administrators. Trader profiles, their work photos and published reviews are public. We use service providers for hosting (Cloudflare), database and sign in (Supabase) and email alerts (Resend).</p>
      <p>Your sign in account is shared with our sister sites, such as Homeverb, so the same email and password work across them.</p>
      <h2>Cookies</h2><p>We set only the cookies needed to keep you signed in. There is no advertising or analytics tracking.</p>
      <h2>Your rights</h2><p>You can ask for a copy of your data, correction or deletion by emailing hello@traderverb.com. You can also complain to the Information Commissioner.</p>
    </div>
  );
}
