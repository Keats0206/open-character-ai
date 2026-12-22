// Run from openchar. Offline by default. --live uses a single cumulative research budget.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { lookup } from "node:dns/promises";
import assert from "node:assert/strict";
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const content = (name) => read("src/content/" + name + ".json");
const cast = [...content("characters"), ...content("ensemble")];
const scenes = content("scenes");
const pages = [],
  owners = new Map();
function add(path, topic, brief, terms) {
  const page = { path, topic, brief, terms: [] };
  pages.push(page);
  for (const term of terms) claim(page, term);
}
function claim(page, t) {
  const term = t.toLowerCase().trim();
  if (!owners.has(term)) {
    owners.set(term, page);
    page.terms.push(term);
  }
}
for (const c of cast)
  add(
    "/characters/" + c.slug,
    c.keyword.replace(/ ai chat$| ai$|^ai /g, ""),
    c.tagline,
    [c.keyword]
  );
for (const s of scenes)
  add("/scenarios/" + s.slug, s.slug.replaceAll("-", " "), s.opening, [
    s.slug.replaceAll("-", " ") + " ai roleplay",
  ]);
for (const tag of [
  "anime",
  "fantasy",
  "sci-fi",
  "villains",
  "mystery",
  "slice-of-life",
  "dungeon-master",
  "survival",
  "crime",
  "magic",
  "ghost",
  "future",
  "journey",
  "identity",
  "secrets",
]) {
  const topic = tag.replaceAll("-", " ");
  add(
    "/characters/tag/" + tag,
    topic,
    "Compare playable " + topic + " characters",
    [topic + " ai characters"]
  );
}
for (const tag of [
  "survival",
  "crime",
  "magic",
  "ghost",
  "future",
  "journey",
  "identity",
  "secrets",
  "adventure",
  "time",
])
  add("/prompts/" + tag, tag, "Offer three playable story openings", [
    tag + " roleplay prompts",
    tag + " rp ideas",
    tag + " writing prompts",
  ]);
for (const t of [
  "character-generator",
  "backstory-generator",
  "roleplay-starter",
]) {
  const topic = t.replaceAll("-", " ");
  add("/tools/" + t, topic, "Generate a premise and start a chat", [
    "ai " + topic,
    "free " + topic,
    topic + " online",
    topic +
      " generator".replace(t.endsWith("generator") ? " generator" : "!", ""),
  ]);
}
for (const p of pages) {
  if (p.path.startsWith("/tools") || p.path.startsWith("/prompts")) continue;
  const t = p.topic;
  if (p.path.startsWith("/characters/") && !p.path.includes("/tag/")) {
    for (const v of [
      "ai chat",
      "ai chatbot",
      "chatbot",
      "ai character",
      "character ai chat",
      "roleplay bot",
      "ai bot",
      "chat bot",
      "chat online",
      "chat ai",
      "ai companion",
      "character chat",
      "roleplay chat",
      "ai roleplay bot",
      "chat simulator",
    ])
      claim(p, t + " " + v);
    for (const v of [
      "chat with a",
      "talk to a",
      "ai",
      "free ai",
      "chat with an ai",
    ])
      claim(p, v.replace(/ a$/, /^[aeiou]/.test(t) ? " an" : " a") + " " + t);
  } else {
    for (const v of [
      "roleplay",
      "ai roleplay",
      "ai adventure",
      "rpg ai",
      "interactive story",
      "roleplay game",
      "ai game",
      "text adventure",
      "roleplay online",
      "roleplay simulator",
      "interactive fiction",
      "ai story",
      "rp game",
      "chat game",
      "text based game",
      "ai simulator",
    ])
      claim(p, t + " " + v);
  }
}
function rank(items) {
  const index = new Map(items.map((i) => [i.keyword?.toLowerCase(), i]));
  return pages
    .map((p) => {
      const variants = p.terms
        .map((term) => {
          const item = index.get(term),
            info = item?.keyword_info;
          const volume = info?.search_volume,
            kd = item?.keyword_properties?.keyword_difficulty;
          const intent = /chat|roleplay|talk to|simulator|interactive/.test(
            term
          )
            ? 1.3
            : 1;
          const fit =
            p.path.startsWith("/scenarios/") ||
            (p.path.startsWith("/characters/") && !p.path.includes("/tag/"))
              ? 1.2
              : 1;
          const score = Number.isFinite(volume)
            ? Math.round(
                (100 * Math.log1p(volume) * intent * fit) /
                  (1 + (kd ?? 50) / 50)
              )
            : null;
          return { term, volume, kd, cpc: info?.cpc, score };
        })
        .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
      return { ...p, ...variants[0], variants };
    })
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
}
const cache = "research/dataforseo-cache.json",
  live = process.argv.includes("--live");
const state = existsSync(cache) ? read(cache) : { reserved: 0, batches: [] };
if (process.argv.includes("--test")) {
  assert.equal(pages.length, 158);
  assert.ok(owners.size >= 2000);
  assert.equal(new Set(pages.map((p) => p.path)).size, 158);
  assert.ok(pages.every((p) => p.terms.length));
  for (const scene of scenes) {
    assert.ok(cast.some((c) => c.slug === scene.character));
    assert.equal(scene.choices.length, 3);
    assert.ok(scene.choices.every((c) => c.reply && c.action));
  }
  const sample = rank(
    [
      "vampire ai chat",
      "vampire ai chatbot",
      "samurai ai chat",
    ].map((keyword, i) => ({
      keyword,
      keyword_info: { search_volume: i === 2 ? 0 : 50 },
      keyword_properties: { keyword_difficulty: i === 1 ? 10 : 60 },
    }))
  );
  assert.equal(sample[0].kd, 10);
  assert.equal(sample[1].volume, 0);
  assert.equal(sample[2].score, null);
  console.log("Passed", owners.size, "terms");
  process.exit();
}
if (live) {
  const auth = process.env.DATAFORSEO_AUTH;
  if (!auth) throw Error("Set DATAFORSEO_AUTH");
  const seen = new Set(state.batches.flatMap((b) => b.terms));
  const fresh = [...owners.keys()].filter((t) => !seen.has(t));
  if (fresh.length) await lookup("api.dataforseo.com");
  const save = () => writeFileSync(cache, JSON.stringify(state));
  // Reserve $0.15 per batch of up to 100. Keep the reservation on uncertain failures.
  for (let i = 0; i < fresh.length; i += 100) {
    if (state.reserved + 15 > 500) break;
    const terms = fresh.slice(i, i + 100);
    state.reserved += 15;
    save();
    const response = await fetch(
      "https://api.dataforseo.com/v3/dataforseo_labs/google/keyword_overview/live",
      {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(90000),
        headers: {
          Authorization: "Basic " + auth,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          { keywords: terms, location_code: 2840, language_code: "en" },
        ]),
      }
    );
    const data = await response.json(),
      task = data.tasks?.[0];
    if (task?.status_code !== 20000 || !Array.isArray(task.result?.[0]?.items))
      throw Error("DataForSEO status " + task?.status_code);
    const items = task.result[0].items.map(
      ({ keyword, keyword_info, keyword_properties }) => ({
        keyword,
        keyword_info: {
          search_volume: keyword_info?.search_volume,
          cpc: keyword_info?.cpc,
        },
        keyword_properties: {
          keyword_difficulty: keyword_properties?.keyword_difficulty,
        },
      })
    );
    state.batches.push({ terms, items, cost: data.cost, date: new Date() });
    save();
    if (!Number.isFinite(data.cost) || data.cost > 0.15)
      throw Error("Unexpected price. Review budget.");
  }
}
const results = rank(state.batches.flatMap((b) => b.items));
function csv(file, rows) {
  writeFileSync(
    "research/" + file + ".csv",
    rows
      .map((row) =>
        row
          .map((v) => '"' + String(v ?? "").replaceAll('"', '""') + '"')
          .join(",")
      )
      .join("\n") + "\n"
  );
}
const header = [
  "path",
  "keyword",
  "us_monthly_volume",
  "difficulty",
  "cpc_usd",
  "priority_score",
  "brief",
];
const row = (p, v) => [p.path, v.term, v.volume, v.kd, v.cpc, v.score, p.brief];
csv("ideas", [header, ...results.map((p) => row(p, p))]);
csv("keywords", [
  header,
  ...results.flatMap((p) => p.variants.map((v) => row(p, v))),
]);
csv("ranked", [
  header,
  ...results.filter((p) => p.score !== null).map((p) => row(p, p)),
]);
console.log(
  pages.length,
  "pages",
  owners.size,
  "queries",
  state.batches.length,
  "cached batches"
);
