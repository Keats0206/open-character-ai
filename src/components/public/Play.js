"use client";
import { track } from "@/components/public/Traffic";
import { useState, useEffect, useRef } from "react";
import { useSession, signIn } from "next-auth/react";
import { scenes, preview } from "@/lib/story";
import { chatSlug } from "@/components/StartChatButton";

export default function Play({ slug, tool, cast }) {
  const [story, set] = useState({
    slug: slug || scenes[0].slug,
    choice: tool ? 0 : null,
    tool,
    detail: "",
  });
  const scene = scenes.find((s) => s.slug === story.slug);
  const c = cast[scene.character];
  const [error, fail] = useState(false),
    [busy, lock] = useState(false);
  const { status } = useSession();
  const once = useRef(false);
  async function start(data) {
    lock(true);
    fail(false);
    try {
      if (status !== "authenticated") {
        sessionStorage.setItem("pending-story", JSON.stringify(data));
        await signIn("google", {
          callbackUrl: location.origin + location.pathname + "?continue=1",
        });
        return;
      }
      const actor = cast[scenes.find((s) => s.slug === data.slug).character];
      const res = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          character_id: "seo-" + actor.slug,
          story: data,
        }),
      });
      if (!res.ok) throw Error();
      const { chat } = await res.json();
      sessionStorage.removeItem("pending-story");
      location.assign("/" + chatSlug(actor.name) + "/" + chat.id);
    } catch {
      fail(true);
      lock(false);
    }
  }
  useEffect(() => {
    if (
      status !== "authenticated" ||
      once.current ||
      !location.search.includes("continue=1")
    )
      return;
    const data = JSON.parse(sessionStorage.getItem("pending-story") || "null");
    if (data && data.tool === tool && (!slug || slug === data.slug)) {
      once.current = true;
      track("signed_in");
      set(data);
      start(data);
    }
  }, [status]);
  const btn =
    "rounded-xl border border-divider px-4 py-3 text-left hover:border-primary cursor-pointer";
  return (
    <section className="space-y-5 rounded-3xl bg-bg-card p-6 border border-divider">
      {tool && (
        <>
          <button
            className={btn}
            onClick={() =>
              set({
                ...story,
                slug: scenes[(scenes.indexOf(scene) + 1) % scenes.length].slug,
                choice: Math.floor(Math.random() * 3),
              })
            }
          >
            Generate another
          </button>
          <label className="block">
            Add a detail
            <input
              className={"block w-full mt-2 " + btn}
              maxLength={240}
              value={story.detail}
              placeholder="A promise, a name, a secret…"
              onChange={(e) => set({ ...story, detail: e.target.value })}
            />
          </label>
          <p>{preview(scene, story.choice, tool, story.detail)}</p>
        </>
      )}
      <a
        className="flex items-center gap-3 text-primary font-bold"
        href={"/characters/" + c.slug}
      >
        {c.portrait ? (
          <img
            className="w-14 h-14 rounded-full object-cover"
            src={c.portrait}
            alt=""
          />
        ) : (
          c.emoji
        )}
        {c.name}
      </a>
      <p className="text-xl">{scene.opening}</p>
      <div className="grid gap-2">
        {scene.choices.map((b, i) => (
          <button
            key={i}
            aria-pressed={i === story.choice}
            className={
              btn + (story.choice === i ? " bg-primary text-on-primary" : "")
            }
            onClick={() => {
              track("choice");
              set({ ...story, choice: i });
            }}
          >
            {b.action}
          </button>
        ))}
      </div>
      {story.choice !== null && (
        <>
          <p aria-live="polite">{scene.choices[story.choice].reply}</p>
          <button
            disabled={busy || status === "loading"}
            onClick={() => start(story)}
            className="rounded-xl bg-primary text-on-primary font-bold px-5 py-3 cursor-pointer"
          >
            {busy
              ? "Opening…"
              : status === "authenticated"
              ? "Continue in chat"
              : "Sign in to continue"}
          </button>
        </>
      )}
      {error && <p role="alert">Couldn’t start the story. Please try again.</p>}
      <small className="block text-secondary-text">
        Scripted preview · AI conversation begins after sign-in
      </small>
    </section>
  );
}
