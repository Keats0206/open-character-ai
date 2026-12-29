import { cleanPath } from "./ga";

const AD_EVENTS = new Set(["ad_impression", "ad_click"]);

// Decides what Vercel Web Analytics may receive. Public pages pass through.
// From private chat pages only ad events are sent, with the address replaced by /chat.
export function filterVercelEvent(event) {
  const url = new URL(event.url);
  if (cleanPath(url.pathname) !== "/chat") return event;
  if (event.type === "event" && AD_EVENTS.has(event.payload?.name)) {
    return { ...event, url: `${url.origin}/chat` };
  }
  return null;
}
