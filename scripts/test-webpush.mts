// Checks the Web Push code against the worked example in RFC 8291 appendix A, and a full encrypt-then-decrypt round trip.
import { b64u, encryptPayload, vapidHeader } from "../lib/webpush.ts";
import assert from "node:assert/strict";

const sub = { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" };
const out = await encryptPayload(sub, new TextEncoder().encode("When I grow up, I want to be a watermelon"), {
  asPrivate: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
  asPublic: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8", salt: "DGv6ra1nlYgDCS1FRnbzlw",
});
const expected = "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN";
console.log("rfc8291 vector:", b64u.enc(out) === expected ? "match" : "MISMATCH");

// Round trip with our own device keys, decrypting the way a browser does.
const dev = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
const devPub = new Uint8Array(await crypto.subtle.exportKey("raw", dev.publicKey));
const authSecret = crypto.getRandomValues(new Uint8Array(16));
const msg = JSON.stringify({ title: "New job in LS6", body: "Leaking tap", url: "/dashboard" });
const body = await encryptPayload({ p256dh: b64u.enc(devPub), auth: b64u.enc(authSecret) }, new TextEncoder().encode(msg));
const salt = body.slice(0, 16); const idlen = body[20]; const asPub = body.slice(21, 21 + idlen); const ct = body.slice(21 + idlen);
const asKey = await crypto.subtle.importKey("raw", asPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: asKey }, dev.privateKey, 256));
const hk = async (s: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: s, info }, await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8));
const te = new TextEncoder();
const join = (...a: Uint8Array[]) => Uint8Array.from(a.flatMap((x) => [...x]));
const prk = await hk(authSecret, secret, join(te.encode("WebPush: info\0"), devPub, asPub), 32);
const cek = await hk(salt, prk, te.encode("Content-Encoding: aes128gcm\0"), 16);
const nonce = await hk(salt, prk, te.encode("Content-Encoding: nonce\0"), 12);
const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]), ct));
assert.equal(plain[plain.length - 1], 2);
assert.equal(new TextDecoder().decode(plain.slice(0, -1)), msg);
console.log("round trip: ok");

// VAPID: the signature must verify with the public key.
const sign = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pubRaw = new Uint8Array(await crypto.subtle.exportKey("raw", sign.publicKey));
const d = (await crypto.subtle.exportKey("jwk", sign.privateKey)).d!;
const h = await vapidHeader("https://fcm.googleapis.com/fcm/send/abc", b64u.enc(pubRaw), d);
const jwt = h.match(/t=([^,]+)/)![1]; const [a, b, c] = jwt.split(".");
assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, sign.publicKey, b64u.dec(c), te.encode(`${a}.${b}`)));
assert.equal(JSON.parse(new TextDecoder().decode(b64u.dec(b))).aud, "https://fcm.googleapis.com");
assert.ok(h.endsWith(`k=${b64u.enc(pubRaw)}`));
console.log("vapid signature: ok");
