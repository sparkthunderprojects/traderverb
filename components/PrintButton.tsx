"use client";
export function PrintButton() {
  return <button type="button" className="btn-alt print:hidden" onClick={() => window.print()}>Print or save as PDF</button>;
}
