// Google Analytics helper. Chat URLs and titles never leave the browser: every
// location is rewritten by cleanPath() before it is sent.
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "";

const PUBLIC_PATH = /^\/(characters|scenarios|tools|prompts|pricing|login|privacy|create|terms)(\/|$)/;
const CAMPAIGN = /^(utm_[a-z_]+|gclid|gbraid|wbraid)$/;
// EEA + UK + Switzerland: no analytics cookies without consent.
const CONSENT_REGIONS = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" ");

export const cleanPath = (path) => (path === "/" || PUBLIC_PATH.test(path) ? path : "/chat");

function cleanUrl(href) {
  const url = new URL(href);
  const query = new URLSearchParams([...url.searchParams].filter(([k]) => CAMPAIGN.test(k))).toString();
  return url.origin + cleanPath(url.pathname) + (query ? `?${query}` : "");
}

function gtag() {
  // gtag.js requires the Arguments object itself, not an array.
  window.dataLayer.push(arguments);
}

let ready = false;
let lastPage = null;

function setPage() {
  const page = {
    page_location: cleanUrl(location.href),
    page_title: cleanPath(location.pathname) === "/chat" ? "MuseGen chat" : document.title,
    page_referrer:
      lastPage ||
      (document.referrer.startsWith(location.origin) ? cleanUrl(document.referrer) : document.referrer),
  };
  gtag("set", page);
  return page;
}

function init() {
  if (ready) return;
  ready = true;
  window.dataLayer = window.dataLayer || [];
  const ads = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  gtag("consent", "default", { ...ads, analytics_storage: "denied", region: CONSENT_REGIONS });
  gtag("consent", "default", { ...ads, analytics_storage: "granted" });
  gtag("js", new Date());
  setPage();
  gtag("config", GA_ID, { send_page_view: false });
}

export function gaEvent(name, params = {}) {
  if (!GA_ID || typeof window === "undefined") return;
  init();
  const page = setPage();
  gtag("event", name, { ...page, ...params });
  if (name === "page_view") lastPage = page.page_location;
}
