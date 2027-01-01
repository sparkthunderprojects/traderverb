# Traderverb

Find local tradespeople, request quotes and post jobs. Next.js, Supabase, Cloudflare Workers.

## 1. Database
Traderverb uses the "My sparkthunder" Supabase project (shared with Homeverb) in its own `traderverb` schema,
created by the files in `supabase/migrations`. Already applied: do not run them again.

Sign in accounts are shared across the project. Still to do in Supabase:
- Authentication > URL configuration: ADD redirect URLs `https://traderverb.co.uk/**` and `https://traderverb.com/**` (leave the Site URL as it is).
- Confirmation and reset emails use the project's shared templates, so keep their wording brand neutral.

## 2. Run locally
    npm install
    npm run dev

## 3. Deploy to Cloudflare
In the Cloudflare dashboard: Workers & Pages > Create > import this repository.
- Build command: `npm run cf:build`
- Deploy command: `npx opennextjs-cloudflare deploy`
- Build variables: none needed, the public values are in `.env.production`
- Email alerts are sent by the database. Verify `traderverb.com` in Resend, then add a Supabase Vault secret named `traderverb_resend_key`

The NEXT_PUBLIC values are read at build time, so redeploy after changing them.
`wrangler.jsonc` attaches traderverb.com and traderverb.co.uk (with www). Delete any conflicting
A or CNAME records for those names first. The other three redirect to traderverb.co.uk, the main address.

## 4. Make yourself admin
Sign up on the site (or use your existing account), then run in the SQL editor:

    insert into traderverb.admins (user_id)
    select id from auth.users where email = 'you@example.com';

Then open `/admin` to approve traders and publish reviews.

## Before launch
- Fill in the business details in the privacy notice and terms.
- Create the `hello@traderverb.com` address (Cloudflare Email Routing).
- Add Turnstile or rate limiting to the public job form if spam appears.
