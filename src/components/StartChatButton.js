"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession, signIn } from "next-auth/react";
import { Loader2, MessageCircle } from "lucide-react";

export const chatSlug = (name) => name.toLowerCase().replace(/ /g, "-");

// Opens (or resumes) a chat with a character. Logged-out visitors sign in first and come back here.
export async function startChat({ characterId, characterName, router }) {
  const res = await fetch("/api/chats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ character_id: characterId }),
  });
  const data = await res.json();
  if (data.chat) router.push(`/${chatSlug(characterName)}/${data.chat.id}`);
  return data;
}

export default function StartChatButton({ characterId, characterName, label, className = "" }) {
  const router = useRouter();
  const { status } = useSession();
  const [busy, setBusy] = useState(false);

  const onClick = async () => {
    if (status !== "authenticated") {
      signIn("google", { callbackUrl: window.location.href });
      return;
    }
    setBusy(true);
    try {
      await startChat({ characterId, characterName, router });
    } catch (err) {
      console.error("Failed to start chat", err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={`inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-on-primary shadow-lg transition hover:opacity-90 disabled:opacity-60 cursor-pointer ${className}`}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}
      {label || `Chat with ${characterName}`}
    </button>
  );
}
