"use client";

import {track} from "@/components/public/Traffic";
import { Button } from "@astryxdesign/core/Button";
import { ButtonGroup } from "@astryxdesign/core/ButtonGroup";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Heading } from "@astryxdesign/core/Heading";
import { Selector } from "@astryxdesign/core/Selector";
import { Slider } from "@astryxdesign/core/Slider";
import { Switch } from "@astryxdesign/core/Switch";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";

import { useState, useEffect, useRef, use, Fragment } from "react";
import { gravityContext } from "@gravity-ai/api";
import SponsoredCard from "@/components/SponsoredCard";
import { HOSTED_MODEL_NAME, isHostedModel } from "@/lib/models";
import ChatNotice, { AdsSwitch, readNotice, saveAds, saveNotice } from "@/components/ChatNotice";
import { useRouter } from "next/navigation";
import { useSession, signIn, signOut } from "next-auth/react";
import { CREDITS_ENABLED } from "@/lib/flags";
import Link from "next/link";
import {
  Sparkles,
  Send,
  Sliders,
  Image as ImageIcon,
  Cpu,
  LogOut,
  Loader2,
  ArrowLeft,
  Plus,
  History,
  LogIn,
  Flame,
  X,
  Menu,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Trash2,
  RotateCcw,
  FastForward,
  Eye,
  BookOpen,
  Download,
  Check,
} from "lucide-react";

// Markdown renderer for roleplay dialogue and thoughts
function renderMarkdown(text) {
  if (!text) return null;
  const blocks = text.split(/\n\n+/);
  return blocks.map((block, blockIdx) => {
    const trimmed = block.trim();
    if (trimmed === "---") {
      return <hr key={blockIdx} className="my-4 border-t border-divider" />;
    }
    if (trimmed.startsWith("```") && trimmed.endsWith("```")) {
      const codeLines = trimmed.slice(3, -3).trim().split("\n");
      const firstLine = codeLines[0];
      const isLang =
        firstLine && !firstLine.includes(" ") && firstLine.length < 15;
      const code = (isLang ? codeLines.slice(1) : codeLines).join("\n");
      return (
        <pre
          key={blockIdx}
          className="my-3 p-4 bg-bg-page rounded border border-divider overflow-x-auto font-mono text-xs text-blue-300"
        >
          <code>{code}</code>
        </pre>
      );
    }
    if (
      trimmed
        .split("\n")
        .every(
          (line) =>
            line.trim().startsWith("* ") || line.trim().startsWith("- "),
        )
    ) {
      return (
        <ul
          key={blockIdx}
          className="list-disc pl-5 my-3 space-y-1.5 text-secondary-text"
        >
          {trimmed.split("\n").map((line, lineIdx) => {
            const content = line.replace(/^[\*\-]\s+/, "");
            return <li key={lineIdx}>{parseInlineMarkdown(content)}</li>;
          })}
        </ul>
      );
    }
    if (trimmed.split("\n").every((line) => /^\d+\.\s+/.test(line.trim()))) {
      return (
        <ol
          key={blockIdx}
          className="list-decimal pl-5 my-3 space-y-1.5 text-secondary-text"
        >
          {trimmed.split("\n").map((line, lineIdx) => {
            const content = line.replace(/^\d+\.\s+/, "");
            return <li key={lineIdx}>{parseInlineMarkdown(content)}</li>;
          })}
        </ol>
      );
    }
    if (trimmed.startsWith("### ")) {
      return (
        <Heading level={4}
          key={blockIdx}
          className="text-sm font-black uppercase tracking-wider text-primary mt-4 mb-2"
        >
          {parseInlineMarkdown(trimmed.slice(4))}
        </Heading>
      );
    }
    if (trimmed.startsWith("## ")) {
      return (
        <Heading level={3}
          key={blockIdx}
          className="text-base font-black text-primary-text mt-4 mb-2"
        >
          {parseInlineMarkdown(trimmed.slice(3))}
        </Heading>
      );
    }
    if (trimmed.startsWith("# ")) {
      return (
        <Heading level={2}
          key={blockIdx}
          className="text-lg font-black text-primary-text mt-4 mb-2"
        >
          {parseInlineMarkdown(trimmed.slice(2))}
        </Heading>
      );
    }
    if (trimmed.startsWith("> ")) {
      return (
        <blockquote
          key={blockIdx}
          className="border-l-2 border-blue-500 pl-4 py-1 my-3 text-secondary-text italic text-sm"
        >
          {parseInlineMarkdown(trimmed.slice(2))}
        </blockquote>
      );
    }
    return (
      <p key={blockIdx} className="leading-relaxed">
        {parseInlineMarkdown(trimmed)}
      </p>
    );
  });
}

function parseInlineMarkdown(text) {
  if (!text) return "";
  const parts = [];
  let remaining = text;
  let keyIdx = 0;

  while (remaining.length > 0) {
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/);
    const italicMatch = remaining.match(/\*(.+?)\*/);
    const codeMatch = remaining.match(/`([^`]+)`/);

    const matches = [
      boldMatch ? { type: "bold", match: boldMatch, index: boldMatch.index } : null,
      italicMatch ? { type: "italic", match: italicMatch, index: italicMatch.index } : null,
      codeMatch ? { type: "code", match: codeMatch, index: codeMatch.index } : null,
    ]
      .filter(Boolean)
      .sort((a, b) => a.index - b.index);

    if (matches.length === 0) {
      parts.push(remaining);
      break;
    }

    const first = matches[0];
    if (first.index > 0) {
      parts.push(remaining.substring(0, first.index));
    }

    if (first.type === "bold") {
      parts.push(
        <strong key={keyIdx++} className="font-bold text-primary-text">
          {first.match[1]}
        </strong>,
      );
    } else if (first.type === "italic") {
      // Roleplay asterisk thoughts / stage directions styling
      parts.push(
        <em key={keyIdx++} className="italic text-secondary-text font-serif">
          {first.match[1]}
        </em>,
      );
    } else if (first.type === "code") {
      parts.push(
        <code
          key={keyIdx++}
          className="px-1.5 py-0.5 bg-bg-card border border-divider rounded font-mono text-xs text-blue-300"
        >
          {first.match[1]}
        </code>,
      );
    }

    remaining = remaining.substring(first.index + first.match[0].length);
  }

  return parts;
}

const CREDIT_MAX_TOKENS = 1024;
const LENGTH_PRESETS = [
  { label: "Short", value: 300 },
  { label: "Medium", value: 600 },
  { label: "Long", value: 1000 },
];
const CREATIVITY_PRESETS = [
  { label: "Focused", value: 0.7 },
  { label: "Balanced", value: 1.0 },
  { label: "Wild", value: 1.3 },
];

function PresetPicker({ title, options, value, onChange }) {
  return (
    <div>
      <span className="block text-xs font-semibold text-primary-text mb-2">{title}</span>
      <ButtonGroup label={title} size="sm">
        {options.map((o) => (
          <Button
            key={o.label}
            label={o.label}
            variant={Number(value) === o.value ? "primary" : "secondary"}
            onClick={() => onChange(o.value)}
          />
        ))}
      </ButtonGroup>
    </div>
  );
}

export default function ChatSpace({ params }) {
  const resolvedParams = use(params);
  const chatId = resolvedParams.id;
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();

  // Core state
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [adsAvailable, setAdsAvailable] = useState(false);
  const [adsOn, setAdsOn] = useState(true);
  const [noticeAccepted, setNoticeAccepted] = useState(false);
  const [showNotice, setShowNotice] = useState(false);
  const allowAds = adsAvailable && adsOn && noticeAccepted;
  const [sponsoredAds, setSponsoredAds] = useState({}); // assistantMessageId -> Gravity ad
  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  // Reply text arriving live: { targetId: messageId being replaced, or null for a new bubble, text }
  const [streaming, setStreaming] = useState(null);
  const [sidebarChats, setSidebarChats] = useState([]);

  // Advanced parameters state
  const [showConfig, setShowConfig] = useState(false);
  const [model, setModel] = useState("google/gemini-2.5-flash");
  const [temperature, setTemperature] = useState(1.0);
  const [maxTokens, setMaxTokens] = useState(600);
  const [reasoning, setReasoning] = useState(false);

  // Vision attachments state
  const [attachedImage, setAttachedImage] = useState(null);
  const [attachedImages, setAttachedImages] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [galleryImages, setGalleryImages] = useState([]);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);

  // Roleplay Story Controls State
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingText, setEditingText] = useState("");
  const [swipeLoading, setSwipeLoading] = useState({}); // { [messageId]: 'prev' | 'next' | 'generate' }
  const [actionLoading, setActionLoading] = useState(null); // 'regenerate' | 'continue'

  // Context Inspector State
  const [showPromptInspector, setShowPromptInspector] = useState(false);
  const [promptPreviewData, setPromptPreviewData] = useState(null);
  const [loadingPromptPreview, setLoadingPromptPreview] = useState(false);

  // Story Memory State
  const [showMemoryModal, setShowMemoryModal] = useState(false);
  const [storyMemory, setStoryMemory] = useState({ summary: "", pinnedFacts: [] });
  const [newFactInput, setNewFactInput] = useState("");
  const [savingMemory, setSavingMemory] = useState(false);

  const [repliesLeft, setRepliesLeft] = useState(null); // null until loaded
  const usesPersonalKey = Boolean(session?.user?.isApiKeyUser);
  const outOfReplies = !usesPersonalKey && repliesLeft === 0;

  const updateReplies = (left) => {
    setRepliesLeft(left);
    if (left === 0) track("daily_limit");
  };

  const changeAds = (on) => {
    setAdsOn(on);
    saveAds(on);
  };

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const fetchSidebarChats = async () => {
    try {
      const res = await fetch("/api/chats");
      const data = await res.json();
      if (data.chats) {
        setSidebarChats(data.chats);
      }
    } catch (err) {
      console.error("Failed to load active chats", err);
    }
  };

  const handleStartNewChat = async () => {
    if (!activeChat?.characterId) return;
    try {
      const res = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          character_id: activeChat.characterId,
          forceNew: true,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.chat) {
          fetchSidebarChats();
          router.push(`/${resolvedParams.character_name}/${data.chat.id}`);
        }
      }
    } catch (err) {
      console.error("Failed starting new chat", err);
    }
  };

  useEffect(() => {
    let isMounted = true;
    if (authStatus === "authenticated") {
      fetch("/api/chats")
        .then((r) => r.json())
        .then((data) => {
          if (isMounted && data.chats) {
            setSidebarChats(data.chats);
          }
        })
        .catch(console.error);

      fetch(`/api/chats/${chatId}/messages`)
        .then((r) => r.json())
        .then((data) => {
          if (!isMounted) return;
          if (data.messages) setMessages(data.messages);
          if (data.repliesLeft !== undefined) setRepliesLeft(data.repliesLeft);
          setAdsAvailable(Boolean(data.adsAvailable));
          const notice = readNotice();
          setAdsOn(notice.ads);
          setNoticeAccepted(notice.accepted);
          if (data.chat) {
            setActiveChat(data.chat);
            if (data.chat.settings) {
              if (data.chat.settings.model && !isHostedModel(data.chat.settings.model)) setModel(data.chat.settings.model);
              if (data.chat.settings.temperature !== undefined) setTemperature(data.chat.settings.temperature);
              if (data.chat.settings.maxTokens !== undefined) setMaxTokens(data.chat.settings.maxTokens);
              if (data.chat.settings.reasoning !== undefined) setReasoning(data.chat.settings.reasoning);
            }
          }
        })
        .catch(console.error);
    }
    return () => {
      isMounted = false;
    };
  }, [authStatus, chatId]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, isTyping, sponsoredAds]);

  // POSTs a generation request and reads the NDJSON event stream, showing text as it arrives.
  // Resolves with the final "done" event; throws (with .status) on failure.
  const streamReply = async (payload, { targetId = null } = {}) => {
    const res = await fetch(`/api/chats/${chatId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, model, temperature, maxTokens, reasoning }),
    });
    if (!res.ok || !res.body) {
      let message;
      try { message = (await res.json()).error; } catch {}
      throw Object.assign(new Error(message || "Generation failed"), { status: res.status });
    }
    setStreaming({ targetId, text: "" });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalEvent = null;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (!line) continue;
        const event = JSON.parse(line);
        if (event.type === "delta") {
          setStreaming((prev) => (prev ? { ...prev, text: prev.text + event.text } : prev));
        } else if (event.type === "done") {
          finalEvent = event;
        } else if (event.type === "error") {
          throw Object.assign(new Error(event.error || "Generation failed"), { status: event.status });
        }
      }
    }
    if (!finalEvent) throw new Error("The reply was interrupted. You were not charged for it.");
    return finalEvent;
  };

  // Normal Send Flow
  const handleSendMessage = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (outOfReplies || (!inputMessage.trim() && attachedImages.length === 0) || isTyping) return;
    if (!noticeAccepted && !readNotice().accepted) {
      setShowNotice(true);
      return;
    }

    const userText = inputMessage;
    const userImg = attachedImages[0] || null;

    setInputMessage("");
    setAttachedImage(null);
    setAttachedImages([]);
    setIsTyping(true);

    const textarea = document.querySelector("textarea[placeholder*='Speak']");
    if (textarea) textarea.style.height = "56px";

    const tempUserMsg = {
      id: "temp_user_" + Math.random().toString(36).substring(2, 9),
      role: "user",
      content: userText,
      imageUrl: userImg,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const data = await streamReply({
        action: "generate",
          content: userText,
          imageUrl: userImg,
          // Wide screens use the right column (Tailwind xl); others show the ad below the reply.
          ad_placement: !showConfig && window.matchMedia("(min-width: 1280px)").matches ? "right_page" : "below_response",
          allowAds, gravity_context: allowAds && session?.user?.id
            ? gravityContext({ sessionId: chatId, user: { userId: session.user.id } })
            : undefined,
      }, { targetId: null });
      if (data.assistantMessage) {
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempUserMsg.id),
          data.userMessage,
          data.assistantMessage,
        ]);
        if (data.repliesLeft !== undefined) {
          updateReplies(data.repliesLeft);
        }
        try { if (!sessionStorage.getItem("rolelmFirstReply")) {
          track("first_reply");
          sessionStorage.setItem("rolelmFirstReply","1");
        }} catch {}
        if (data.sponsored) {
          // Keep only the newest ad, so two are never on screen together.
          setSponsoredAds({ [data.assistantMessage.id]: data.sponsored });
        }
      }
    } catch (err) {
      if (err.status === 402) {
        updateReplies(0);
        setInputMessage(userText);
        if (userImg) setAttachedImages([userImg]);
        setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
        return;
      }
      console.error("Post generation error", err);
      alert(err.message || "Something went wrong. You were not charged for this reply.");
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
    } finally {
      setIsTyping(false);
      setStreaming(null);
    }
  };

  // Swiping: Switch to a different alternative response
  const handleSelectSwipe = async (messageId, targetIndex, direction = "next") => {
    if (swipeLoading[messageId]) return;

    // Set directional loading indicator on the arrow button
    setSwipeLoading((prev) => ({ ...prev, [messageId]: direction }));

    // Optimistically update the message content & selected flag immediately
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId || !m.swipes) return m;
        const targetSwipe = m.swipes.find((s) => s.index === targetIndex);
        if (!targetSwipe) return m;
        return {
          ...m,
          content: targetSwipe.content,
          swipes: m.swipes.map((s) => ({
            ...s,
            selected: s.index === targetIndex,
          })),
        };
      })
    );

    try {
      const res = await fetch(`/api/chats/${chatId}/messages/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedSwipeIndex: targetIndex }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.message) {
          setMessages((prev) =>
            prev.map((m) => (m.id === messageId ? data.message : m)),
          );
        }
      }
    } catch (err) {
      console.error("Failed selecting swipe", err);
    } finally {
      setSwipeLoading((prev) => {
        const next = { ...prev };
        delete next[messageId];
        return next;
      });
    }
  };

  // Swiping: Generate a new alternative reply for an assistant turn
  const handleGenerateSwipe = async (targetMessageId) => {
    if (outOfReplies || isTyping || swipeLoading[targetMessageId]) return;
    setIsTyping(true);
    setSwipeLoading((prev) => ({ ...prev, [targetMessageId]: "generate" }));
    try {
      const data = await streamReply({
        action: "swipe",
          targetMessageId,
      }, { targetId: targetMessageId });
      if (data.assistantMessage) {
        setMessages((prev) =>
          prev.map((m) => (m.id === targetMessageId ? data.assistantMessage : m)),
        );
        if (data.repliesLeft !== undefined) {
          updateReplies(data.repliesLeft);
        }
      }
    } catch (err) {
      if (err.status === 402) {
        updateReplies(0);
        return;
      }
      alert(err.message || "Failed generating swipe");
    } finally {
      setIsTyping(false);
      setStreaming(null);
      setSwipeLoading((prev) => {
        const next = { ...prev };
        delete next[targetMessageId];
        return next;
      });
    }
  };

  // Regenerate: Retries the last assistant response
  const handleRegenerate = async () => {
    if (outOfReplies || isTyping) return;
    setIsTyping(true);
    setActionLoading("regenerate");
    try {
      const data = await streamReply({
        action: "regenerate",
      }, { targetId: [...messages].reverse().find((m) => m.role === "assistant")?.id ?? null });
      if (data.assistantMessage) {
        setMessages((prev) => {
          const lastIdx = [...prev].reverse().findIndex((m) => m.role === "assistant");
          if (lastIdx === -1) return [...prev, data.assistantMessage];
          const actualIdx = prev.length - 1 - lastIdx;
          const copy = [...prev];
          copy[actualIdx] = data.assistantMessage;
          return copy;
        });
        if (data.repliesLeft !== undefined) {
          updateReplies(data.repliesLeft);
        }
      }
    } catch (err) {
      if (err.status === 402) {
        updateReplies(0);
        return;
      }
      alert(err.message || "Failed to regenerate");
    } finally {
      setIsTyping(false);
      setStreaming(null);
      setActionLoading(null);
    }
  };

  // Continue: Instructs the AI to continue its prose
  const handleContinue = async () => {
    if (outOfReplies || isTyping) return;
    setIsTyping(true);
    setActionLoading("continue");
    try {
      const data = await streamReply({
        action: "continue",
      }, { targetId: null });
      if (data.assistantMessage) {
        setMessages((prev) => [...prev, data.assistantMessage]);
        if (data.repliesLeft !== undefined) {
          updateReplies(data.repliesLeft);
        }
      }
    } catch (err) {
      if (err.status === 402) {
        updateReplies(0);
        return;
      }
      alert(err.message || "Failed to continue story");
    } finally {
      setIsTyping(false);
      setStreaming(null);
      setActionLoading(null);
    }
  };

  // Save Inline Message Edit
  const handleSaveEdit = async (messageId, newContent) => {
    try {
      const res = await fetch(`/api/chats/${chatId}/messages/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newContent }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.message) {
          setMessages((prev) =>
            prev.map((m) => (m.id === messageId ? data.message : m)),
          );
          setEditingMessageId(null);
        }
      }
    } catch (err) {
      alert("Failed saving edited turn");
    }
  };

  // Delete message turn
  const handleDeleteMessage = async (messageId) => {
    if (!confirm("Are you sure you want to delete this message?")) return;
    try {
      const res = await fetch(`/api/chats/${chatId}/messages/${messageId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
      }
    } catch (err) {
      alert("Failed to delete message");
    }
  };

  // Prompt Context Inspector
  const handleInspectPrompt = async () => {
    setLoadingPromptPreview(true);
    setShowPromptInspector(true);
    try {
      const res = await fetch(`/api/chats/${chatId}/prompt-preview`);
      const data = await res.json();
      setPromptPreviewData(data);
    } catch (err) {
      console.error("Failed loading prompt preview", err);
    } finally {
      setLoadingPromptPreview(false);
    }
  };

  // Story Memory Management
  const fetchStoryMemory = async () => {
    try {
      const res = await fetch(`/api/chats/${chatId}/memory`);
      const data = await res.json();
      setStoryMemory({
        summary: data.summary || "",
        pinnedFacts: data.pinnedFacts || [],
      });
    } catch (err) {
      console.error("Failed loading memory", err);
    }
  };

  const handleAddFact = async () => {
    if (!newFactInput.trim()) return;
    setSavingMemory(true);
    try {
      const res = await fetch(`/api/chats/${chatId}/memory`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newFact: newFactInput.trim(),
          summary: storyMemory.summary,
        }),
      });
      const data = await res.json();
      setStoryMemory({
        summary: data.summary,
        pinnedFacts: data.pinnedFacts || [],
      });
      setNewFactInput("");
    } catch (err) {
      alert("Failed adding fact");
    } finally {
      setSavingMemory(false);
    }
  };

  const handleRemoveFact = async (index) => {
    setSavingMemory(true);
    try {
      const res = await fetch(`/api/chats/${chatId}/memory`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          removeFactIndex: index,
          summary: storyMemory.summary,
        }),
      });
      const data = await res.json();
      setStoryMemory({
        summary: data.summary,
        pinnedFacts: data.pinnedFacts || [],
      });
    } catch (err) {
      alert("Failed removing fact");
    } finally {
      setSavingMemory(false);
    }
  };

  const handleSaveSummary = async () => {
    setSavingMemory(true);
    try {
      await fetch(`/api/chats/${chatId}/memory`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ summary: storyMemory.summary }),
      });
      alert("Story summary saved!");
    } catch (err) {
      alert("Failed saving summary");
    } finally {
      setSavingMemory(false);
    }
  };

  // Export Chat
  const handleExportChat = (format = "markdown") => {
    window.open(`/api/chats/${chatId}/export?format=${format}`, "_blank");
  };

  // Media upload proxy
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Proxy upload failed");

      const data = await res.json();
      if (data.url) {
        setAttachedImage(data.url);
        setAttachedImages((prev) => [...prev, data.url]);
        if (showGallery) fetchGalleryImages();
      }
    } catch (err) {
      alert("Vision upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const toggleGallery = async () => {
    const nextState = !showGallery;
    setShowGallery(nextState);
    if (nextState) fetchGalleryImages();
  };

  const fetchGalleryImages = async () => {
    setLoadingGallery(true);
    try {
      const res = await fetch("/api/images");
      const data = await res.json();
      if (data.images) setGalleryImages(data.images);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingGallery(false);
    }
  };

  const selectGalleryImage = (url) => {
    setAttachedImage(url);
    setAttachedImages((prev) => [...prev, url]);
    setShowGallery(false);
  };

  const handleTextareaChange = (e) => {
    setInputMessage(e.target.value);
    e.target.style.height = "56px";
    e.target.style.height = `${Math.min(Math.max(e.target.scrollHeight, 56), 220)}px`;
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-bg-page text-gray-100 font-sans antialiased">
      {/* MOBILE OVERLAY */}
      {showSidebar && (
        <div
          className="fixed inset-0 bg-black/60 z-30 md:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* 1. SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform transition-all duration-300 md:relative md:translate-x-0 bg-bg-card border-r border-divider p-5 flex flex-col shrink-0 select-none ${
          showSidebar ? "translate-x-0 shadow-2xl md:ml-0 md:shadow-none" : "-translate-x-full md:-ml-64"
        }`}
      >
        <div className="flex items-center gap-2 justify-between mb-6">
          <Link href="/" className="flex items-center gap-3 hover:opacity-95 transition-opacity">
            <div className="h-9 w-9 rounded-full flex items-center justify-center font-bold text-lg text-white shadow-lg shadow-blue-500/10">
              R
            </div>
            <div>
              <Heading level={1} className="text-lg font-black tracking-wider text-white">RoleLM</Heading>
              <p className="text-[13px] text-secondary-text opacity-70 font-bold uppercase tracking-widest">
                Role workspace
              </p>
            </div>
          </Link>
          <Button icon={<X className="w-5 h-5" />} isIconOnly label="Close" variant="secondary" size="sm"
            onClick={() => setShowSidebar(false)}
            className="md:hidden"
          />
        </div>

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex justify-between items-center mb-3">
            <Heading level={3} className="text-[13px] font-black uppercase tracking-wider text-secondary-text opacity-70">
              Chat Sessions
            </Heading>
            <Button icon={<Plus className="w-3.5 h-3.5" />} label="New Story" variant="ghost" size="sm"
              onClick={handleStartNewChat}

              title="Start brand new story branch"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
            {sidebarChats.map((c) => {
              const isSelected = c.id === chatId;
              return (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => {
                    setShowSidebar(false);
                    const slug = c.character.name.toLowerCase().replace(/ /g, "-");
                    router.push(`/${slug}/${c.id}`);
                  }}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-lg text-left transition duration-200 cursor-pointer ${
                    isSelected
                      ? "bg-bg-card-hover border border-divider text-primary-text font-medium shadow-sm"
                      : "hover:bg-bg-card-hover/60 text-secondary-text hover:text-primary-text border border-transparent"
                  }`}
                >
                  <div className="h-7 w-7 rounded-full bg-bg-card-hover flex items-center justify-center text-xs shrink-0 overflow-hidden">
                    {c.character.profileUrl || (c.character.avatar.length > 2 && c.character.avatar.startsWith("http")) ? (
                      <img src={c.character.profileUrl || c.character.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      c.character.avatar
                    )}
                  </div>
                  <div className="overflow-hidden flex-1">
                    <Heading level={4} className="font-semibold text-xs truncate leading-snug">{c.character.name}</Heading>
                    <p className="text-[13px] text-secondary-text opacity-70 truncate">{c.title || "Active Story Thread"}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* BOTTOM USER PANEL */}
        <div className="pt-4 border-t border-divider mt-2">
          <div className="flex items-center justify-between mb-3 bg-bg-page/60 p-2.5 rounded-lg border border-divider/80">
            <div className="flex items-center gap-2">
              <span className="text-xs">⚡</span>
              <span className="text-xs font-bold text-secondary-text">{usesPersonalKey ? "Personal API key" : "Replies left"}</span>
              <span className="text-xs font-mono font-bold text-primary">{usesPersonalKey ? "" : repliesLeft ?? "…"}</span>
            </div>
            {CREDITS_ENABLED && <Button label="+ Top up" variant="secondary" size="sm"
              onClick={() => router.push("/pricing")}
            />}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 overflow-hidden">
              {session?.user?.image ? (
                <img src={session.user.image} alt="" className="w-8 h-8 rounded-full border border-divider" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center font-bold text-xs text-white">
                  {session?.user?.name?.[0] || "U"}
                </div>
              )}
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-white truncate">{session?.user?.name || "User"}</p>
                <p className="text-[13px] text-secondary-text opacity-70 truncate">{session?.user?.email || ""}</p>
              </div>
            </div>
            <Button icon={<LogOut className="w-4 h-4" />} isIconOnly label="Log Out" variant="secondary" size="sm" onClick={() => signOut()}/>
          </div>
        </div>
      </aside>

      {/* 2. CHAT CANVAS */}
      <section className="flex-1 flex flex-col h-full overflow-hidden bg-bg-page relative">
        {/* TOP BAR */}
        <header className="h-14 border-b border-divider/50 bg-bg-card/40 backdrop-blur-md px-4 flex items-center justify-between shrink-0 select-none">
          <div className="flex items-center gap-3">
            <Button icon={<Menu className="w-5 h-5" />} isIconOnly label="Menu" variant="secondary" size="sm"
              onClick={() => setShowSidebar(!showSidebar)}
            />
            <Link href="/" className="p-1 hover:bg-bg-card-hover rounded text-secondary-text hover:text-white transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-bg-card-hover flex items-center justify-center text-sm shrink-0 overflow-hidden">
                {activeChat?.character?.profileUrl || (activeChat?.character?.avatar?.length > 2 && activeChat?.character?.avatar?.startsWith("http")) ? (
                  <img src={activeChat?.character?.profileUrl || activeChat?.character?.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  activeChat?.character?.avatar || "🤖"
                )}
              </div>
              <div>
                <Heading level={2} className="text-sm font-bold text-white leading-tight">
                  {activeChat?.character?.name || "Roleplay"}
                </Heading>
                <p className="text-[13px] text-secondary-text opacity-70 truncate max-w-xs">
                  {activeChat?.character?.description || "Roleplay Partner"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button icon={<Sliders className="w-4 h-4" />} isIconOnly label="Reply style" variant={showConfig ? "secondary" : "ghost"} size="sm"
              onClick={() => setShowConfig(!showConfig)}
            />
          </div>
        </header>

        {/* MAIN BODY AREA */}
        <div className="flex-1 flex justify-center overflow-hidden relative">
          {/* MESSAGES LOG VIEW */}
          <div className="flex-1 overflow-y-auto px-3 pt-3 md:px-6 md:pt-6 pb-0 space-y-6 flex flex-col items-center bg-bg-page/10 custom-scrollbar relative w-full">
            <div className="space-y-6 flex flex-col w-full lg:max-w-[70%]">
              {messages.map((m) => {
                const isUser = m.role === "user";
                const activeSwipeIndex = m.swipes ? m.swipes.findIndex((s) => s.selected !== false) : -1;
                const currentSwipeNum = (activeSwipeIndex >= 0 ? activeSwipeIndex : (m.swipes?.length || 1) - 1) + 1;
                const totalSwipes = m.swipes?.length || 1;

                return (
                  <Fragment key={m.id}>
                  <div
                    className={`flex items-start gap-3 max-w-[85%] ${
                      isUser ? "self-end flex-row-reverse" : "self-start"
                    }`}
                  >
                    {/* Avatar */}
                    <div className="h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 select-none overflow-hidden bg-bg-card-hover border border-divider">
                      {isUser ? (
                        session?.user?.image ? (
                          <img src={session.user.image} alt="" className="w-full h-full object-cover" />
                        ) : (
                          "U"
                        )
                      ) : activeChat?.character?.profileUrl ||
                        (activeChat?.character?.avatar?.length > 2 && activeChat?.character?.avatar?.startsWith("http")) ? (
                        <img src={activeChat?.character?.profileUrl || activeChat?.character?.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        activeChat?.character?.avatar || "🤖"
                      )}
                    </div>

                    {/* Bubble Content */}
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className={`flex items-center gap-2 text-[13px] text-secondary-text opacity-70 ${isUser ? "justify-end" : "justify-start"}`}>
                        <span className="font-semibold text-secondary-text">{isUser ? "You" : activeChat?.character?.name || "AI"}</span>
                        <span>•</span>
                        <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>

                      <div
                        className={`px-4 py-3 rounded-xl text-sm leading-relaxed border backdrop-blur-sm shadow-md w-full relative group ${
                          isUser
                            ? "bg-bg-card-hover/80 border-divider/60 text-primary-text rounded-tr-none"
                            : "bg-bg-card/90 border-divider text-primary-text rounded-tl-none"
                        }`}
                      >
                        {/* Hover Actions: Inline Edit and Delete */}
                        <div
                          className={`absolute top-2 ${isUser ? "left-2" : "right-2"} opacity-0 group-hover:opacity-100 transition flex items-center gap-1 bg-black/75 backdrop-blur-md px-1.5 py-0.5 rounded border border-divider/60 z-10`}
                        >
                          <Button icon={<Edit3 className="w-3 h-3" />} isIconOnly label="Edit message" variant="ghost" size="sm"
                            onClick={() => {
                              setEditingMessageId(m.id);
                              setEditingText(m.content);
                            }}

                            title="Edit message"
                          />
                          <Button icon={<Trash2 className="w-3 h-3" />} isIconOnly label="Delete turn" variant="ghost" size="sm"
                            onClick={() => handleDeleteMessage(m.id)}

                            title="Delete turn"
                          />
                        </div>

                        {/* Message Body or Inline Editor */}
                        {editingMessageId === m.id ? (
                          <div className="space-y-2 py-1">
                            <TextArea label="Edit reply" isLabelHidden
                              value={editingText}
                              onChange={(value) => setEditingText(value)}
                              rows={4}
                            />
                            <div className="flex justify-end gap-2">
                              <Button label="Cancel" variant="secondary" size="sm"
                                onClick={() => setEditingMessageId(null)}
                              />
                              <Button icon={<Check className="w-3 h-3" />} label="Save" variant="primary" size="sm"
                                onClick={() => handleSaveEdit(m.id, editingText)}
                              />
                            </div>
                          </div>
                        ) : (
                          <>
                            {m.imageUrl && (
                              <div className="mb-3 rounded-lg overflow-hidden border border-divider bg-bg-page max-w-md">
                                <img src={m.imageUrl} alt="Attached asset" className="w-full max-h-72 object-cover" />
                              </div>
                            )}
                            <div className="markdown-content space-y-2 text-primary-text">
                              {renderMarkdown(streaming?.targetId === m.id && streaming.text ? streaming.text : m.content)}
                            </div>
                          </>
                        )}

                        {/* Swipe navigation for assistant turns */}
                        {!isUser && (
                          <div className="mt-2.5 pt-2 border-t border-divider/60 flex items-center justify-between text-[13px] text-secondary-text select-none">
                            <div className="flex items-center gap-1.5">
                              {totalSwipes > 1 ? (
                                <>
                                  <Button icon={swipeLoading[m.id] === "prev" ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                                    ) : (
                                      <ChevronLeft className="w-3.5 h-3.5" />
                                    )} isIconOnly label={swipeLoading[m.id] === "prev" ? "Loading previous response..." : "Previous version"} variant="ghost" size="sm"
                                    onClick={() => {
                                      if (currentSwipeNum > 1) {
                                        handleSelectSwipe(m.id, currentSwipeNum - 2, "prev");
                                      }
                                    }}
                                    isDisabled={currentSwipeNum <= 1 || isTyping || !!swipeLoading[m.id]}

                                    title={swipeLoading[m.id] === "prev" ? "Loading previous response..." : "Previous version"}
                                  />
                                  <span className="font-mono text-[13px] text-secondary-text font-semibold px-1 flex items-center gap-1">
                                    {swipeLoading[m.id] === "generate" ? (
                                      <>
                                        <span>{currentSwipeNum} / {totalSwipes}</span>
                                        <Loader2 className="w-2.5 h-2.5 animate-spin text-primary" />
                                      </>
                                    ) : (
                                      <span>{currentSwipeNum} / {totalSwipes}</span>
                                    )}
                                  </span>
                                  <Button icon={swipeLoading[m.id] === "next" || swipeLoading[m.id] === "generate" ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                                    ) : (
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    )} isIconOnly label={
                                      swipeLoading[m.id] === "next" || swipeLoading[m.id] === "generate"
                                        ? "Loading..."
                                        : currentSwipeNum < totalSwipes
                                        ? "Next version"
                                        : "Next version"
                                    } variant="ghost" size="sm"
                                    onClick={() => {
                                      if (currentSwipeNum < totalSwipes) {
                                        handleSelectSwipe(m.id, currentSwipeNum, "next");
                                      } else {
                                        handleGenerateSwipe(m.id);
                                      }
                                    }}
                                    isDisabled={isTyping || !!swipeLoading[m.id]}

                                    title={
                                      swipeLoading[m.id] === "next" || swipeLoading[m.id] === "generate"
                                        ? "Loading..."
                                        : currentSwipeNum < totalSwipes
                                        ? "Next version"
                                        : "Next version"
                                    }
                                  />
                                </>
                              ) : null}
                              <Button icon={swipeLoading[m.id] === "generate" ? (
                                  <Loader2 className="w-2.5 h-2.5 animate-spin text-primary" />
                                ) : (
                                  <RotateCcw className="w-2.5 h-2.5" />
                                )} label={swipeLoading[m.id] === "generate" ? "Regenerating..." : "Regenerate"} variant="ghost" size="sm"
                                onClick={() => handleGenerateSwipe(m.id)}
                                isDisabled={isTyping || !!swipeLoading[m.id]}

                                title="Get a different reply (keeps this one)"
                              />
                            </div>
                            {m.editedAt && (
                              <span className="text-[13px] italic text-secondary-text opacity-70">
                                (edited)
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  {!isUser && sponsoredAds[m.id] && sponsoredAds[m.id].slot !== "right_page" && <SponsoredCard ad={sponsoredAds[m.id]} />}
                  </Fragment>
                );
              })}

              {/* Typing indicator */}
              {isTyping && !streaming?.targetId && (
                <div className="flex items-start gap-3 self-start">
                  <div className="w-8 h-8 rounded-full bg-bg-card-hover flex items-center justify-center text-xs overflow-hidden border border-divider">
                    🤖
                  </div>
                  {streaming && !streaming.targetId && streaming.text ? (
                    <div className="px-4 py-3 bg-bg-card border border-divider rounded-xl rounded-tl-none max-w-[85%] text-sm leading-relaxed text-primary-text">
                      {renderMarkdown(streaming.text)}
                    </div>
                  ) : (
                    <div className="px-4 py-3 bg-bg-card border border-divider rounded-xl rounded-tl-none flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      <span className="text-xs text-secondary-text">Composing response...</span>
                    </div>
                  )}
                </div>
              )}

              <div ref={chatEndRef} aria-hidden="true" className="h-60 w-full shrink-0" />
            </div>
          </div>

          {/* RIGHT-OF-PAGE AD: hidden, not unmounted, while the drawer is open so a view counts once */}
          {Object.values(sponsoredAds).filter((ad) => ad.slot === "right_page").map((ad) => (
            <aside key={ad.impUrl} aria-label="Sponsored" className={`hidden ${showConfig ? "" : "xl:block"} w-72 shrink-0 p-4`}>
              <SponsoredCard ad={ad} />
            </aside>
          ))}

          {/* SLIDE-OUT TUNING DRAWER */}
          {showConfig && (
            <aside className="w-80 bg-bg-card border-l border-divider p-5 overflow-y-auto custom-scrollbar select-none z-20">
              <div className="flex items-center justify-between pb-3 border-b border-divider mb-5">
                <Heading level={3} className="font-bold text-sm text-primary-text">Reply style</Heading>
                <Button icon={<X className="w-4 h-4" />} isIconOnly label="Close" variant="ghost" size="sm" onClick={() => setShowConfig(false)}/>
              </div>

              <div className="space-y-6 text-xs">
                <PresetPicker
                  title="Reply length"
                  options={LENGTH_PRESETS}
                  value={maxTokens}
                  onChange={setMaxTokens}
                />
                {usesPersonalKey && (
                  <PresetPicker
                    title="Creativity"
                    options={CREATIVITY_PRESETS}
                    value={temperature}
                    onChange={setTemperature}
                  />
                )}

                {adsAvailable && <AdsSwitch value={adsOn} onChange={changeAds} />}

                <details className="group border-t border-divider pt-4" open={usesPersonalKey}>
                  <summary className="cursor-pointer select-none text-xs font-semibold text-secondary-text hover:text-primary-text list-none flex items-center justify-between">
                    Advanced
                    <span className="transition group-open:rotate-90">›</span>
                  </summary>

                  <div className="space-y-5 pt-4">
                    {usesPersonalKey ? (
                      <Selector
                        label="Model"
                        value={model}
                        onChange={setModel}
                        options={[
                          { value: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash" },
                          { value: "openai/gpt-4o", label: "GPT-4o" },
                          { value: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet" },
                          { value: "deepseek/deepseek-r1", label: "DeepSeek R1" },
                        ]}
                      />
                    ) : (
                      <p className="text-[13px] text-secondary-text leading-relaxed">
                        Replies use {HOSTED_MODEL_NAME}. Add your own API key to choose a different model.
                      </p>
                    )}

                    {usesPersonalKey && <div>
                      <div className="flex justify-between mb-1.5 text-[13px] text-secondary-text">
                        <span>Temperature</span>
                        <span className="font-mono text-primary-text">{Number(temperature).toFixed(2)}</span>
                      </div>
                      <Slider label="Temperature" isLabelHidden min={0.1} max={2.0} step={0.05} value={temperature} onChange={setTemperature} />
                    </div>}

                    <div>
                      <div className="flex justify-between mb-1.5 text-[13px] text-secondary-text">
                        <span>Max reply tokens</span>
                        <span className="font-mono text-primary-text">{maxTokens}</span>
                      </div>
                      <Slider
                        label="Max reply tokens"
                        isLabelHidden
                        min={128}
                        max={usesPersonalKey ? 4096 : CREDIT_MAX_TOKENS}
                        step={64}
                        value={Math.min(maxTokens, usesPersonalKey ? 4096 : CREDIT_MAX_TOKENS)}
                        onChange={setMaxTokens}
                      />
                    </div>

                    {usesPersonalKey && (
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <span className="text-xs font-semibold text-primary-text block">Reasoning</span>
                          <span className="text-[13px] text-secondary-text">Only for models that support it, like DeepSeek R1</span>
                        </div>
                        <Switch label="Reasoning" isLabelHidden value={Boolean(reasoning)} onChange={setReasoning} />
                      </div>
                    )}
                  </div>
                </details>
              </div>
            </aside>
          )}
        </div>

        <ChatNotice
          isOpen={showNotice}
          onClose={() => setShowNotice(false)}
          onAccept={() => {
            saveNotice();
            saveAds(adsOn);
            setNoticeAccepted(true);
            setShowNotice(false);
          }}
          adsAvailable={adsAvailable}
          allowAds={adsOn}
          onAdsChange={changeAds}
        />

        {/* 3. BOTTOM FLOATING ACTION BAR & INPUT */}
        <footer className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-bg-page via-bg-page/95 to-transparent pt-4 pb-6 px-4 z-20">
          <div className="max-w-3xl mx-auto w-full">
            {/* ROLEPLAY ACTION BAR */}
            <div className="flex items-center justify-between px-2 py-1.5 mb-1.5 text-xs select-none">
              <div className="flex items-center gap-1.5">
                <Button icon={actionLoading === "continue" ? (
                    <Loader2 className="w-3 h-3 animate-spin text-emerald-400" />
                  ) : (
                    <FastForward className="w-3 h-3 text-emerald-400" />
                  )} label={actionLoading === "continue" ? "Continuing..." : "Continue"} variant="ghost" size="sm"
                  type="button"
                  onClick={handleContinue}
                  isDisabled={isTyping || messages.length === 0}

                  title="Continue AI reply"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <Button icon={<Eye className="w-3 h-3 text-purple-400" />} label="Context" variant="ghost" size="sm"
                  type="button"
                  onClick={handleInspectPrompt}

                  title="Inspect Assembled Prompt Context"
                />
                <Button icon={<BookOpen className="w-3 h-3 text-amber-400" />} label="Memory" variant="ghost" size="sm"
                  type="button"
                  onClick={() => {
                    fetchStoryMemory();
                    setShowMemoryModal(true);
                  }}

                  title="Story Memory & Pinned Facts"
                />
                <Button icon={<Download className="w-3 h-3 text-secondary-text" />} label="Export" variant="ghost" size="sm"
                  type="button"
                  onClick={() => handleExportChat("markdown")}

                  title="Export Transcript (Markdown)"
                />
              </div>
            </div>

            {outOfReplies && (
              <p role="status" className="mb-2 text-sm text-secondary-text">
                You’ve used today’s free replies. More arrive at midnight UTC, and your conversation is saved.{" "}
                {CREDITS_ENABLED && <Link href="/pricing" className="text-primary underline">Keep going with credits</Link>}
              </p>
            )}
            {/* MESSAGE INPUT BOX */}
            <form
              onSubmit={handleSendMessage}
              className="relative bg-bg-card border border-divider rounded-2xl p-2.5 shadow-xl flex flex-col gap-2"
            >
              {/* Attached thumbnail */}
              {attachedImages.length > 0 && (
                <div className="flex gap-2 p-1 overflow-x-auto">
                  {attachedImages.map((imgUrl, idx) => (
                    <div key={idx} className="relative w-14 h-14 rounded-lg overflow-hidden border border-divider shrink-0">
                      <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                      <Button icon={<X className="w-3 h-3" />} isIconOnly label="Close" variant="secondary" size="sm"
                        type="button"
                        onClick={() => {
                          const updated = attachedImages.filter((_, i) => i !== idx);
                          setAttachedImages(updated);
                          setAttachedImage(updated[0] || null);
                        }}
                        className="absolute top-0.5 right-0.5"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  className="hidden"
                />

                <Button icon={<Plus className={`w-4 h-4 transition-transform ${showPlusMenu ? "rotate-45" : ""}`} />} isIconOnly label="Attach Image" variant="ghost" size="sm"
                  type="button"
                  onClick={() => setShowPlusMenu(!showPlusMenu)}

                  title="Attach Image"
                />

                {showPlusMenu && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setShowPlusMenu(false)} />
                    <div className="absolute bottom-14 left-2 bg-bg-card-hover border border-divider shadow-2xl rounded-lg overflow-hidden w-40 z-40 flex flex-col text-xs font-semibold">
                      <Button icon={<ImageIcon className="w-4 h-4" />} label="Upload Image" variant="primary" size="sm"
                        type="button"
                        onClick={() => {
                          setShowPlusMenu(false);
                          fileInputRef.current?.click();
                        }}
                      />
                      <Button icon={<History className="w-4 h-4" />} label="Recent files" variant="secondary" size="sm"
                        type="button"
                        onClick={() => {
                          setShowPlusMenu(false);
                          toggleGallery();
                        }}
                      />
                    </div>
                  </>
                )}

                <TextArea label="Message" isLabelHidden containerClassName="flex-1 min-w-0"
                  value={inputMessage}
                  onChange={(_, event) => handleTextareaChange(event)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                  placeholder="Speak in roleplay... (e.g. *walks over* What is this place?)"
                  rows={2}
                />

                <Button icon={<Send className="w-4 h-4" />} isIconOnly label="Send message" variant="primary" size="md"
                  type="submit"
                  isDisabled={outOfReplies || (!inputMessage.trim() && attachedImages.length === 0) || isTyping}
                  className="shrink-0"
                />
              </div>
            </form>
          </div>
        </footer>
      </section>

      {/* 4. CONTEXT / PROMPT INSPECTOR MODAL */}
      {showPromptInspector && (
        <Dialog isOpen={showPromptInspector} onOpenChange={setShowPromptInspector} aria-label="Prompt context" width={768}>
          <div className="bg-bg-card border border-divider rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl">
            <div className="p-4 border-b border-divider flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-purple-400" />
                <Heading level={3} className="font-bold text-sm text-primary-text">Prompt Context Inspector</Heading>
              </div>
              <Button icon={<X className="w-4 h-4" />} isIconOnly label="Close" variant="secondary" size="sm" onClick={() => setShowPromptInspector(false)}/>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 custom-scrollbar text-xs">
              {loadingPromptPreview ? (
                <div className="h-40 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
                </div>
              ) : promptPreviewData ? (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2.5 bg-bg-page border border-divider rounded-lg text-center">
                      <span className="text-[13px] uppercase font-bold text-secondary-text opacity-70 block">Est. Tokens</span>
                      <span className="font-mono text-sm font-bold text-purple-400">~{promptPreviewData.estimatedTokens}</span>
                    </div>
                    <div className="p-2.5 bg-bg-page border border-divider rounded-lg text-center">
                      <span className="text-[13px] uppercase font-bold text-secondary-text opacity-70 block">Active Lore</span>
                      <span className="font-mono text-sm font-bold text-amber-400">{promptPreviewData.activeLoreEntriesCount} entries</span>
                    </div>
                    <div className="p-2.5 bg-bg-page border border-divider rounded-lg text-center">
                      <span className="text-[13px] uppercase font-bold text-secondary-text opacity-70 block">Turns Buffered</span>
                      <span className="font-mono text-sm font-bold text-emerald-400">{promptPreviewData.structuredTurnsCount} turns</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Heading level={4} className="font-bold text-xs uppercase tracking-wider text-secondary-text">Assembled Prompt Blocks</Heading>
                    {promptPreviewData.blocks?.map((b) => (
                      <div key={b.id} className="p-3 bg-bg-page border border-divider rounded-lg space-y-1">
                        <span className="text-[13px] font-bold uppercase tracking-wider text-purple-400 block">{b.title}</span>
                        <pre className="text-[13px] font-mono text-secondary-text whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto custom-scrollbar">
                          {b.content}
                        </pre>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-secondary-text opacity-70 text-center py-8">Failed to generate prompt preview.</p>
              )}
            </div>
          </div>
        </Dialog>
      )}

      {/* 5. STORY MEMORY MODAL */}
      {showMemoryModal && (
        <Dialog isOpen={showMemoryModal} onOpenChange={setShowMemoryModal} aria-label="Story memory" width={544}>
          <div className="bg-bg-card border border-divider rounded-xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl">
            <div className="p-4 border-b border-divider flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-400" />
                <Heading level={3} className="font-bold text-sm text-primary-text">Story Memory & Pinned Facts</Heading>
              </div>
              <Button icon={<X className="w-4 h-4" />} isIconOnly label="Close" variant="secondary" size="sm" onClick={() => setShowMemoryModal(false)}/>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 custom-scrollbar text-xs">
              <div>
                <TextArea label="Rolling Story Summary"
                  value={storyMemory.summary}
                  onChange={(value) => setStoryMemory({ ...storyMemory, summary: value })}
                  placeholder="Summary of previous key events in this roleplay..."
                  rows={4}
                />
                <Button label="Save Summary" variant="secondary" size="sm"
                  type="button"
                  onClick={handleSaveSummary}
                  isDisabled={savingMemory}
                  className="mt-1.5"
                />
              </div>

              <div>
                <label className="text-[13px] font-bold uppercase tracking-wider text-secondary-text block mb-1.5">
                  Pinned Key Facts
                </label>
                <div className="space-y-1.5 mb-2 max-h-36 overflow-y-auto custom-scrollbar">
                  {storyMemory.pinnedFacts.map((fact, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-bg-page border border-divider rounded text-xs text-secondary-text">
                      <span>• {fact}</span>
                      <Button icon={<X className="w-3.5 h-3.5" />} isIconOnly label="Close" variant="secondary" size="sm" onClick={() => handleRemoveFact(idx)}/>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <TextInput label="e.g. Jax owes a favor to the cyber-doc" isLabelHidden
                    type="text"
                    value={newFactInput}
                    onChange={(value) => setNewFactInput(value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddFact();
                      }
                    }}
                    placeholder="e.g. Jax owes a favor to the cyber-doc"
                  />
                  <Button label="Pin Fact" variant="secondary" size="sm"
                    type="button"
                    onClick={handleAddFact}
                    isDisabled={savingMemory || !newFactInput.trim()}
                  />
                </div>
              </div>
            </div>
          </div>
        </Dialog>
      )}

      {/* 6. IMAGE GALLERY DRAWER */}
      {showGallery && (
        <div className="fixed right-0 top-0 bottom-0 w-80 bg-bg-card border-l border-divider p-5 z-40 shadow-2xl flex flex-col animate-slideLeft select-none">
          <div className="flex justify-between items-center mb-6 pb-3 border-b border-divider">
            <Heading level={3} className="font-bold text-sm uppercase tracking-wider text-secondary-text flex items-center gap-2">
              <History className="w-4 h-4 text-primary" />
              <span>Cross-Chat Image Gallery</span>
            </Heading>
            <Button icon={<X className="w-4 h-4" />} isIconOnly label="Close" variant="secondary" size="sm" onClick={() => setShowGallery(false)}/>
          </div>

          <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
            {loadingGallery ? (
              <div className="h-40 flex items-center justify-center">
                <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
              </div>
            ) : galleryImages.length === 0 ? (
              <div className="h-48 border border-dashed border-divider rounded flex flex-col items-center justify-center p-4 text-center">
                <span className="text-2xl mb-2">🖼️</span>
                <span className="text-xs text-secondary-text opacity-70 font-semibold">No media logs recorded</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {galleryImages.map((img) => (
                  <button
                    type="button"
                    key={img.id}
                    onClick={() => selectGalleryImage(img.url)}
                    aria-label="Use this image"
                    className="relative aspect-square rounded-lg overflow-hidden border border-divider hover:border-primary transition cursor-pointer"
                  >
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
