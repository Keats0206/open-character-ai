// Curated, indexable characters for the public library (/characters).
// Content lives in src/content/characters.json (drafted by scripts/generate-seo-characters.mjs, reviewed by hand).
import { cache } from "react";
import characters from "@/content/cast";
import { HUBS } from "@/content/hubs";
import { prisma } from "@/lib/prisma";

export const SEO_ID_PREFIX = "seo-";
export const seoCharacterId = (slug) => `${SEO_ID_PREFIX}${slug}`;

export const listSeoCharacters = cache(() => characters);

export const getSeoCharacter = cache((slug) => characters.find((c) => c.slug === slug) || null);

export const getSeoCharactersByTag = cache((tag) => characters.filter((c) => c.tags.includes(tag)));

// Hubs that actually have characters, so we never publish an empty page.
export const listActiveHubs = cache(() => HUBS.filter((h) => characters.some((c) => c.tags.includes(h.tag))));

export function getRelatedCharacters(character, limit = 6) {
  const scored = characters
    .filter((c) => c.slug !== character.slug)
    .map((c) => ({ c, score: c.tags.filter((t) => character.tags.includes(t)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.c);
}

// SillyTavern-style example dialogue, so the sample chat also steers the live model.
function toExampleDialogue(sampleChat = []) {
  const lines = sampleChat.map((m) => `${m.role === "user" ? "{{user}}" : "{{char}}"}: ${m.text}`);
  return lines.length ? `<START>\n${lines.join("\n")}` : "";
}

// Shape used by the Character table and by exportCharacterCard().
export function toCharacterRecord(c) {
  return {
    id: seoCharacterId(c.slug),
    name: c.name,
    avatar: c.emoji || "🎭",
    profileUrl: c.portrait || null,
    description: c.description,
    personality: c.personality || (c.traits || []).join(", "),
    systemPrompt: c.systemPrompt,
    greeting: c.greeting,
    scenario: c.scenario || "",
    exampleDialogue: toExampleDialogue(c.sampleChat),
    tags: JSON.stringify(c.tags || []),
    creatorNotes: c.tagline || "",
    isCustom: false,
    isPublic: true,
  };
}

// Upsert one curated character so a chat's foreign key always resolves.
// Updates too, so edits to characters.json reach existing rows.
export async function ensureSeoCharacter(id) {
  if (!id?.startsWith(SEO_ID_PREFIX)) return;
  const c = getSeoCharacter(id.slice(SEO_ID_PREFIX.length));
  if (!c) return;
  const { id: _id, ...data } = toCharacterRecord(c);
  await prisma.character.upsert({ where: { id }, update: data, create: { id, ...data } });
}
