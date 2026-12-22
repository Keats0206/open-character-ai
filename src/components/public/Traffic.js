"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { gaEvent } from "@/lib/ga";
export function track(event) {
  try {
    gaEvent(event === "view" ? "page_view" : event);
  } catch {}
  try {
    const page = location.pathname;
    const path = /^\/(characters|scenarios|tools|prompts)(\/|$)/.test(page)
      ? page
      : "/";
    const source = /^https?:\/\/(www\.)?(google\.|bing\.com\/|duckduckgo\.com\/)/.test(
      document.referrer
    )
      ? "search"
      : "other";
    const id = localStorage.getItem("rolelmVisitor") || crypto.randomUUID();
    localStorage.setItem("rolelmVisitor", id);
    navigator.sendBeacon(
      "/api/metrics",
      JSON.stringify({ event, path, source, id })
    );
  } catch {}
}
export default function Traffic() {
  const path = usePathname();
  useEffect(() => {
    try {
      const day = new Date().toISOString().slice(0, 10);
      const prev = localStorage.getItem("rolelmDay");
      if (prev && prev !== day) track("return");
      localStorage.setItem("rolelmDay", day);
      track("view");
    } catch {}
  }, [path]);
  return null;
}
