"use client";
import { useEffect } from "react";

/** Counts one profile view from a real browser. Crawlers that do not run scripts are not counted, and cached pages still count. */
export function ViewBeacon({ id }: { id: string }) {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(`tv-${id}`)) return;
      sessionStorage.setItem(`tv-${id}`, "1");
    } catch { /* storage unavailable: count once per load */ }
    fetch("/api/view", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }), keepalive: true }).catch(() => {});
  }, [id]);
  return null;
}
