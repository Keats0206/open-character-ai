"use client";

import {track} from "@/components/public/Traffic";
import { track as vercelTrack } from "@vercel/analytics";
import { Badge } from "@astryxdesign/core/Badge";

import { useEffect, useRef } from "react";

// Vercel gets the placement only: no ad, chat or character details.
const trackVercel = (name, ad) =>
  vercelTrack(name, { placement: ad.slot === "right_page" ? "right_page" : "below_response" });

// Gravity ad, shown below a character reply or in the right column. Always labeled, never in the character's voice.
// Links use clickUrl (tracked); impUrl fires once when the card is visible.
export default function SponsoredCard({ ad }) {
  const ref = useRef(null);
  const fired = useRef(false);

  useEffect(() => {
    if (!ad?.impUrl || !ref.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!fired.current && entries.some((e) => e.isIntersecting)) {
          fired.current = true;
          track("ad_visible");
          trackVercel("ad_impression", ad);
          fetch(ad.impUrl, { mode: "no-cors", keepalive: true }).catch(() => {});
          observer.disconnect();
        }
      },
      // The chat input floats over the bottom of the page, so that strip does not count as visible.
      { threshold: 0.5, rootMargin: "0px 0px -170px 0px" }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ad]);

  if (!ad) return null;

  return (
    <a
      ref={ref}
      href={ad.clickUrl}
      onClick={() => {
        track("ad_click");
        trackVercel("ad_click", ad);
      }}
      target="_blank"
      rel="noopener noreferrer sponsored"
      className={`${ad.slot === "right_page" ? "w-full" : "self-start ml-11 max-w-[75%]"} flex gap-3 items-start rounded-lg border border-divider bg-bg-card/60 px-3 py-2 text-xs text-secondary-text hover:border-divider transition`}
    >
      {ad.brandImage ? (
        <img src={ad.brandImage} alt="" className="h-12 w-12 rounded object-cover shrink-0" />
      ) : ad.favicon ? (
        <img src={ad.favicon} alt="" className="h-4 w-4 mt-0.5 rounded shrink-0" />
      ) : null}
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-2 text-[13px] uppercase tracking-wide text-secondary-text opacity-70">
          <Badge label="Sponsored" />
          {ad.brandName && <span className="normal-case tracking-normal">· {ad.brandName}</span>}
        </div>
        {ad.title && <div className="font-semibold text-primary-text">{ad.title}</div>}
        {ad.adText && <div className="text-secondary-text">{ad.adText}</div>}
        {ad.cta && <div className="text-primary-text underline underline-offset-2">{ad.cta} →</div>}
      </div>
    </a>
  );
}
