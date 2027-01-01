// Makes the keys for phone alerts. Run once: node --experimental-strip-types scripts/generate-push-keys.mts
import { b64u } from "../lib/webpush.ts";
const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
console.log("VAPID_PUBLIC_KEY=" + b64u.enc(new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey))));
console.log("VAPID_PRIVATE_KEY=" + (await crypto.subtle.exportKey("jwk", kp.privateKey)).d);
console.log("PUSH_SECRET=" + b64u.enc(crypto.getRandomValues(new Uint8Array(32))));
