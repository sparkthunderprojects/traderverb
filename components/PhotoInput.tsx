"use client";
import { useState } from "react";

/** Shrinks photos in the browser before upload. Re-encoding also drops location data stored in the file. */
async function shrink(file: File) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.8));
  if (!blob) throw new Error("encode failed");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}

export function PhotoInput({ label, max }: { label: string; max: number }) {
  const [note, setNote] = useState("");
  async function prepare(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const chosen = Array.from(input.files ?? []);
    input.setCustomValidity("Still preparing your photos. Try again in a moment.");
    setNote("Preparing photos…");
    try {
      const list = new DataTransfer();
      for (const f of chosen.slice(0, max)) list.items.add(await shrink(f));
      input.files = list.files;
      setNote(chosen.length > max ? `Only the first ${max} will be uploaded.` : "");
    } catch {
      input.value = "";
      setNote("One of those files could not be read. Use JPG or PNG photos.");
    }
    input.setCustomValidity("");
  }
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input type="file" name="photos" accept="image/*" multiple={max > 1} onChange={prepare} className="input" />
      {note && <span role="status" className="text-sm">{note}</span>}
    </label>
  );
}
