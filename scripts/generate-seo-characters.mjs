#!/usr/bin/env node
/**
 * Drafts the curated, indexable character pages in src/content/characters.json.
 *
 * For each brief in scripts/seo-briefs.json it:
 *   1. drafts the character card + page copy with an LLM, then
 *   2. writes a real sample conversation by running the character through the
 *      same prompt assembly (assemblePrompt) and model the live chat uses.
 *
 * Output is a draft for human review: read the diff before committing.
 *
 * Usage:
 *   node --env-file=.env.local scripts/generate-seo-characters.mjs            # only briefs not yet generated
 *   node --env-file=.env.local scripts/generate-seo-characters.mjs --only=slug-a,slug-b
 *   node --env-file=.env.local scripts/generate-seo-characters.mjs --force    # regenerate everything
 *
 * Env: OPENAI_API_KEY (required; an OpenRouter sk-or- key also works), SEO_DRAFT_MODEL (default gpt-4.1), SEO_CHAT_MODEL (default gpt-4o-mini, matches production).
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { generateText, Output, jsonSchema } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { assemblePrompt } from "../src/lib/prompt-builder.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BRIEFS_PATH = path.join(root, "scripts/seo-briefs.json");
const OUT_PATH = path.join(root, "src/content/characters.json");

// OpenRouter keys (sk-or-...) work too: route through OpenRouter's OpenAI-compatible API.
const viaOpenRouter = (process.env.OPENAI_API_KEY || "").startsWith("sk-or-");
const provider = createOpenAI(
  viaOpenRouter ? { baseURL: "https://openrouter.ai/api/v1", apiKey: process.env.OPENAI_API_KEY } : {},
);
const modelId = (id) => (viaOpenRouter && !id.includes("/") ? `openai/${id}` : id);
const DRAFT_MODEL = modelId(process.env.SEO_DRAFT_MODEL || "gpt-4.1");
const CHAT_MODEL = modelId(process.env.SEO_CHAT_MODEL || "gpt-4o-mini");
const EXCHANGES = 3; // user/assistant pairs after the greeting
const CONCURRENCY = 4;

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  }),
);

if (!process.env.OPENAI_API_KEY) {
  console.error("OPENAI_API_KEY is not set. Run with: node --env-file=.env.local scripts/generate-seo-characters.mjs");
  process.exit(1);
}

const draftSchema = jsonSchema({
  type: "object",
  additionalProperties: false,
  required: [
    "tagline", "description", "traits", "scenario", "greeting", "systemPrompt",
    "firstUserMessage", "faq", "seoTitle", "seoDescription",
  ],
  properties: {
    tagline: { type: "string", description: "One punchy sentence, max 110 characters." },
    description: {
      type: "string",
      description: "Page body about the character, 2 short paragraphs separated by a blank line, 110-170 words total, third person, concrete details, no hype words.",
    },
    traits: { type: "array", items: { type: "string" }, description: "4-6 single-word or two-word personality traits." },
    scenario: { type: "string", description: "The starting situation for the roleplay, 1-2 sentences, addressing the user as 'you'." },
    greeting: {
      type: "string",
      description: "The character's opening message, in character, 60-120 words. Use *asterisks* for actions. Ends with a hook the user can respond to.",
    },
    systemPrompt: {
      type: "string",
      description: "Roleplay instructions for the model, written to the model as 'You are <name>'. 120-220 words: voice, speech style, motivations, how to advance the story, and that all content stays safe for work.",
    },
    firstUserMessage: { type: "string", description: "A natural first reply a user might send to the greeting, 1-2 sentences, may include *actions*." },
    faq: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["q", "a"],
        properties: { q: { type: "string" }, a: { type: "string", description: "2-3 sentences." } },
      },
      description: "Questions a searcher would have about chatting with this character (what they're like, what stories work well, how to start). Do not mention pricing.",
    },
    seoTitle: { type: "string", description: "Page title, max 58 characters, includes the character name and naturally includes the target keyword or a close variant." },
    seoDescription: { type: "string", description: "Meta description, 130-155 characters, includes the target keyword naturally." },
  },
});

async function draftCharacter(brief) {
  const { output } = await generateText({
    model: provider.chat(DRAFT_MODEL),
    output: Output.object({ schema: draftSchema }),
    temperature: 0.9,
    system:
      "You write original characters for MuseGen, a safe-for-work AI roleplay site. Characters must be completely original: never reference, imitate or name existing franchises, studios, real people or copyrighted characters. Write vivid, specific, human copy. Avoid clichés like 'embark', 'delve', 'tapestry', 'realm of'.",
    prompt: `Create the character card and page copy.

Name: ${brief.name}
Concept: ${brief.concept}
Genre tags: ${brief.tags.join(", ")}
Target search phrase for the page: "${brief.keyword}"`,
  });
  return output;
}

async function nextUserTurn(character, transcript) {
  const { text } = await generateText({
    model: provider.chat(CHAT_MODEL),
    temperature: 0.9,
    maxOutputTokens: 120,
    system:
      "You are playing the USER in a roleplay chat. Write only the user's next message: 1-2 sentences, natural, engaged, may include a short *action*. No speaker label, no quotes around the whole message.",
    prompt: `Character: ${character.name}. Scenario: ${character.scenario}\n\nConversation so far:\n${transcript
      .map((m) => `${m.role === "user" ? "User" : character.name}: ${m.text}`)
      .join("\n\n")}\n\nWrite the user's next message.`,
  });
  return text.trim();
}

async function characterReply(character, transcript, userText) {
  // Same prompt assembly the live chat uses (src/app/api/chats/[id]/messages/route.js).
  const { systemPrompt } = assemblePrompt({
    character,
    messages: transcript.map((m) => ({ role: m.role, content: m.text })),
    historyCount: 10,
  });
  const { text } = await generateText({
    model: provider.chat(CHAT_MODEL),
    system: systemPrompt,
    messages: [{ role: "user", content: userText }],
    temperature: 1,
    maxOutputTokens: 400,
  });
  return text.trim();
}

async function buildCharacter(brief) {
  const draft = await draftCharacter(brief);
  const character = {
    name: brief.name,
    description: draft.description,
    personality: draft.traits.join(", "),
    scenario: draft.scenario,
    systemPrompt: draft.systemPrompt,
    exampleDialogue: "",
  };

  const sampleChat = [{ role: "assistant", text: draft.greeting }];
  for (let i = 0; i < EXCHANGES; i++) {
    const userText = i === 0 ? draft.firstUserMessage : await nextUserTurn(character, sampleChat);
    const reply = await characterReply(character, sampleChat, userText);
    sampleChat.push({ role: "user", text: userText }, { role: "assistant", text: reply });
  }

  return {
    slug: brief.slug,
    name: brief.name,
    emoji: brief.emoji,
    portrait: brief.portrait || null,
    tags: brief.tags,
    keyword: brief.keyword,
    tagline: draft.tagline,
    description: draft.description,
    traits: draft.traits,
    scenario: draft.scenario,
    greeting: draft.greeting,
    systemPrompt: draft.systemPrompt,
    sampleChat,
    faq: draft.faq,
    seo: { title: draft.seoTitle, description: draft.seoDescription },
    generatedAt: new Date().toISOString().slice(0, 10),
  };
}

async function main() {
  const briefs = JSON.parse(await readFile(BRIEFS_PATH, "utf8"));
  let existing = [];
  try {
    existing = JSON.parse(await readFile(OUT_PATH, "utf8"));
  } catch {}
  const bySlug = new Map(existing.map((c) => [c.slug, c]));

  const only = typeof args.only === "string" ? new Set(args.only.split(",")) : null;
  const todo = briefs.filter((b) => (only ? only.has(b.slug) : args.force || !bySlug.has(b.slug)));
  console.log(`Generating ${todo.length} of ${briefs.length} characters (draft: ${DRAFT_MODEL}, chat: ${CHAT_MODEL})`);

  const failures = [];
  const queue = [...todo];
  async function worker() {
    while (queue.length) {
      const brief = queue.shift();
      try {
        bySlug.set(brief.slug, await buildCharacter(brief));
        console.log(`  ✓ ${brief.slug}`);
      } catch (err) {
        failures.push(brief.slug);
        console.error(`  ✗ ${brief.slug}: ${err.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  // Keep brief order so diffs stay stable.
  const order = briefs.map((b) => b.slug);
  const out = [...bySlug.values()].sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
  await writeFile(OUT_PATH, JSON.stringify(out, null, 2) + "\n");
  console.log(`Wrote ${out.length} characters to ${path.relative(root, OUT_PATH)}`);
  if (failures.length) {
    console.error(`Failed: ${failures.join(", ")}. Re-run with --only=${failures.join(",")}`);
    process.exitCode = 1;
  }
}

main();
