"use client";

import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { TextInput } from "@astryxdesign/core/TextInput";

import { signIn, useSession } from "next-auth/react";
import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FaGoogle, FaKey, FaArrowRight } from "react-icons/fa";
import toast, { Toaster } from "react-hot-toast";

function LoginContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("callbackUrl") || searchParams.get("next") || "/";

  const [activeTab, setActiveTab] = useState("google"); // "google" | "apikey"
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (status === "authenticated") {
      router.push(next);
    }
  }, [status, router, next]);

  const handleApiKeyLogin = async (e) => {
    e.preventDefault();
    const key = apiKeyInput.trim();
    if (!key) {
      toast.error("Please enter a valid MuAPI key");
      return;
    }
    if (key.length < 5) {
      toast.error("API Key appears too short");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await signIn("credentials", {
        apiKey: key,
        redirect: false,
        callbackUrl: next,
      });

      if (res?.error) {
        toast.error(res.error || "Failed to sign in with API key");
      } else {
        toast.success("Signed in with API Key successfully!");
        router.push(next);
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred during API key authentication");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center bg-bg-page px-6 text-primary-text select-none">
      <Toaster position="top-right" />
      <Card className="relative bg-bg-card border border-divider w-full max-w-md rounded-xl p-8 space-y-6 shadow-2xl animate-scale-up">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-2xl text-primary font-black shadow-md shadow-primary/15">
            R
          </div>
          <Heading level={2} className="text-2xl font-black tracking-tight">Sign in to MuseGen</Heading>
          <p className="text-xs font-semibold text-secondary-text leading-relaxed px-2">
            Get free replies every day when you join with Google. Use them across as many roles as you like.
          </p>
        </div>

        {/* Auth Method Selector Tabs */}
        <div className="flex bg-bg-page p-1 rounded-lg border border-divider/60">
          <Button icon={<FaGoogle className="text-red-400" />} label="Google Account" variant={activeTab === "google" ? "secondary" : "ghost"} size="sm"
            type="button"
            onClick={() => setActiveTab("google")}
            className="flex-1"
          />

          <Button icon={<FaKey className="text-amber-400" />} label="Use API Key" variant={activeTab === "apikey" ? "secondary" : "ghost"} size="sm"
            type="button"
            onClick={() => setActiveTab("apikey")}
            className="flex-1"
          />
        </div>

        {/* Tab Content */}
        {activeTab === "google" ? (
          <div className="space-y-4 pt-2">
            <Button icon={<FaGoogle className="text-sm text-red-500" />} label="Continue with Google" variant="primary" size="sm"
              onClick={() => signIn("google", { callbackUrl: next })}
              className="w-full"
            />
            <p className="text-[13px] text-center text-secondary-text">
              No payment details needed. Your conversations are saved to your account.
            </p>
          </div>
        ) : (
          <form onSubmit={handleApiKeyLogin} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="block text-[13px] uppercase font-bold text-secondary-text tracking-wider">
                MuAPI Key
              </label>
              <div className="relative">
                <TextInput label="Enter your mu_... key" isLabelHidden
                  type="password"
                  value={apiKeyInput}
                  onChange={(value) => setApiKeyInput(value)}
                  placeholder="Enter your mu_... key"
                />
              </div>
              <div className="flex justify-end">
                <a
                  href="https://muapi.ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[13px] text-primary hover:underline font-semibold"
                >
                  Get API Key from MuAPI →
                </a>
              </div>
            </div>

            <Button label={isSubmitting ? "Authenticating..." : "Sign In with API Key"} variant="primary" size="sm"
              type="submit"
              isLoading={isSubmitting}
              isDisabled={isSubmitting || !apiKeyInput.trim()}
              endContent={<FaArrowRight className="text-xs" />}
              className="w-full"
            />

            <p className="text-[13px] text-center text-amber-400/90 font-medium">
              ⚡ Chat with AI characters using your API key. 0 website credits required!
            </p>
          </form>
        )}


      </Card>
    </div>
  );
}

export default function Login() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-bg-page text-primary-text">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
