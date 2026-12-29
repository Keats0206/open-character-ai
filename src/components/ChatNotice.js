"use client";

import { Button } from "@astryxdesign/core/Button";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Heading } from "@astryxdesign/core/Heading";
import { Switch } from "@astryxdesign/core/Switch";

const ADS_KEY = "rolelmAds";
const NOTICE_KEY = "rolelmNotice";

export function readNotice() {
  try {
    return { accepted: localStorage.getItem(NOTICE_KEY) === "1", ads: localStorage.getItem(ADS_KEY) !== "off" };
  } catch {
    return { accepted: false, ads: true };
  }
}

export function saveAds(on) {
  try { localStorage.setItem(ADS_KEY, on ? "on" : "off"); } catch {}
}

export function saveNotice() {
  try { localStorage.setItem(NOTICE_KEY, "1"); } catch {}
}

export function AdsSwitch({ value, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <span className="text-xs font-semibold text-primary-text block">Ads based on this chat</span>
        <span className="text-[13px] text-secondary-text">Shares recent messages with Gravity to pick an ad</span>
      </div>
      <Switch label="Ads based on this chat" isLabelHidden value={value} onChange={onChange} />
    </div>
  );
}

// Shown once, before the first message is sent.
export default function ChatNotice({ isOpen, onClose, onAccept, adsAvailable, allowAds, onAdsChange }) {
  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()} aria-label="Before you start" width={440}>
      <div className="p-6 space-y-4 text-sm text-secondary-text">
        <Heading level={2} className="text-lg font-bold text-primary-text">Before you start</Heading>
        {adsAvailable && (
          <>
            <p>
              Free replies on RoleLM are supported by ads. To choose them, we share up to four recent messages,
              account and chat identifiers, and device details with our ad partner, Gravity. Ads are always labeled.
            </p>
            <AdsSwitch value={allowAds} onChange={onAdsChange} />
            <p>You get the same free replies either way, and can change this in Reply style.</p>
          </>
        )}
        <p>
          Characters are AI, and RoleLM is for adults only.{" "}
          <a href="/terms" target="_blank" className="underline">Terms</a> · <a href="/privacy" target="_blank" className="underline">Privacy</a>
        </p>
        <div className="flex gap-3">
          <Button label="Go back" variant="secondary" size="md" onClick={onClose} />
          <Button label="I’m 18 or older, continue" variant="primary" size="md" onClick={onAccept} />
        </div>
      </div>
    </Dialog>
  );
}
