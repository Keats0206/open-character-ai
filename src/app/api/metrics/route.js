import { library } from "@/lib/library";
import cast from "@/content/cast";
import { HUBS } from "@/content/hubs";
const paths = new Set([
  "/",
  "/characters",
  "/scenarios",
  ...library.map((p) => p.path),
  ...cast.map((c) => "/characters/" + c.slug),
  ...HUBS.map((h) => "/characters/tag/" + h.tag),
]);
export async function POST(req) {
  if (
    req.headers.get("sec-fetch-site") !== "same-origin" ||
    Number(req.headers.get("content-length") || 1000) > 600
  )
    return new Response(null, { status: 400 });
  const { event, path, source, id } =
    (await req.json().catch(() => null)) || {};
  if (
    !paths.has(path) ||
    ![
      "view",
      "return",
      "choice",
      "ad_visible",
      "first_reply",
      "signed_in",
      "ad_click",
      "daily_limit",
      "checkout_start",
      "checkout_return",
    ].includes(event) ||
    typeof id !== "string" ||
    !/^[a-f0-9-]{36}$/.test(id)
  )
    return new Response(null, { status: 400 });
  console.info(
    "rolelm",
    JSON.stringify({
      event,
      path,
      source: source === "search" ? "search" : "other",
      id,
    })
  );
  return new Response(null, { status: 204 });
}
