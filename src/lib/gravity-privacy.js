// Regions where Gravity needs an IAB TCF consent signal, which MuseGen does not collect yet.
const NO_AD_REGIONS = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" "));

// Fails closed: an unknown country shows no ads, except in local development.
export function adsAllowedInRegion(headers) {
  const country = headers.get("x-vercel-ip-country");
  if (!country) return process.env.NODE_ENV !== "production";
  return !NO_AD_REGIONS.has(country.toUpperCase());
}

export function redact(text) {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/\+?\d(?:[\s().-]*\d){6,}/g, "[number]");
}

// Ordinary fictional violence (swords, monsters) is fine beside an ad. Graphic violence, threats,
// sexual content, hate, self-harm and illicit content are not.
const ALLOWED_CATEGORIES = new Set(["violence"]);

// True only when OpenAI moderation confirms the text is suitable. Errors count as unsafe.
export async function isAdSafe(text) {
  try {
    const res = await fetch("https://api.openai.com/v1/moderations", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({ model: "omni-moderation-latest", input: text }),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return false;
    const categories = (await res.json()).results?.[0]?.categories;
    if (!categories) return false;
    return Object.entries(categories).every(([name, flagged]) => !flagged || ALLOWED_CATEGORIES.has(name));
  } catch {
    return false;
  }
}
