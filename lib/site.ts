export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://traderverb.co.uk").replace(/\/$/, "");
export const SITE_NAME = "Traderverb";

// Sign-in emails still return to the address already allowed in Supabase Auth, which then redirects to SITE_URL.
// Change to SITE_URL once https://traderverb.co.uk/** is added to the redirect URLs.
export const AUTH_ORIGIN = "https://traderverb.com";
