#!/usr/bin/env node
/**
 * Generates portraits for curated characters in src/content/characters.json that don't have one yet.
 *
 *   1. An LLM writes a short visual description ("look") from the character's copy.
 *   2. OpenAI gpt-image-2 renders it in the house style (matches public/surprise/*.jpg).
 *   3. The image is saved to public/portraits/<slug>.jpg (downscaled to 512x768 with macOS `sips`
 *      when available) and its path written back to characters.json.
 *
 * Usage:
 *   node --env-file=.env.local scripts/generate-portraits.mjs              # characters without a portrait
 *   node --env-file=.env.local scripts/generate-portraits.mjs --only=slug-a,slug-b   # (re)generate these
 *
 * Env: OPENAI_API_KEY (a real OpenAI key). If your shell sets OPENAI_BASE_URL to another provider,
 * run with `env -u OPENAI_BASE_URL ...`. IMAGE_MODEL (default gpt-image-2), IMAGE_QUALITY (default medium).
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import path from "node:path";

const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_PATH = path.join(root, "src/content/characters.json");
const OUT_DIR = path.join(root, "public/portraits");
const API = "https://api.openai.com/v1";
const KEY = process.env.OPENAI_API_KEY;
const IMAGE_MODEL = process.env.IMAGE_MODEL || "gpt-image-2";
const QUALITY = process.env.IMAGE_QUALITY || "medium";
const CONCURRENCY = 4;

const STYLE =
  "Anime art style: Japanese anime/manga character design with anime facial features, large expressive eyes and clean fine linework, " +
  "high-detail digital illustration, half-body character portrait, soft painterly shading, " +
  "rich cinematic lighting, detailed atmospheric background, vertical 2:3 composition, character looking toward the viewer. " +
  "Fully clothed, modest outfit, safe for work. No text, no lettering, no watermark, no logos, no frame.";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  }),
);

if (!KEY) {
  console.error("OPENAI_API_KEY is not set.");
  process.exit(1);
}

async function openai(endpoint, body) {
  const res = await fetch(`${API}/${endpoint}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
  return data;
}

async function describeLook(c) {
  const data = await openai("chat/completions", {
    model: "gpt-4.1-mini",
    temperature: 0.8,
    messages: [
      {
        role: "system",
        content:
          "You write one-sentence visual descriptions for character portraits: apparent age and gender presentation, hair, eyes, " +
          "distinctive features, outfit, pose or prop, and the background setting. 35-60 words. Original design only: never resemble " +
          "existing franchise characters or real people. Outfits are modest. Output only the description.",
      },
      {
        role: "user",
        content: `Name: ${c.name}\nTagline: ${c.tagline}\nTraits: ${(c.traits || []).join(", ")}\nScenario: ${c.scenario}\nAbout: ${c.description}`,
      },
    ],
  });
  return data.choices[0].message.content.trim();
}

async function renderPortrait(look) {
  const data = await openai("images/generations", {
    model: IMAGE_MODEL,
    prompt: `${STYLE}\n\nCharacter: ${look}`,
    size: "1024x1536",
    quality: QUALITY,
    output_format: "jpeg",
    output_compression: 85,
    n: 1,
  });
  return Buffer.from(data.data[0].b64_json, "base64");
}

async function downscale(file) {
  try {
    await run("sips", ["-z", "768", "512", file]);
  } catch {
    // sips is macOS-only; keep the full-size image elsewhere.
  }
}

async function main() {
  const characters = JSON.parse(await readFile(DATA_PATH, "utf8"));
  const only = typeof args.only === "string" ? new Set(args.only.split(",")) : null;
  const todo = characters.filter((c) => (only ? only.has(c.slug) : !c.portrait));
  console.log(`Generating ${todo.length} portraits (${IMAGE_MODEL}, ${QUALITY})`);
  await mkdir(OUT_DIR, { recursive: true });

  const failures = [];
  const queue = [...todo];
  async function worker() {
    while (queue.length) {
      const c = queue.shift();
      try {
        const look = await describeLook(c);
        const image = await renderPortrait(look);
        const file = path.join(OUT_DIR, `${c.slug}.jpg`);
        await writeFile(file, image);
        await downscale(file);
        c.look = look;
        c.portrait = `/portraits/${c.slug}.jpg`;
        console.log(`  ✓ ${c.slug}`);
      } catch (err) {
        failures.push(c.slug);
        console.error(`  ✗ ${c.slug}: ${err.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  await writeFile(DATA_PATH, JSON.stringify(characters, null, 2) + "\n");
  console.log(`Updated ${path.relative(root, DATA_PATH)}`);
  if (failures.length) {
    console.error(`Failed: ${failures.join(", ")}. Re-run with --only=${failures.join(",")}`);
    process.exitCode = 1;
  }
}

main();
