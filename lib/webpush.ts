/** Web Push (RFC 8030 delivery, RFC 8291 encryption, RFC 8292 VAPID) on plain Web Crypto, so it runs on Workers with no packages. */
const te = new TextEncoder();
const bs = (u: Uint8Array) => u as unknown as BufferSource;

export const b64u = {
  enc: (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""),
  dec: (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0)),
};
const cat = (...p: Uint8Array[]) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, len: number) {
  const k = await crypto.subtle.importKey("raw", bs(ikm), "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: bs(salt), info: bs(info) }, k, len * 8));
}
const jwk = (pub: Uint8Array, d?: string) => ({ kty: "EC", crv: "P-256", x: b64u.enc(pub.slice(1, 33)), y: b64u.enc(pub.slice(33, 65)), ...(d ? { d } : {}), ext: true });

/** The encrypted request body for one subscription. `fixed` is for tests only. */
export async function encryptPayload(sub: { p256dh: string; auth: string }, payload: Uint8Array, fixed?: { asPrivate: string; asPublic: string; salt: string }) {
  const ua = b64u.dec(sub.p256dh);
  let asPub: Uint8Array; let asPriv: CryptoKey;
  if (fixed) {
    asPub = b64u.dec(fixed.asPublic);
    asPriv = await crypto.subtle.importKey("jwk", jwk(asPub, fixed.asPrivate), { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
  } else {
    const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    asPub = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
    asPriv = kp.privateKey;
  }
  const uaKey = await crypto.subtle.importKey("raw", bs(ua), { name: "ECDH", namedCurve: "P-256" }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, asPriv, 256));
  const salt = fixed ? b64u.dec(fixed.salt) : crypto.getRandomValues(new Uint8Array(16));
  const prk = await hkdf(b64u.dec(sub.auth), secret, cat(te.encode("WebPush: info\0"), ua, asPub), 32);
  const cek = await hkdf(salt, prk, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, prk, te.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", bs(cek), "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: bs(nonce) }, key, bs(cat(payload, new Uint8Array([2])))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, asPub.length]), asPub, ct);
}

/** The Authorization header that proves to the push service that this server is the one the app subscribed to. */
export async function vapidHeader(endpoint: string, publicKey: string, privateKey: string, subject = "mailto:hello@traderverb.com", now = Date.now()) {
  const seg = (o: unknown) => b64u.enc(te.encode(JSON.stringify(o)));
  const data = `${seg({ typ: "JWT", alg: "ES256" })}.${seg({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })}`;
  const key = await crypto.subtle.importKey("jwk", jwk(b64u.dec(publicKey), privateKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, bs(te.encode(data))));
  return `vapid t=${data}.${b64u.enc(sig)}, k=${publicKey}`;
}

export type PushSub = { endpoint: string; p256dh: string; auth: string };

/** Returns the push service's status code. 404 and 410 mean the device has unsubscribed and should be forgotten. */
export async function sendPush(sub: PushSub, message: { title: string; body: string; url: string }, publicKey: string, privateKey: string) {
  const body = await encryptPayload(sub, te.encode(JSON.stringify(message)));
  const res = await fetch(sub.endpoint, {
    method: "POST",
    headers: { Authorization: await vapidHeader(sub.endpoint, publicKey, privateKey), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "normal" },
    body: bs(body),
  });
  return res.status;
}
