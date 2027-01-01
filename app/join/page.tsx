import type { Metadata } from "next";
import { TRADERS_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Join as a trader", description: "Create a Traderverb business profile, choose the areas you cover and receive job requests from local customers.", alternates: { canonical: "/join" } };

export default function Page() {
  return (
    <div className="wrap prose-page max-w-3xl py-10">
      <h1 className="mb-4 text-3xl">Get local work through Traderverb</h1>
      <p>Traderverb gives your business a public profile that customers can find by trade and postcode. You decide which trades you offer and where you work, from a single district to a whole postcode area.</p>
      <h2>What you get</h2>
      <ul><li>A profile page with your description, areas covered and contact details</li><li>Quote requests sent straight to you</li><li>Posted jobs that match your trades and postcodes</li><li>Moderated customer reviews, with the right to reply</li></ul>
      <h2>How approval works</h2>
      <p>Create an account, fill in your business profile and submit it. We review each application before it goes live. We may ask for proof of identity, address and insurance, and your profile shows a badge only for the checks we have actually completed. Changing your business name sends the profile back for review.</p>
      <p><a href={`${TRADERS_URL}/signup?next=/dashboard`} className="btn !no-underline">Create your account</a></p>
      <p>Already registered? <a href={`${TRADERS_URL}/login?next=/dashboard`}>Log in</a>.</p>
    </div>
  );
}
