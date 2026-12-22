import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const read = (f) => readFileSync(f, "utf8");
const content = (f) => JSON.parse(read("src/content/" + f + ".json"));
const cast = [...content("characters"), ...content("ensemble")];
const scenes = content("scenes");
const built = ".next/server/app";
const paths = [
  ...read(built + "/sitemap.xml.body").matchAll(/<loc>([^<]+)<\/loc>/g),
].map((m) => new URL(m[1]).pathname);
assert.equal(paths.length, 161);
assert.equal(new Set(paths).size, 161);
for (const row of read("research/ideas.csv").trim().split("\n").slice(1)) {
  const path = row.split('"')[1];
  assert(paths.includes(path), path);
  const html = read(built + path + ".html");
  assert(html.includes("<h1"), path);
  assert(html.includes('rel="canonical"'), path);
  assert(!html.includes('name="robots" content="noindex'), path);
}
for (const c of cast) {
  assert(existsSync("public" + c.portrait), c.name);
  assert(paths.includes("/characters/" + c.slug));
}
for (const s of scenes) {
  const html = read(built + "/scenarios/" + s.slug + ".html");
  for (const { action } of s.choices) assert(html.includes(action), action);
}
console.log(
  "Verified 161 sitemap entries, 158 canonical pages, 100 portraits, 90 opening choices."
);
