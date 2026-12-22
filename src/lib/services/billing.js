import { stripe } from "../stripe";
import config from "../config";
import { prisma } from "../prisma";

export const BillingService = {
  async createCheckoutSession(userId, planId) {
    const plan = config.stripe.plans[planId];
    if (!plan) throw new Error("Invalid plan selected");

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        process.env[`STRIPE_PRICE_${planId.toUpperCase()}`]
          ? { price: process.env[`STRIPE_PRICE_${planId.toUpperCase()}`], quantity: 1 }
          : {
              price_data: {
                currency: "usd",
                product_data: {
                  name: plan.name,
                  description: `Add ${plan.credits} credits for ${plan.credits / 2} roleplay replies on MuseGen.`,
                },
                unit_amount: plan.price,
              },
              quantity: 1,
            },
      ],
      mode: "payment",
      success_url: `${config.auth.url}/pricing?success=true`,
      cancel_url: `${config.auth.url}/pricing?canceled=true`,
      metadata: { userId, credits: plan.credits.toString() },
    });

    return session.url;
  },

  async handleWebhook(body, signature) {
    const event = stripe.webhooks.constructEvent(body, signature, config.stripe.webhookSecret);
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const userId = session.metadata.userId;
      const credits = parseInt(session.metadata.credits || "0", 10);

      if (userId && credits > 0 && session.payment_status === "paid") {
        // The unique key makes this safe when Stripe retries or two endpoints receive the event.
        try {
          await prisma.$transaction([
            prisma.creditLedgerEntry.create({
              data: {
                userId,
                amount: credits,
                type: "purchase",
                idempotencyKey: `stripe_${session.id}`,
                description: `Credit pack purchase (${credits} credits)`,
              },
            }),
            prisma.user.update({ where: { id: userId }, data: { credits: { increment: credits } } }),
          ]);
        } catch (err) {
          if (err.code === "P2002") return { success: true, duplicate: true };
          throw err;
        }
        console.info("rolelm",JSON.stringify({event:"credits_granted",credits,amount:session.amount_total,currency:session.currency,live:session.livemode}));
        return { success: true, userId, credits };
      }
    }
    return { success: false };
  }
};
