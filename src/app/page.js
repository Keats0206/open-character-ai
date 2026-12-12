"use client";

import { Button } from "@astryxdesign/core/Button";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Heading } from "@astryxdesign/core/Heading";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession, signIn, signOut } from "next-auth/react";
import Link from "next/link";
import {
  Search,
  Settings,
  LogIn,
  LogOut,
  X,
  Plus,
  MessageSquare,
  Loader2,
  Menu,
  Upload,
  Download,
  BookOpen,
  Sparkles,
} from "lucide-react";

export default function HomeDashboard() {
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();

  // Core data states
  const [characters, setCharacters] = useState([]);
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [overrideCredits, setOverrideCredits] = useState(null);
  const userCredits = overrideCredits !== null ? overrideCredits : (session?.user?.credits ?? 50);
  const [showSidebar, setShowSidebar] = useState(false);

  // Import Character Card states
  const [showImportModal, setShowImportModal] = useState(false);
  const [importJsonText, setImportJsonText] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const importFileRef = useRef(null);

  // Create Character Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newChar, setNewChar] = useState({
    name: "",
    avatar: "🤖",
    profile_url: "",
    description: "",
    personality: "",
    systemPrompt: "",
    greeting: "",
    scenario: "",
    exampleDialogue: "",
    alternateGreetings: "",
    is_public: true,
  });
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const charRes = await fetch("/api/characters");
        const charData = await charRes.json();
        if (isMounted && charData.characters) {
          setCharacters(charData.characters);
        }

        if (authStatus === "authenticated") {
          const chatRes = await fetch("/api/chats");
          const chatData = await chatRes.json();
          if (isMounted && chatData.chats) {
            setChats(chatData.chats);
          }
        }
      } catch (err) {
        console.error("Failed to load initial workspace data", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [authStatus]);

  const handleStartChat = async (characterId, characterName) => {
    if (authStatus !== "authenticated") {
      signIn("google");
      return;
    }
    try {
      const res = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ character_id: characterId }),
      });
      const data = await res.json();
      if (data.chat) {
        const slug = characterName.toLowerCase().replace(/ /g, "-");
        router.push(`/${slug}/${data.chat.id}`);
      }
    } catch (err) {
      console.error("Failed to instantiate chat thread", err);
    }
  };

  const handleCreateCharacter = async (e) => {
    e.preventDefault();
    if (authStatus !== "authenticated") {
      signIn("google");
      return;
    }
    try {
      setIsCreating(true);
      const res = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newChar,
          alternateGreetings: newChar.alternateGreetings
            ? newChar.alternateGreetings.split("\n").filter(Boolean)
            : [],
        }),
      });
      const data = await res.json();
      if (data.character) {
        setCharacters((prev) => [...prev, data.character]);
        setShowCreateModal(false);
        setNewChar({
          name: "",
          avatar: "🤖",
          profile_url: "",
          description: "",
          personality: "",
          systemPrompt: "",
          greeting: "",
          scenario: "",
          exampleDialogue: "",
          alternateGreetings: "",
          is_public: true,
        });
        await handleStartChat(data.character.id, data.character.name);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsCreating(false);
    }
  };

  // SillyTavern Character Card Import Handler
  const handleImportCard = async (cardPayload) => {
    if (authStatus !== "authenticated") {
      signIn("google");
      return;
    }
    try {
      setIsImporting(true);
      const res = await fetch("/api/characters/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: typeof cardPayload === "string" ? cardPayload : JSON.stringify(cardPayload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Card import failed");
      }

      const data = await res.json();
      if (data.character) {
        setCharacters((prev) => [data.character, ...prev]);
        setShowImportModal(false);
        setImportJsonText("");
        await handleStartChat(data.character.id, data.character.name);
      }
    } catch (error) {
      alert(error.message || "Failed to import character card");
    } finally {
      setIsImporting(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target.result;
        const parsed = JSON.parse(content);
        handleImportCard(parsed);
      } catch (err) {
        alert("Invalid JSON character card file.");
      }
    };
    reader.readAsText(file);
  };

  const handleExportCharacter = async (e, charId, charName) => {
    e.stopPropagation();
    try {
      window.open(`/api/characters/${charId}/export`, "_blank");
    } catch (err) {
      console.error("Export error", err);
    }
  };

  const executeUpgrade = () => {
    setShowUpgradeModal(false);
    router.push("/pricing");
  };

  // Derive unique recent characters from chat history
  const recentCharactersMap = new Map();
  chats.forEach((c) => {
    if (c.character && !recentCharactersMap.has(c.character.id)) {
      recentCharactersMap.set(c.character.id, c.character);
    }
  });
  const recentCharacters = Array.from(recentCharactersMap.values());

  // Filter characters based on search
  const filteredCharacters = characters.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.personality.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex h-dvh bg-bg-page select-none text-primary-text overflow-hidden font-sans">
      {/* MOBILE BACKDROP OVERLAY */}
      {showSidebar && (
        <div
          className="fixed inset-0 bg-black/60 z-30 md:hidden backdrop-blur-sm"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* 1. LEFT SIDEBAR (CHATS, LOGO, PROFILE) */}
      <aside
        className={`w-72 bg-bg-card border-r border-divider/50 flex flex-col p-4 justify-between shrink-0 fixed md:static inset-y-0 left-0 z-40 transition-transform duration-300 ease-in-out ${
          showSidebar ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex flex-col gap-4 overflow-hidden">
          {/* LOGO & BRAND */}
          <div className="flex items-center justify-between px-1">
            <Link href="/" className="flex items-center gap-2 group">
              <span className="text-xl">R</span>
              <span className="font-extrabold text-base tracking-tight text-primary-text group-hover:text-primary transition">
                RoleLM
              </span>
            </Link>
            <Button icon={<X className="w-5 h-5" />} isIconOnly label="Close" variant="secondary" size="sm"
              className="md:hidden"
              onClick={() => setShowSidebar(false)}
            />
          </div>

          {/* ACTION BUTTONS: CREATE & IMPORT */}
          <div className="grid grid-cols-2 gap-2 mt-2">
            <Button icon={<Plus className="w-3.5 h-3.5" />} label="Create" variant="primary" size="sm"
              onClick={() => {
                setShowSidebar(false);
                setShowCreateModal(true);
              }}
            />
            <Button icon={<Upload className="w-3.5 h-3.5" />} label="Import Card" variant="secondary" size="sm"
              onClick={() => {
                setShowSidebar(false);
                setShowImportModal(true);
              }}
            />
          </div>

          {/* RECENT CONVERSATIONS LIST */}
          <div className="flex-1 overflow-y-auto mt-2 space-y-1 pr-1 custom-scrollbar">
            <span className="text-[10px] font-bold text-secondary-text uppercase tracking-wider px-2">
              Recent Chats
            </span>
            {recentCharacters.length === 0 && !loading && (
              <p className="text-xs text-secondary-text px-2 py-4 italic">
                No conversations yet. Choose a role to get started.
              </p>
            )}
            {recentCharacters.map((ch) => (
              <button
                type="button"
                key={ch.id}
                onClick={() => {
                  setShowSidebar(false);
                  handleStartChat(ch.id, ch.name);
                }}
                className="w-full flex items-center gap-3 p-2 rounded-lg text-left hover:bg-bg-card-hover transition cursor-pointer"
              >
                <div className="h-8.5 w-8.5 rounded-full bg-bg-card border border-divider/50 flex items-center justify-center text-lg shrink-0 shadow-sm overflow-hidden relative">
                  {ch.profileUrl ||
                  (ch.avatar.length > 2 && ch.avatar.startsWith("http")) ? (
                    <img
                      src={ch.profileUrl || ch.avatar}
                      alt="avatar"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    ch.avatar
                  )}
                </div>
                <div className="overflow-hidden">
                  <Heading level={4} className="font-semibold text-[13px] truncate text-primary-text tracking-wide group-hover:text-white transition">
                    {ch.name}
                  </Heading>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* BOTTOM UPGRADE CAPSULE */}
        <div className="mt-4 pt-4 border-t border-divider/50">
          <Button icon={<Sparkles className="w-3.5 h-3.5" />} label="View credit packs" variant="secondary" size="sm"
            onClick={() => router.push("/pricing")}
            className="w-full mb-4"
          />

          {/* DYNAMIC USER SECTION */}
          {authStatus === "authenticated" && session?.user ? (
            <div className="flex items-center justify-between p-2 rounded bg-transparent select-none">
              <div className="flex items-center gap-3 overflow-hidden">
                {session.user.image ? (
                  <img
                    src={session.user.image}
                    alt=""
                    className="w-9 h-9 rounded-full border border-divider/50 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center font-bold text-sm text-white shrink-0">
                    {session.user.name?.[0] || "U"}
                  </div>
                )}
                <div className="overflow-hidden">
                  <Heading level={4} className="font-bold text-xs truncate leading-tight text-primary-text">
                    {session.user.name || "User"}
                  </Heading>
                  <p className="text-[10px] text-secondary-text truncate mt-0.5">
                    {session.user.isApiKeyUser ? "Personal API key" : `${Math.floor(userCredits / 2)} replies left`}
                  </p>
                </div>
              </div>
              <Button icon={<LogOut className="w-4 h-4" />} isIconOnly label="Logout" variant="ghost" size="sm"
                onClick={() => signOut()}
                type="button"
                title="Logout"
              />
            </div>
          ) : (
            <Button icon={<LogIn className="w-4 h-4" />} label="Start free with Google" variant="primary" size="sm"
              onClick={() => signIn("google")}
              className="w-full"
            />
          )}
        </div>
      </aside>

      {/* 2. MAIN DASHBOARD CONTENT AREA */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-bg-page">
        {/* TOP BAR SEARCH HEADER */}
        <header className="flex flex-col sm:flex-row items-center justify-between p-4 sm:px-10 border-b border-divider/50 bg-bg-card/50 backdrop-blur-sm gap-4 shrink-0">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Button icon={<Menu className="w-5 h-5" />} isIconOnly label="Menu" variant="secondary" size="sm"
              className="md:hidden"
              onClick={() => setShowSidebar(true)}
            />
            <div className="min-w-0">
              <span className="text-secondary-text text-[10px] sm:text-xs font-semibold hidden sm:block">
                Welcome to RoleLM,
              </span>
              <Heading level={2} className="text-base sm:text-xl font-bold text-primary-text tracking-tight sm:mt-0.5 truncate max-w-[140px] sm:max-w-xs">
                {session?.user?.name || "Guest"}
              </Heading>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-80">
              <TextInput startIcon={<Search />}  label="Search roles by name or description" isLabelHidden
                type="text"
                value={searchQuery}
                onChange={(value) => setSearchQuery(value)}
                placeholder="Search roles by name or description"
              />
            </div>
          </div>
        </header>

        {/* CHARACTER GRID */}
        <div className="flex flex-col gap-2 w-full h-full overflow-y-auto px-4 sm:px-10 pb-20 custom-scrollbar">
          <div className="flex items-center justify-between mt-6 mb-4">
            <div>
              <Heading level={3} className="text-base font-bold text-primary-text flex items-center gap-2">
                <span>Explore roles</span>
              </Heading>
              <p className="text-xs text-secondary-text mt-0.5">
                {authStatus === "authenticated" ? "Choose a role to start a conversation." : "Choose a role and sign in with Google for 25 free replies."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button icon={<Upload className="w-3.5 h-3.5" />} label="Import Card" variant="secondary" size="sm"
                onClick={() => setShowImportModal(true)}
              />
              <Button icon={<Plus className="w-3.5 h-3.5" />} label="Create a role" variant="primary" size="sm"
                onClick={() => setShowCreateModal(true)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredCharacters.map((char) => (
              <ClickableCard label={`Chat with ${char.name}`}
                key={char.id}
                onClick={() => handleStartChat(char.id, char.name)}
                className="bg-bg-card border border-divider/50 rounded-xl p-3 flex gap-3 hover:border-primary/50 hover:bg-bg-card-hover transition duration-200 cursor-pointer shadow-lg group relative"
              >
                {/* Character visual image */}
                <div className="h-full w-20 aspect-[3/4] rounded-lg overflow-hidden flex-shrink-0 bg-bg-page border border-divider/50 shadow flex items-center justify-center text-4xl">
                  {char.profileUrl ||
                  (char.avatar.length > 2 && char.avatar.startsWith("http")) ? (
                    <img
                      src={char.profileUrl || char.avatar}
                      alt={char.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    char.avatar
                  )}
                </div>

                {/* Character text details */}
                <div className="flex flex-col justify-between overflow-hidden flex-1 py-1">
                  <div>
                    <div className="flex items-center justify-between">
                      <Heading level={4} className="font-bold text-sm text-primary-text group-hover:text-primary transition truncate">
                        {char.name}
                      </Heading>
                      <Button icon={<Download className="w-3.5 h-3.5" />} isIconOnly label="Export SillyTavern Character Card (JSON)" variant="ghost" size="sm"
                        onClick={(e) => handleExportCharacter(e, char.id, char.name)}
                        title="Export SillyTavern Character Card (JSON)"
                        className="opacity-0 group-hover:opacity-100"
                      />
                    </div>
                    <p className="text-[11px] text-secondary-text line-clamp-2 mt-1 leading-snug">
                      {char.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="text-[10px] text-secondary-text opacity-70 font-medium truncate">
                      {char.scenario ? "Includes a scene" : "Open conversation"}
                    </span>
                  </div>
                </div>
              </ClickableCard>
            ))}
          </div>
        </div>
      </main>

      {/* 3. IMPORT CHARACTER CARD MODAL */}
      {showImportModal && (
        <Dialog isOpen={showImportModal} onOpenChange={setShowImportModal} aria-label="Import role" width={544}>
          <div className="bg-bg-card border border-divider/50 rounded-xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-divider/50 flex justify-between items-center bg-bg-page/40">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-primary" />
                <Heading level={3} className="font-bold text-base text-primary-text">
                  Import Character Card (V2/V3)
                </Heading>
              </div>
              <Button icon={<X className="w-4 h-4" />} isIconOnly label="Close" variant="secondary" size="sm"
                onClick={() => setShowImportModal(false)}
              />
            </div>

            <div className="p-6 space-y-4 overflow-y-auto custom-scrollbar">
              <p className="text-xs text-secondary-text leading-relaxed">
                Import any standard SillyTavern or Character Card V2/V3 JSON. All custom extensions and metadata are preserved losslessly.
              </p>

              {/* File upload drag/click box */}
              <input
                ref={importFileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleFileUpload}
              />

              <button
                type="button"
                onClick={() => importFileRef.current?.click()}
                className="w-full flex flex-col items-center gap-2 p-6 rounded-xl border border-dashed border-divider hover:border-primary hover:bg-bg-card-hover transition cursor-pointer"
              >
                <Upload className="w-7 h-7 text-primary" />
                <span className="text-xs font-bold text-primary-text">
                  Click to choose a .json card file
                </span>
                <span className="text-[10px] text-secondary-text">
                  Supports SillyTavern V2 and V3 spec
                </span>
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-divider/40"></div>
                <span className="flex-shrink mx-4 text-[10px] uppercase font-bold text-secondary-text">
                  Or Paste JSON Text
                </span>
                <div className="flex-grow border-t border-divider/40"></div>
              </div>

              <TextArea label={"Paste character card JSON e.g. {\"spec\": \"chara_card_v2\", \"data\": { ... }}"} isLabelHidden
                value={importJsonText}
                onChange={(value) => setImportJsonText(value)}
                placeholder='Paste character card JSON e.g. {"spec": "chara_card_v2", "data": { ... }}'
                rows={6}
              />

              <div className="flex justify-end gap-3 pt-2">
                <Button label="Cancel" variant="secondary" size="sm"
                  type="button"
                  onClick={() => setShowImportModal(false)}
                />
                <Button label="Import & Start Story" variant="primary" size="sm"
                  type="button"
                  isLoading={isImporting}
                  isDisabled={isImporting || !importJsonText.trim()}
                  onClick={() => handleImportCard(importJsonText)}
                />
              </div>
            </div>
          </div>
        </Dialog>
      )}

      {/* 4. CREATE CHARACTER MODAL */}
      {showCreateModal && (
        <Dialog isOpen={showCreateModal} onOpenChange={setShowCreateModal} aria-label="Create a role" width={544}>
          <div className="bg-bg-card border border-divider/50 rounded-xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-divider/50 flex justify-between items-center bg-bg-page/40">
              <Heading level={3} className="font-bold text-base text-primary-text">
                Create a role
              </Heading>
              <Button icon={<X className="w-4 h-4" />} isIconOnly label="Close" variant="secondary" size="sm"
                onClick={() => setShowCreateModal(false)}
              />
            </div>

            <form
              onSubmit={handleCreateCharacter}
              className="p-6 overflow-y-auto space-y-4 custom-scrollbar"
            >
              <div className="grid grid-cols-4 gap-3">
                <div className="col-span-3 space-y-1.5">
                  <TextInput label="Name"
                    isRequired
                    value={newChar.name}
                    onChange={(value) =>
                      setNewChar({ ...newChar, name: value })}
                    type="text"

                    placeholder="e.g. Jax"
                  />
                </div>
                <div className="space-y-1.5">
                  <TextInput label="Emoji"
                    isRequired
                    value={newChar.avatar}
                    onChange={(value) =>
                      setNewChar({ ...newChar, avatar: value })}
                    type="text"

                    placeholder="🤖"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <TextInput label="Image URL (Optional)"
                  value={newChar.profile_url}
                  onChange={(value) =>
                    setNewChar({ ...newChar, profile_url: value })}
                  type="text"

                  placeholder="https://example.com/image.png"
                />
              </div>

              <div className="space-y-1.5">
                <TextInput label="Short Description"
                  isRequired
                  value={newChar.description}
                  onChange={(value) =>
                    setNewChar({ ...newChar, description: value })}
                  type="text"

                  placeholder="A brief tagline shown in the role library."
                />
              </div>

              <div className="space-y-1.5">
                <TextInput label="Personality Traits"
                  isRequired
                  value={newChar.personality}
                  onChange={(value) =>
                    setNewChar({ ...newChar, personality: value })}
                  type="text"

                  placeholder="e.g. Curious, philosophical, witty, protective."
                />
              </div>

              <div className="space-y-1.5">
                <TextInput label="Roleplay Scenario / Setting (Optional)"
                  value={newChar.scenario}
                  onChange={(value) =>
                    setNewChar({ ...newChar, scenario: value })}
                  type="text"

                  placeholder="e.g. Trapped on a space station, exploring ancient ruins..."
                />
              </div>

              <div className="space-y-1.5">
                <TextArea label="Opening Greeting"
                  isRequired
                  value={newChar.greeting}
                  onChange={(value) =>
                    setNewChar({ ...newChar, greeting: value })}

                  placeholder="The very first message they send when someone starts a chat."
                />
              </div>

              <div className="space-y-1.5">
                <TextArea label="Alternate Greetings (Optional, one per line)"
                  value={newChar.alternateGreetings}
                  onChange={(value) =>
                    setNewChar({ ...newChar, alternateGreetings: value })}

                  placeholder="Alternate start greetings for new stories..."
                />
              </div>

              <div className="space-y-1.5">
                <TextArea label="Example Dialogue (Optional)"
                  value={newChar.exampleDialogue}
                  onChange={(value) =>
                    setNewChar({ ...newChar, exampleDialogue: value })}

                  placeholder="<START>&#10;{{user}}: Hello!&#10;{{char}}: *smiles warmly* Good to meet you."
                />
              </div>

              <div className="space-y-1.5">
                <TextArea label="System Prompt (AI Directives)"
                  isRequired
                  value={newChar.systemPrompt}
                  onChange={(value) =>
                    setNewChar({ ...newChar, systemPrompt: value })}

                  placeholder="You are [Name]. Stay in character. Speak in first person..."
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <Button label="Cancel" variant="secondary" size="sm"
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                />
                <Button label="Save role" variant="primary" size="sm"
                  type="submit"
                  isLoading={isCreating}
                  isDisabled={isCreating}
                />
              </div>
            </form>
          </div>
        </Dialog>
      )}

      {/* 5. PREMIUM PAYMENT / UPGRADE MODAL */}
      {showUpgradeModal && (
        <Dialog isOpen={showUpgradeModal} onOpenChange={setShowUpgradeModal} aria-label="Credit packs" width={544}>
          <div className="bg-bg-card border border-divider/55 rounded-xl w-full max-w-md overflow-hidden shadow-2xl relative">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-500" />
            <div className="p-6 pt-8 text-center">
              <div className="h-16 w-16 bg-amber-500/10 border border-amber-500/30 rounded-full flex items-center justify-center text-4xl mx-auto mb-4 animate-bounce">
                👑
              </div>
              <span className="px-3.5 py-1 text-[10px] uppercase font-black tracking-widest text-amber-500 bg-amber-950/30 rounded-full border border-amber-800/40 shadow-inner">
                RoleLM credits
              </span>
              <Heading level={3} className="font-black text-2xl mt-4 mb-2 text-primary-text tracking-tight">
                Add more replies
              </Heading>
              <p className="text-xs text-secondary-text max-w-sm mx-auto leading-relaxed mb-6 font-semibold">
                Choose a one-time credit pack to continue your conversations.
              </p>
              <div className="flex gap-3">
                <Button label="Go Back" variant="secondary" size="sm"
                  onClick={() => setShowUpgradeModal(false)}
                  className="flex-1"
                />
                <Button label="View Credit Packs" variant="primary" size="sm"
                  onClick={executeUpgrade}
                  className="flex-1"
                />
              </div>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
