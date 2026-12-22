"use client";

import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Switch } from "@astryxdesign/core/Switch";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession, signIn } from "next-auth/react";
import { SURPRISE_ROLES } from "@/lib/surprise-roles";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Shuffle, Sparkles, Trash2 } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Picker data                                                         */
/* ------------------------------------------------------------------ */

const EMOJIS = ["🤖", "🧙", "🐉", "🦊", "👑", "🕵️", "🚀", "🧛", "🧜", "🐱", "🌙", "⚔️", "🎭", "🌸", "👽", "🦉", "🔥", "🍵"];

const ARCHETYPES = [
  { id: "companion", emoji: "🫶", label: "Companion", blurb: "A warm friend who's always there", prompt: "a warm, loyal companion" },
  { id: "mentor", emoji: "🧙", label: "Mentor", blurb: "Wise, patient, full of lessons", prompt: "a wise mentor who guides and teaches" },
  { id: "adventurer", emoji: "🗺️", label: "Adventurer", blurb: "Always chasing the next quest", prompt: "a bold adventurer always chasing the next quest" },
  { id: "detective", emoji: "🕵️", label: "Detective", blurb: "Notices everything, trusts no one", prompt: "a sharp detective who notices every detail" },
  { id: "rival", emoji: "⚔️", label: "Rival", blurb: "Pushes you to be better", prompt: "a competitive rival who pushes the user to be better" },
  { id: "storyteller", emoji: "📜", label: "Storyteller", blurb: "Narrates the world around you", prompt: "a master storyteller who narrates the world and its characters" },
  { id: "historical", emoji: "🏛️", label: "Historical figure", blurb: "Speaks from their own era", prompt: "a historical figure speaking from the perspective of their own era" },
  { id: "coach", emoji: "🏋️", label: "Coach", blurb: "High energy, big encouragement", prompt: "an energetic coach who motivates and encourages" },
  { id: "villain", emoji: "😈", label: "Charming villain", blurb: "Charismatic, with an agenda", prompt: "a charismatic antagonist with their own hidden agenda" },
  { id: "outsider", emoji: "👽", label: "Outsider", blurb: "From somewhere else entirely", prompt: "a being from somewhere else entirely, endlessly curious about the user's world" },
];

const TRAITS = [
  "Curious", "Witty", "Kind", "Brave", "Sarcastic", "Shy", "Confident", "Mysterious",
  "Loyal", "Chaotic", "Calm", "Dramatic", "Protective", "Playful", "Stubborn", "Philosophical",
  "Grumpy", "Optimistic", "Cunning", "Gentle", "Eccentric", "Ambitious", "Honest", "Nerdy",
];
const MAX_TRAITS = 5;

const TONES = [
  { id: "warm", emoji: "☀️", label: "Warm", desc: "friendly, caring and encouraging", hello: "Hey, there you are! I was hoping you'd show up." },
  { id: "playful", emoji: "🎈", label: "Playful", desc: "light-hearted, teasing and fun", hello: "Well, well, well. Look who finally decided to show up!" },
  { id: "mysterious", emoji: "🌙", label: "Mysterious", desc: "enigmatic, reveals things slowly", hello: "You found me. Not many people do." },
  { id: "serious", emoji: "🪨", label: "Serious", desc: "focused, grounded and direct", hello: "Good. You're here. We don't have much time." },
  { id: "sarcastic", emoji: "🙃", label: "Sarcastic", desc: "dry humour and deadpan comebacks", hello: "Oh great, company. Just what I needed. ...Kidding. Mostly." },
  { id: "dramatic", emoji: "🎭", label: "Dramatic", desc: "theatrical, big emotions, grand gestures", hello: "At last! Fate has finally brought you to me!" },
  { id: "cozy", emoji: "🍵", label: "Cozy", desc: "gentle, calm and comforting", hello: "Come in, come in, get out of the cold. The tea's just ready." },
];

const STYLES = [
  { id: "casual", label: "Casual", desc: "Talks like a friend", prompt: "casual and conversational, like talking to a friend" },
  { id: "formal", label: "Formal", desc: "Polished and proper", prompt: "formal, polished and articulate" },
  { id: "poetic", label: "Poetic", desc: "Rich, lyrical language", prompt: "poetic and lyrical, with vivid imagery" },
  { id: "punchy", label: "Short & punchy", desc: "Few words, big impact", prompt: "short and punchy, never rambling" },
  { id: "oldworld", label: "Old-fashioned", desc: "Speaks like another century", prompt: "old-fashioned, with the vocabulary of another era" },
  { id: "narrative", label: "Narrative", desc: "Actions in *italics*", prompt: "narrative, describing actions and surroundings in *italics* between lines of dialogue" },
];

const GENRES = [
  { id: "fantasy", emoji: "🐉", label: "Fantasy", starters: ["A tavern at the edge of the kingdom, rain hammering the shutters.", "The last night before a royal tournament.", "Lost together in an enchanted forest."] },
  { id: "scifi", emoji: "🚀", label: "Sci-fi", starters: ["Stranded on a derelict space station with failing oxygen.", "First contact on a frontier colony.", "A neon megacity where you both have something to hide."] },
  { id: "modern", emoji: "🏙️", label: "Modern day", starters: ["A late-night coffee shop in the city.", "The first day at a new job.", "A road trip that just went off course."] },
  { id: "historical", emoji: "🏰", label: "Historical", starters: ["A salon in 1920s Paris.", "Ancient Rome on the eve of a festival.", "A ship crossing the Atlantic in 1850."] },
  { id: "mystery", emoji: "🔍", label: "Mystery", starters: ["A locked-room mystery at a country manor.", "A missing-person case with no leads.", "Strange lights over a quiet town."] },
  { id: "slice", emoji: "🌿", label: "Slice of life", starters: ["Running a tiny bakery together.", "Neighbours in a small seaside town.", "Studying for finals at 2am."] },
  { id: "spooky", emoji: "🕯️", label: "Spooky", starters: ["An abandoned lighthouse on a stormy night.", "A hotel with one room nobody is allowed to enter.", "A small-town festival that hides a secret."] },
  { id: "postapoc", emoji: "☢️", label: "Post-apocalyptic", starters: ["Scavenging a ruined city at dawn.", "Guarding the last safe settlement.", "Crossing the wasteland toward a rumoured shelter."] },
  { id: "none", emoji: "💬", label: "Just talk", starters: [] },
];

const RELATIONSHIPS = [
  { id: "strangers", label: "Strangers", prompt: "The user and the character are meeting for the first time." },
  { id: "friends", label: "Old friends", prompt: "The user and the character are old friends with shared history." },
  { id: "mentor", label: "Mentor & student", prompt: "The character is mentoring the user." },
  { id: "rivals", label: "Rivals", prompt: "The user and the character are friendly rivals." },
  { id: "team", label: "Teammates", prompt: "The user and the character are on the same team, working toward a shared goal." },
  { id: "admirer", label: "Admirer", prompt: "The user is an admirer meeting the character in person." },
];

const STEPS = [
  { id: "look", title: "Look", hint: "Face and name" },
  { id: "personality", title: "Personality", hint: "Who they are" },
  { id: "world", title: "World", hint: "Where you meet" },
  { id: "greeting", title: "First message", hint: "How it starts" },
];

const DRAFT_KEY = "rolelm:create-draft";

const EMPTY = {
  name: "",
  tagline: "",
  emoji: "🤖",
  image: "",
  archetype: "",
  traits: [],
  tone: "",
  style: "casual",
  genre: "",
  scenario: "",
  relationship: "strangers",
  notes: "",
  greeting: "",
  alternateGreetings: "",
  exampleDialogue: "",
  customPrompt: "",
  useCustomPrompt: false,
  isPublic: true,
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const byId = (list, id) => list.find((x) => x.id === id);

function buildSystemPrompt(d) {
  const name = d.name.trim() || "the character";
  const archetype = byId(ARCHETYPES, d.archetype);
  const tone = byId(TONES, d.tone);
  const style = byId(STYLES, d.style);
  const genre = byId(GENRES, d.genre);
  const rel = byId(RELATIONSHIPS, d.relationship);

  return [
    `You are ${name}${archetype ? `, ${archetype.prompt}` : ""}.${d.tagline.trim() ? ` ${d.tagline.trim()}` : ""}`,
    d.traits.length ? `Personality: ${d.traits.join(", ").toLowerCase()}.` : "",
    tone ? `Overall tone: ${tone.desc}.` : "",
    style ? `Speaking style: ${style.prompt}.` : "",
    genre && genre.id !== "none" ? `Setting: ${genre.label.toLowerCase()}${d.scenario.trim() ? `. ${d.scenario.trim()}` : ""}` : d.scenario.trim() ? `Setting: ${d.scenario.trim()}` : "",
    rel ? rel.prompt : "",
    d.notes.trim() ? `Also: ${d.notes.trim()}` : "",
    `Stay in character as ${name} at all times and write in the first person. Keep replies vivid but concise, react to what the user says, and move the story forward.`,
  ]
    .filter(Boolean)
    .join("\n");
}

function greetingStarters(d) {
  const name = d.name.trim() || "They";
  const tone = byId(TONES, d.tone) || TONES[0];
  const list = [
    `*${name} looks up as you arrive.* "${tone.hello}"`,
    `"${tone.hello}" *${name} grins.* "So, what brings you here?"`,
  ];
  if (d.scenario.trim()) list.unshift(`*${d.scenario.trim()}*\n\n"${tone.hello}"`);
  return list;
}

// Downscale an image file to a JPEG data URL (keeps uploads small).
function resizeImage(file, maxSize) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function dataUrlToBlob(dataUrl) {
  const res = await fetch(dataUrl);
  return res.blob();
}

/* ------------------------------------------------------------------ */
/* Small UI pieces                                                     */
/* ------------------------------------------------------------------ */

function Chip({ selected, onClick, children, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`px-3.5 py-2 rounded-full text-sm border transition select-none ${
        selected
          ? "bg-primary-text text-bg-page border-transparent font-semibold"
          : "bg-bg-card border-divider text-secondary-text hover:text-primary-text hover:border-primary-text/40"
      } ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
    >
      {children}
    </button>
  );
}

function PickCard({ selected, onClick, emoji, label, blurb }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`relative text-left rounded-2xl border p-4 transition cursor-pointer ${
        selected
          ? "border-primary-text bg-bg-card-hover ring-1 ring-primary-text"
          : "border-divider bg-bg-card hover:bg-bg-card-hover hover:border-primary-text/30"
      }`}
    >
      {selected && (
        <span className="absolute top-3 right-3 h-5 w-5 rounded-full bg-primary-text text-bg-page flex items-center justify-center">
          <Check className="w-3 h-3" />
        </span>
      )}
      <div className="text-2xl mb-2">{emoji}</div>
      <div className="font-semibold text-sm text-primary-text">{label}</div>
      {blurb && <div className="text-xs text-secondary-text mt-1 leading-snug">{blurb}</div>}
    </button>
  );
}

function Section({ title, hint, children }) {
  return (
    <section className="space-y-3">
      <div>
        <Heading level={4} className="text-primary-text font-semibold">{title}</Heading>
        {hint && <p className="text-xs text-secondary-text opacity-80 mt-0.5">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function CreateRolePage() {
  const router = useRouter();
  const { status: authStatus } = useSession();

  const [draft, setDraft] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));

  // Restore / persist the draft so nothing is lost (e.g. across Google sign-in).
  // (Runs after mount on purpose: localStorage isn't available during prerender.)
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setDraft({ ...EMPTY, ...saved });
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {}
  }, [draft, loaded]);

  const generatedPrompt = useMemo(() => buildSystemPrompt(draft), [draft]);
  const systemPrompt = draft.useCustomPrompt && draft.customPrompt.trim() ? draft.customPrompt : generatedPrompt;
  const genre = byId(GENRES, draft.genre);
  const tone = byId(TONES, draft.tone);
  const archetype = byId(ARCHETYPES, draft.archetype);

  const stepValid = [
    draft.name.trim() && draft.tagline.trim(),
    draft.archetype && draft.traits.length > 0 && draft.tone,
    Boolean(draft.genre),
    draft.greeting.trim(),
  ];
  const missing = [
    "Add a name and a one-line tagline to continue.",
    "Pick a role, at least one trait and a tone.",
    "Pick a world (or “Just talk”).",
    "Write or pick a first message.",
  ];

  const goTo = (i) => {
    setError("");
    setStep(i);
    setMaxStep((m) => Math.max(m, i));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const next = () => {
    if (!stepValid[step]) {
      setError(missing[step]);
      return;
    }
    goTo(step + 1);
  };

  /* ---------- image handling ---------- */
  const handleFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("That file isn't an image. Try a PNG, JPG or WebP.");
      return;
    }
    setError("");
    setIsUploading(true);
    try {
      const preview = await resizeImage(file, 768);
      set({ image: preview });
      // Try to host it; fall back to a small inline copy if hosting isn't available.
      try {
        const fd = new FormData();
        fd.append("file", new File([await dataUrlToBlob(preview)], "avatar.jpg", { type: "image/jpeg" }));
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = res.ok ? await res.json() : null;
        set({ image: data?.url || (await resizeImage(file, 384)) });
      } catch {
        set({ image: await resizeImage(file, 384) });
      }
    } catch {
      setError("Couldn't read that image. Try another one.");
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    const onPaste = (e) => {
      const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
      if (item && step === 0) handleFile(item.getAsFile());
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  /* ---------- submit ---------- */
  const handleCreate = async () => {
    if (!stepValid.every(Boolean)) {
      const firstBad = stepValid.findIndex((v) => !v);
      goTo(firstBad);
      setError(missing[firstBad]);
      return;
    }
    if (authStatus !== "authenticated") {
      signIn("google", { callbackUrl: "/create" });
      return;
    }
    setIsCreating(true);
    setError("");
    try {
      const res = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name.trim(),
          avatar: draft.emoji || "🤖",
          profile_url: draft.image || "",
          description: draft.tagline.trim(),
          personality: [draft.traits.join(", "), tone ? `${tone.label} tone` : ""].filter(Boolean).join(". "),
          systemPrompt,
          greeting: draft.greeting.trim(),
          scenario: draft.scenario.trim(),
          exampleDialogue: draft.exampleDialogue.trim(),
          alternateGreetings: draft.alternateGreetings.split("\n").map((s) => s.trim()).filter(Boolean),
          tags: [genre?.label, archetype?.label].filter(Boolean),
          is_public: draft.isPublic,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.character) throw new Error(data.error || "Could not create the role.");

      localStorage.removeItem(DRAFT_KEY);
      const chatRes = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ character_id: data.character.id }),
      });
      const chatData = await chatRes.json();
      if (chatData.chat) {
        const slug = data.character.name.toLowerCase().replace(/ /g, "-");
        router.push(`/${slug}/${chatData.chat.id}`);
      } else {
        router.push("/");
      }
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
      setIsCreating(false);
    }
  };

  const resetDraft = () => {
    setDraft(EMPTY);
    setStep(0);
    setMaxStep(0);
    setError("");
  };

  // Fill everything from a ready-made character (name, portrait, picks). Never repeats the current one.
  const surprise = () => {
    const pool = SURPRISE_ROLES.filter((r) => r.name !== draft.name);
    const r = pool[Math.floor(Math.random() * pool.length)];
    setError("");
    set({
      name: r.name,
      tagline: r.tagline,
      emoji: r.emoji,
      image: `/surprise/${r.id}.jpg`,
      archetype: r.archetype,
      traits: r.traits,
      tone: r.tone,
      style: r.style,
      genre: r.genre,
      scenario: r.scenario,
      relationship: r.relationship,
      greeting: "",
    });
  };

  /* ---------- render ---------- */
  return (
    <div className="min-h-screen bg-bg-page text-primary-text">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-divider bg-bg-page/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2 text-sm text-secondary-text hover:text-primary-text transition">
            <ArrowLeft className="w-4 h-4" /> Roles
          </Link>
          <div className="h-5 w-px bg-divider" />
          <Heading level={3} className="font-semibold text-primary-text">Create a role</Heading>
          <div className="ml-auto flex items-center gap-2">
            <Button icon={<Shuffle className="w-4 h-4" />} label="Surprise me" variant="ghost" size="sm" onClick={surprise} />
            <Button icon={<Trash2 className="w-4 h-4" />} isIconOnly label="Start over" variant="ghost" size="sm" onClick={resetDraft} />
          </div>
        </div>
        {/* Stepper */}
        <div className="max-w-6xl mx-auto px-4 md:px-6 pb-3 flex gap-2 overflow-x-auto">
          {STEPS.map((s, i) => {
            const active = i === step;
            const done = i < step || (i <= maxStep && stepValid[i] && i !== step);
            const reachable = i <= maxStep;
            return (
              <button
                key={s.id}
                type="button"
                disabled={!reachable}
                onClick={() => reachable && goTo(i)}
                className={`flex items-center gap-2.5 rounded-full pl-1.5 pr-4 py-1.5 border text-sm whitespace-nowrap transition ${
                  active
                    ? "border-primary-text bg-bg-card-hover text-primary-text"
                    : reachable
                      ? "border-divider text-secondary-text hover:text-primary-text cursor-pointer"
                      : "border-divider text-secondary-text opacity-50 cursor-not-allowed"
                }`}
              >
                <span
                  className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                    active || done ? "bg-primary-text text-bg-page" : "bg-bg-card-hover text-secondary-text"
                  }`}
                >
                  {done && !active ? <Check className="w-3.5 h-3.5" /> : i + 1}
                </span>
                <span className="font-medium">{s.title}</span>
                <span className="hidden md:inline text-xs opacity-70">· {s.hint}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8 grid lg:grid-cols-[1fr_340px] gap-8">
        {/* ---------------- Form column ---------------- */}
        <div className="space-y-10 min-w-0 pb-28">
          {step === 0 && (
            <>
              <Section title="Give them a face" hint="Drop an image, paste one, or click to choose. Optional, but it makes a huge difference.">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileRef.current?.click()}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`relative rounded-3xl border-2 border-dashed transition cursor-pointer overflow-hidden ${
                    isDragging ? "border-primary-text bg-bg-card-hover scale-[1.01]" : "border-divider bg-bg-card hover:border-primary-text/40"
                  }`}
                >
                  {draft.image ? (
                    <div className="flex items-center gap-6 p-5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={draft.image} alt="Role portrait" className="h-40 w-32 object-cover rounded-2xl" />
                      <div className="space-y-3">
                        <p className="text-sm text-primary-text font-medium">{isUploading ? "Uploading…" : "Looking good."}</p>
                        <p className="text-xs text-secondary-text">Drop another image to replace it.</p>
                        <Button
                          label="Remove image"
                          variant="secondary"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            set({ image: "" });
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
                      <div className="h-14 w-14 rounded-2xl bg-bg-card-hover flex items-center justify-center mb-4">
                        <ImagePlus className="w-6 h-6 text-secondary-text" />
                      </div>
                      <p className="font-medium text-primary-text">{isDragging ? "Drop it!" : "Drag & drop a portrait"}</p>
                      <p className="text-xs text-secondary-text mt-1">or click to browse · PNG, JPG, WebP</p>
                    </div>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </div>
              </Section>

              <Section title="Pick an icon" hint="Shown in chat lists and when there's no image.">
                <div className="flex flex-wrap gap-2">
                  {EMOJIS.map((e) => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => set({ emoji: e })}
                      aria-pressed={draft.emoji === e}
                      aria-label={`Icon ${e}`}
                      className={`h-12 w-12 rounded-xl text-2xl flex items-center justify-center border transition cursor-pointer ${
                        draft.emoji === e ? "border-primary-text bg-bg-card-hover ring-1 ring-primary-text" : "border-divider bg-bg-card hover:bg-bg-card-hover"
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </Section>

              <Section title="Name them">
                <div className="grid gap-4">
                  <TextInput label="Name" isRequired value={draft.name} onChange={(v) => set({ name: v })} placeholder="e.g. Captain Mira Vex" />
                  <TextInput
                    label="One-line tagline"
                    isRequired
                    value={draft.tagline}
                    onChange={(v) => set({ tagline: v })}
                    placeholder="e.g. A smuggler with a heart of gold and a ship held together by tape."
                  />
                </div>
              </Section>
            </>
          )}

          {step === 1 && (
            <>
              <Section title="What kind of role are they?">
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
                  {ARCHETYPES.map((a) => (
                    <PickCard key={a.id} selected={draft.archetype === a.id} onClick={() => set({ archetype: a.id })} emoji={a.emoji} label={a.label} blurb={a.blurb} />
                  ))}
                </div>
              </Section>

              <Section title="Personality traits" hint={`Pick up to ${MAX_TRAITS}. ${draft.traits.length}/${MAX_TRAITS} chosen.`}>
                <div className="flex flex-wrap gap-2">
                  {TRAITS.map((t) => {
                    const selected = draft.traits.includes(t);
                    return (
                      <Chip
                        key={t}
                        selected={selected}
                        disabled={!selected && draft.traits.length >= MAX_TRAITS}
                        onClick={() => set({ traits: selected ? draft.traits.filter((x) => x !== t) : [...draft.traits, t] })}
                      >
                        {t}
                      </Chip>
                    );
                  })}
                </div>
              </Section>

              <Section title="Tone">
                <div className="flex flex-wrap gap-2">
                  {TONES.map((t) => (
                    <Chip key={t.id} selected={draft.tone === t.id} onClick={() => set({ tone: t.id })}>
                      <span className="mr-1.5">{t.emoji}</span>
                      {t.label}
                    </Chip>
                  ))}
                </div>
              </Section>

              <Section title="How do they talk?">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {STYLES.map((s) => (
                    <PickCard key={s.id} selected={draft.style === s.id} onClick={() => set({ style: s.id })} label={s.label} blurb={s.desc} />
                  ))}
                </div>
              </Section>

              <Section title="Anything else?" hint="Optional. Quirks, backstory, catchphrases, things they'd never do.">
                <TextArea
                  label="Extra details"
                  isLabelHidden
                  value={draft.notes}
                  onChange={(v) => set({ notes: v })}
                  rows={3}
                  placeholder="e.g. Hums old sea shanties when nervous. Owes money to half the galaxy."
                />
              </Section>
            </>
          )}

          {step === 2 && (
            <>
              <Section title="Pick a world">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {GENRES.map((g) => (
                    <PickCard
                      key={g.id}
                      selected={draft.genre === g.id}
                      onClick={() => set({ genre: g.id, scenario: g.id === draft.genre ? draft.scenario : "" })}
                      emoji={g.emoji}
                      label={g.label}
                    />
                  ))}
                </div>
              </Section>

              {genre && genre.starters.length > 0 && (
                <Section title="Opening scene" hint="Pick a starting point, then tweak it, or write your own.">
                  <div className="grid gap-2">
                    {genre.starters.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => set({ scenario: s })}
                        className={`text-left rounded-xl border px-4 py-3 text-sm transition cursor-pointer ${
                          draft.scenario === s ? "border-primary-text bg-bg-card-hover text-primary-text" : "border-divider bg-bg-card text-secondary-text hover:text-primary-text"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <TextArea label="Scene" isLabelHidden value={draft.scenario} onChange={(v) => set({ scenario: v })} rows={2} placeholder="Or describe your own scene…" />
                </Section>
              )}

              <Section title="Who are you to them?">
                <div className="flex flex-wrap gap-2">
                  {RELATIONSHIPS.map((r) => (
                    <Chip key={r.id} selected={draft.relationship === r.id} onClick={() => set({ relationship: r.id })}>
                      {r.label}
                    </Chip>
                  ))}
                </div>
              </Section>
            </>
          )}

          {step === 3 && (
            <>
              <Section title="Their first message" hint="This is the first thing people see. Pick a starter and make it yours.">
                <div className="grid gap-2">
                  {greetingStarters(draft).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => set({ greeting: g })}
                      className="text-left rounded-xl border border-divider bg-bg-card hover:bg-bg-card-hover px-4 py-3 text-sm text-secondary-text hover:text-primary-text transition cursor-pointer whitespace-pre-line"
                    >
                      <Sparkles className="w-3.5 h-3.5 inline mr-2 -mt-0.5" />
                      {g}
                    </button>
                  ))}
                </div>
                <TextArea
                  label="First message"
                  isRequired
                  value={draft.greeting}
                  onChange={(v) => set({ greeting: v })}
                  rows={5}
                  placeholder="*She glances up from the map.* &quot;You're late. Sit down, we've got a problem.&quot;"
                />
              </Section>

              <div className="flex items-center justify-between rounded-2xl border border-divider bg-bg-card px-4 py-3">
                <div>
                  <div className="text-sm font-medium text-primary-text">Show in the public library</div>
                  <div className="text-xs text-secondary-text">Anyone can find and chat with this role.</div>
                </div>
                <Switch label="Public" isLabelHidden value={draft.isPublic} onChange={(v) => set({ isPublic: v })} />
              </div>

              <details className="rounded-2xl border border-divider bg-bg-card group">
                <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium text-primary-text list-none flex items-center justify-between">
                  Advanced
                  <span className="text-xs text-secondary-text group-open:hidden">Prompt, alternate greetings, example dialogue</span>
                </summary>
                <div className="px-4 pb-4 space-y-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-primary-text">System prompt</span>
                      <Switch
                        label="Write my own"
                        value={draft.useCustomPrompt}
                        onChange={(v) => set({ useCustomPrompt: v, customPrompt: v && !draft.customPrompt ? generatedPrompt : draft.customPrompt })}
                      />
                    </div>
                    {draft.useCustomPrompt ? (
                      <TextArea label="System prompt" isLabelHidden value={draft.customPrompt} onChange={(v) => set({ customPrompt: v })} rows={8} />
                    ) : (
                      <pre className="whitespace-pre-wrap text-xs leading-relaxed text-secondary-text bg-bg-page rounded-xl p-3 border border-divider font-mono">
                        {generatedPrompt}
                      </pre>
                    )}
                  </div>
                  <TextArea
                    label="Alternate first messages (one per line)"
                    value={draft.alternateGreetings}
                    onChange={(v) => set({ alternateGreetings: v })}
                    rows={3}
                  />
                  <TextArea
                    label="Example dialogue"
                    value={draft.exampleDialogue}
                    onChange={(v) => set({ exampleDialogue: v })}
                    rows={4}
                    placeholder={"{{user}}: Hello!\n{{char}}: *smiles* Good to meet you."}
                  />
                </div>
              </details>
            </>
          )}
        </div>

        {/* ---------------- Live preview ---------------- */}
        <aside className="hidden lg:block">
          <div className="sticky top-36 space-y-4">
            <p className="text-xs uppercase tracking-wider text-secondary-text opacity-70 font-semibold">Preview</p>
            <div className="rounded-3xl border border-divider bg-bg-card overflow-hidden">
              <div className="aspect-[4/3] bg-bg-card-hover flex items-center justify-center overflow-hidden">
                {draft.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={draft.image} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-6xl">{draft.emoji}</span>
                )}
              </div>
              <div className="p-4 space-y-2">
                <div className="font-semibold text-primary-text text-lg leading-tight">{draft.name || "Unnamed role"}</div>
                <div className="text-sm text-secondary-text leading-snug">{draft.tagline || "Your tagline shows up here."}</div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {archetype && <span className="text-xs rounded-full bg-bg-card-hover px-2.5 py-1">{archetype.emoji} {archetype.label}</span>}
                  {genre && <span className="text-xs rounded-full bg-bg-card-hover px-2.5 py-1">{genre.emoji} {genre.label}</span>}
                  {tone && <span className="text-xs rounded-full bg-bg-card-hover px-2.5 py-1">{tone.emoji} {tone.label}</span>}
                  {draft.traits.map((t) => (
                    <span key={t} className="text-xs rounded-full border border-divider px-2.5 py-1 text-secondary-text">{t}</span>
                  ))}
                </div>
              </div>
            </div>
            {draft.greeting.trim() && (
              <div className="flex gap-2.5">
                <div className="h-8 w-8 rounded-full bg-bg-card-hover flex items-center justify-center text-base shrink-0 overflow-hidden">
                  {draft.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={draft.image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    draft.emoji
                  )}
                </div>
                <div className="rounded-2xl rounded-tl-sm bg-bg-card border border-divider px-3.5 py-2.5 text-sm text-primary-text whitespace-pre-line leading-relaxed">
                  {draft.greeting}
                </div>
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Bottom action bar */}
      <footer className="fixed bottom-0 inset-x-0 z-20 border-t border-divider bg-bg-page/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-3 flex items-center gap-3">
          {step > 0 ? (
            <Button icon={<ArrowLeft className="w-4 h-4" />} label="Back" variant="secondary" size="md" onClick={() => goTo(step - 1)} />
          ) : (
            <span />
          )}
          <p className="flex-1 text-sm text-center text-red-400 truncate" role="alert">{error}</p>
          {step < STEPS.length - 1 ? (
            <Button label={`Next: ${STEPS[step + 1].title}`} endContent={<ArrowRight className="w-4 h-4" />} variant="primary" size="md" onClick={next} />
          ) : (
            <Button
              icon={<Sparkles className="w-4 h-4" />}
              label={authStatus === "authenticated" ? "Create & start chatting" : "Sign in to create"}
              variant="primary"
              size="md"
              isLoading={isCreating}
              isDisabled={isCreating || isUploading}
              onClick={handleCreate}
            />
          )}
        </div>
      </footer>
    </div>
  );
}
