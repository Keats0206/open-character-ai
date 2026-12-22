// Deterministic pixel portraits for the supporting cast.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const file = "src/content/ensemble.json";
const cast = JSON.parse(readFileSync(file, "utf8"));
mkdirSync("public/ensemble", { recursive: true });
for (const [i, c] of cast.entries()) {
  const skin = ["#ffc998", "#bd795c", "#995639", "#ffd9be", "#e9a974"][i % 5];
  const hair = [
    "#272036",
    "#583044",
    "#a54438",
    "#fed772",
    "#e3deeb",
    "#253855",
    "#6d4988",
  ][i % 7];
  const h = (i * 137) % 360;
  const ink = "#211d36";
  const rect = (x, y, w, t, color) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    t +
    '" fill="' +
    color +
    '"/>';
  let art =
    rect(0, 0, 32, 40, "hsl(" + h + ",42%,22%)") +
    '<circle cx="16" cy="17" r="13" fill="hsl(' +
    h +
    ',65%,68%)"/>';
  art +=
    rect(6, 10, 20, i % 2 ? 20 : 11, hair) +
    rect(9, 7, 14, 6, hair) +
    rect(8, 13, 16, 10, skin) +
    rect(10, 22, 12, 3, skin) +
    rect(12, 25, 8, 2, skin);
  art +=
    rect(7, 11, 18, 2, hair) +
    rect(7 + (i % 3) * 6, 12, 5, 3, hair) +
    rect(10, 17, 2, 3, ink) +
    rect(19, 17, 2, 3, ink) +
    rect(14, 23, 4, 1, ink);
  if (i % 3 === 0)
    art +=
      '<path stroke="' +
      ink +
      '" fill="none" d="M8 16h6v5H8zM17 16h6v5h-6zM14 18h3"/>';
  if (i % 4 === 0)
    art +=
      rect(4, 10, 24, 2, ink) +
      rect(8, 6, 16, 4, ink) +
      rect(8, 8, 16, 1, "white");
  art +=
    rect(12, 27, 8, 4, skin) +
    rect(6, 29, 20, 11, ink) +
    rect(3, 32, 26, 8, ink) +
    rect(10, 29, 12, 2, "white") +
    rect(13, 31, 6, 2, "white") +
    rect(15, 33, 2, 7, hair);
  c.portrait = "/ensemble/" + c.slug + ".svg";
  writeFileSync(
    "public" + c.portrait,
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40" shape-rendering="crispEdges">' +
      art +
      "</svg>"
  );
}
writeFileSync(file, JSON.stringify(cast, null, 2) + "\n");
