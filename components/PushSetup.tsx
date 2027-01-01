"use client";
import { useEffect, useState } from "react";
import { hasPush, removePush, savePush } from "@/lib/actions-push";

type Install = Event & { prompt: () => Promise<void> };
const toKey = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));

/** Install the site as an app and turn on phone alerts for this device. */
export function PushSetup({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<"loading" | "unsupported" | "blocked" | "off" | "on">("loading");
  const [msg, setMsg] = useState("");
  const [install, setInstall] = useState<Install | null>(null);
  const [standalone, setStandalone] = useState(false);
  const ios = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

  useEffect(() => {
    setStandalone(window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
    const h = (e: Event) => { e.preventDefault(); setInstall(e as Install); };
    window.addEventListener("beforeinstallprompt", h);
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setState("unsupported");
      const reg = await navigator.serviceWorker.register("/sw.js").catch(() => null);
      if (!reg) return setState("unsupported");
      if (Notification.permission === "denied") return setState("blocked");
      const sub = await reg.pushManager.getSubscription();
      setState(sub && (await hasPush(sub.endpoint)) ? "on" : "off");
    })().catch(() => setState("unsupported"));
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  async function turnOn() {
    setMsg("");
    try {
      const reg = await navigator.serviceWorker.ready;
      if ((await Notification.requestPermission()) !== "granted") return setState("blocked");
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(publicKey) as unknown as BufferSource }));
      const j = sub.toJSON();
      const r = await savePush(sub.endpoint, j.keys?.p256dh ?? "", j.keys?.auth ?? "");
      if (r.error) { setMsg(r.error); return; }
      setState("on");
    } catch { setMsg("Could not turn alerts on for this device."); }
  }
  async function turnOff() {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (sub) { await removePush(sub.endpoint); await sub.unsubscribe(); }
    setState("off");
  }

  return (
    <div className="space-y-3">
      {!standalone && install && <button type="button" className="btn-alt" onClick={() => install.prompt()}>Install the app on this device</button>}
      {!standalone && ios && <p className="text-sm">On an iPhone or iPad, open this page in Safari, tap Share, then Add to Home Screen. Open it from the home screen to turn alerts on.</p>}
      {publicKey && state === "off" && <button type="button" className="btn" onClick={turnOn}>Turn on phone alerts for this device</button>}
      {publicKey && state === "on" && (<p className="text-sm">Phone alerts are <strong>on</strong> for this device. <button type="button" className="underline" onClick={turnOff}>Turn off</button></p>)}
      {publicKey && state === "blocked" && <p className="text-sm">Alerts are blocked for this site in your browser settings. Allow notifications for it, then come back here.</p>}
      {publicKey && state === "unsupported" && <p className="text-sm">This browser cannot show phone alerts. Email alerts still work.</p>}
      {!publicKey && <p className="text-sm">Phone alerts are not switched on for Traderverb yet. Email alerts work as normal.</p>}
      {msg && <p role="alert" className="text-sm text-red-700">{msg}</p>}
    </div>
  );
}
