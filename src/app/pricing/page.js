"use client";

import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CREDITS_ENABLED } from "@/lib/flags";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { track } from "@/components/public/Traffic";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { FaCheck, FaInfoCircle } from "react-icons/fa";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";

const PLANS = [
  { id: "basic", name: "Basic Pack", price: "$5", credits: 100, description: "Perfect for testing custom prompts and exploring styles." },
  { id: "standard", name: "Standard Pack", price: "$10", credits: 250, description: "Ideal for regular creators wanting high resolution outputs." },
  { id: "pro", name: "Professional Pack", price: "$20", credits: 600, description: "Designed for power users demanding batch exports and high speed.", popular: true },
  { id: "business", name: "Business Pack", price: "$50", credits: 2000, description: "Maximum value pack for agency workflows and large volume generations." }
];

export default function PricingPage() {
  if (!CREDITS_ENABLED) redirect("/");
  return <Pricing />;
}

function Pricing() {
  const { data: session, status } = useSession();
  const [loadingPlan, setLoadingPlan] = useState(null);

  // Stripe sends buyers back here with ?success=true.
  useEffect(() => {
    if (new URLSearchParams(location.search).get("success") !== "true") return;
    history.replaceState(null, "", "/pricing");
    track("checkout_return");
    toast.success("Thanks! Your credits arrive as soon as Stripe confirms the payment.");
  }, []);

  const handleCheckout = async (planId) => {
    if (status !== "authenticated") {
      toast.error("You must sign in with Google to purchase credit packages.");
      return;
    }

    setLoadingPlan(planId);
    track("checkout_start");
    try {
      const { data } = await axios.post("/api/checkout", { planId });
      if (data.url) {
        window.location.assign(data.url);
      } else {
        throw new Error("No redirection URL returned");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || "Failed to trigger Stripe checkout session.");
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-bg-page select-none text-primary-text overflow-hidden">
      <Toaster position="top-right" />
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-12 sm:px-6 lg:px-8 flex flex-col gap-10 overflow-y-auto scrollbar-subtle items-center">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/20 rounded-full mb-1">
            <FaInfoCircle className="text-primary text-xs" />
            <span className="text-[13px] font-black text-primary uppercase tracking-widest">Pricing Plans</span>
          </div>
          <Heading level={1} className="text-3xl sm:text-4xl font-black tracking-tight">RoleLM credit packs</Heading>
          <p className="text-xs sm:text-sm text-secondary-text max-w-lg leading-relaxed">
            Google accounts get free replies every day, supported by ads. Credits keep you going after that, with no ads on those replies. Each one uses 2 credits.
          </p>
          <Link href="/" className="inline-block text-primary font-semibold underline">Explore roles</Link>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-5xl">
          {PLANS.map((plan) => (
            <Card
              key={plan.id}
              className={`relative bg-bg-card border rounded-lg p-6 flex flex-col justify-between gap-6 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 ${
                plan.popular ? "border-primary shadow-xl shadow-primary/5 scale-105" : "border-divider/50 shadow-md"
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-on-primary text-[12px] font-black uppercase px-3 py-1 rounded-full tracking-wider shadow">
                  Most Popular
                </span>
              )}

              <div className="space-y-4">
                <div className="space-y-1">
                  <Heading level={3} className="text-sm font-extrabold uppercase tracking-wide text-primary-text">{plan.name}</Heading>
                  <p className="text-2xl font-black tracking-tight text-white">{plan.price}</p>
                </div>

                <div className="text-xs bg-bg-page/50 border border-divider/30 p-3 rounded text-center font-extrabold text-primary">
                  {plan.credits} credits
                </div>

                <ul className="space-y-2 border-t border-divider/30 pt-4 text-xs font-semibold text-secondary-text">
                  <li className="flex items-center gap-2">
                    <FaCheck className="text-primary text-[13px]" />
                    <span>{plan.credits / 2} replies</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <FaCheck className="text-primary text-[13px]" />
                    <span>No ads on credit replies</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <FaCheck className="text-primary text-[13px]" />
                    <span>No subscription required</span>
                  </li>
                </ul>
              </div>

              <Button label={loadingPlan === plan.id ? "Loading checkout..." : "Purchase Credits"} variant={plan.popular ? "primary" : "secondary"} size="md"
                onClick={() => handleCheckout(plan.id)}
                isLoading={loadingPlan === plan.id}
                isDisabled={loadingPlan !== null}
                className="w-full"
              />
            </Card>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
