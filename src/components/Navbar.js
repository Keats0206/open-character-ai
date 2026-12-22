"use client";

import { Button } from "@astryxdesign/core/Button";
import { Dialog } from "@astryxdesign/core/Dialog";
import { TextInput } from "@astryxdesign/core/TextInput";

import Link from "next/link";
import { useSession, signOut, signIn } from "next-auth/react";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { IoClose, IoMenu } from "react-icons/io5";
import { FiMoon, FiSun, FiLogOut, FiDollarSign, FiPlus, FiUser, FiKey, FiCheck, FiX, FiTrash2 } from "react-icons/fi";
import config from "@/lib/config";
import { CREDITS_ENABLED } from "@/lib/flags";
import toast from "react-hot-toast";

export default function Navbar() {
  const { data: session, status, update: updateSession } = useSession();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [savingKey, setSavingKey] = useState(false);

  const appName = config?.appName || "RoleLM";
  const logoLetter = appName.trim().charAt(0).toUpperCase();

  const isApiKeyActive = Boolean(session?.user?.customApiKey);

  const handleOpenApiKeyModal = () => {
    setApiKeyInput(session?.user?.customApiKey || "");
    setIsApiKeyModalOpen(true);
  };

  const navLinks = [
    { name: "Explore roles", path: "/" },
    ...(CREDITS_ENABLED ? [{ name: "Credit packs", path: "/pricing" }] : []),
  ];

  const handleSaveApiKey = async (e) => {
    e.preventDefault();
    const key = apiKeyInput.trim();
    if (!key) {
      toast.error("Please enter a valid API Key");
      return;
    }
    setSavingKey(true);
    try {
      if (status === "authenticated") {
        const res = await fetch("/api/user/apikey", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apiKey: key }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to save API key");

        await updateSession({ customApiKey: key });
        toast.success("Custom API Key updated!");
        setIsApiKeyModalOpen(false);
        window.location.reload();
      } else {
        const res = await signIn("credentials", {
          apiKey: key,
          redirect: false,
        });
        if (res?.error) {
          throw new Error(res.error || "Failed to sign in with API key");
        }
        toast.success("Signed in with API Key!");
        setIsApiKeyModalOpen(false);
        window.location.reload();
      }
    } catch (err) {
      toast.error(err.message || "Failed to save API Key");
    } finally {
      setSavingKey(false);
    }
  };

  const handleRemoveApiKey = async () => {
    setSavingKey(true);
    try {
      const res = await fetch("/api/user/apikey", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to remove API key");

      await updateSession({ customApiKey: null });
      setApiKeyInput("");
      toast.success("Custom API Key removed");
      setIsApiKeyModalOpen(false);
      window.location.reload();
    } catch (err) {
      toast.error(err.message || "Failed to remove API Key");
    } finally {
      setSavingKey(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full glass-panel border-b border-divider/50 shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">

        {/* Logo and Brand Title */}
        <Link href="/" className="flex items-center gap-2 transition-transform hover:scale-[1.02] active:scale-95">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-on-primary font-extrabold text-lg shadow-md shadow-primary/30">
            {logoLetter}
          </div>
          <span className="text-lg font-black tracking-tight text-primary-text text-nowrap">
            {appName}
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => {
            const isActive = pathname === link.path;
            return (
              <Link
                key={link.name}
                href={link.path}
                className={`text-[15px] font-semibold transition-all relative py-1 ${
                  isActive ? "text-primary" : "text-secondary-text hover:text-primary-text"
                }`}
              >
                {link.name}
                {isActive && (
                  <div className="absolute -bottom-[20px] left-0 right-0 h-0.5 bg-primary rounded-full" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions Section */}
        <div className="hidden md:flex items-center gap-3">

          {/* Add/Manage API Key - Directly visible in Navbar */}
          <Button icon={<FiKey className={isApiKeyActive ? "text-amber-400" : "text-secondary-text"} />} label={isApiKeyActive ? "Custom API Key" : "Add API Key"} variant={isApiKeyActive ? "secondary" : "ghost"} size="sm"
            onClick={handleOpenApiKeyModal}
          />

          {status === "authenticated" ? (
            <div className="flex items-center">
              {/* Credit Balance indicator */}
              <div className="flex items-center h-9 border border-divider rounded-l bg-bg-page/30 overflow-hidden pr-2">
                <span className="font-bold text-[15px] px-3 flex items-center text-primary-text gap-1">
                  <FiDollarSign className="text-emerald-500 text-xs" />
                  {isApiKeyActive ? "∞ (API Key)" : session.user.credits !== undefined ? session.user.credits : 0}
                </span>
                {!isApiKeyActive && CREDITS_ENABLED && (
                  <Link
                    href="/pricing"
                    className="flex items-center justify-center w-5 h-5 rounded hover:bg-bg-card text-secondary-text transition-colors"
                  >
                    <FiPlus size={14} />
                  </Link>
                )}
              </div>

              {/* Profile Menu Toggle */}
              <div className="relative">
                <Button variant="ghost" size="sm" isIconOnly label="Account menu"
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  onBlur={() => setTimeout(() => setIsProfileOpen(false), 200)}
                  icon={session.user.image ? (
                    <img src={session.user.image} alt="" className="h-6 w-6 rounded-full object-cover" />
                  ) : (
                    <FiUser size={16} />
                  )}
                />

                {/* Profile Dropdown */}
                {isProfileOpen && (
                  <div className="absolute right-0 top-11 w-52 rounded border border-divider bg-bg-card p-1 shadow-lg z-[100] animate-scale-up">
                    <div className="px-3 py-2 text-xs text-secondary-text border-b border-divider/50 mb-1 truncate">
                      {session.user.email}
                    </div>
                    <Button icon={<FiKey size={14} className="text-amber-400" />} label={isApiKeyActive ? "Manage API Key" : "Add API Key"} variant="primary" size="sm"
                      onClick={handleOpenApiKeyModal}
                      className="w-full"
                    />
                    <Button icon={<FiLogOut size={14} />} label="Sign Out" variant="secondary" size="sm"
                      onClick={() => signOut({ callbackUrl: "/login" })}
                      className="w-full"
                    />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <Link
              href="/login"
              className="bg-primary text-on-primary px-5 py-1.5 rounded-full text-sm font-bold hover:bg-primary-hover transition-all shadow-md shadow-primary/20"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile Navbar Controls */}
        <div className="flex md:hidden items-center gap-2">
          {status === "authenticated" && (
            <div className="flex items-center h-8 border border-divider rounded bg-bg-page/30 px-2.5 text-xs font-bold text-primary-text gap-0.5">
              <FiDollarSign className="text-emerald-500 text-[13px]" />
              {isApiKeyActive ? "∞ Key" : session.user.credits !== undefined ? session.user.credits : 0}
            </div>
          )}

          <Button icon={isOpen ? <IoClose size={20} /> : <IoMenu size={20} />} isIconOnly label="Toggle Menu" variant="secondary" size="sm"
            onClick={() => setIsOpen(!isOpen)}

           
          />
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 z-[200] glass-dropdown border-b border-divider shadow-2xl py-4 px-6 md:hidden animate-fade-in">
          <nav className="flex flex-col gap-3">
            <span className="text-[13px] uppercase font-bold text-secondary-text tracking-widest mb-1">Navigation</span>
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center py-2.5 rounded text-sm font-semibold transition-all ${
                  pathname === link.path ? "bg-primary/10 text-primary px-3 border border-primary/20" : "text-primary-text hover:bg-bg-card"
                }`}
              >
                {link.name}
              </Link>
            ))}

            <Button icon={<FiKey />} label={isApiKeyActive ? "Manage Custom API Key" : "Add API Key"} variant="secondary" size="sm"
              onClick={() => {
                setIsOpen(false);
                setIsApiKeyModalOpen(true);
              }}
              className="w-full"
            />

            <div className="h-px bg-divider/50 my-2" />

            {status === "authenticated" ? (
              <Button icon={<FiLogOut size={16} />} label="Sign Out" variant="secondary" size="sm"
                onClick={() => {
                  setIsOpen(false);
                  signOut({ callbackUrl: "/login" });
                }}
                className="w-full mt-2"
              />
            ) : (
              <Link
                href="/login"
                onClick={() => setIsOpen(false)}
                className="flex w-full items-center justify-center rounded bg-primary text-on-primary py-3 text-sm font-bold hover:bg-primary-hover transition-all shadow-md shadow-primary/20 mt-2"
              >
                Sign In
              </Link>
            )}
          </nav>
        </div>
      )}

      {/* API Key Modal */}
      {isApiKeyModalOpen && (
        <Dialog isOpen={isApiKeyModalOpen} onOpenChange={setIsApiKeyModalOpen} aria-label="Personal API key" width={544}>
          <div className="bg-bg-card border border-divider w-full max-w-md rounded-xl p-6 space-y-5 shadow-2xl animate-scale-up">
            <div className="flex items-center justify-between border-b border-divider/60 pb-3">
              <div className="flex items-center gap-2 text-amber-400 font-black text-sm uppercase">
                <FiKey className="text-base" />
                <span>Custom API Key Settings</span>
              </div>
              <Button icon={<FiX size={18} />} isIconOnly label="Close" variant="secondary" size="sm"
                onClick={() => setIsApiKeyModalOpen(false)}
              />
            </div>

            <p className="text-xs text-secondary-text leading-relaxed">
              Use your own <strong>MuAPI Key</strong> to chat with roles using your own balance.
            </p>

            <form onSubmit={handleSaveApiKey} className="space-y-4">
              <div className="space-y-1.5">
                <TextInput label="MuAPI Secret Key"
                  type="password"
                  value={apiKeyInput}
                  onChange={(value) => setApiKeyInput(value)}
                  placeholder="mu_..."
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                {isApiKeyActive && status === "authenticated" && (
                  <Button icon={<FiTrash2 />} label="Remove Key" variant="secondary" size="sm"
                    type="button"
                    onClick={handleRemoveApiKey}
                    isDisabled={savingKey}
                  />
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <Button label="Cancel" variant="secondary" size="sm"
                    type="button"
                    onClick={() => setIsApiKeyModalOpen(false)}
                  />
                  <Button icon={<FiCheck />} label={savingKey ? "Processing..." : status === "authenticated" ? "Save Key" : "Sign In with API Key"} variant="secondary" size="sm"
                    type="submit"
                    isDisabled={savingKey || !apiKeyInput.trim()}
                  />
                </div>
              </div>
            </form>
          </div>
        </Dialog>
      )}
    </header>
  );
}
